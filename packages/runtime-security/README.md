# Layer 7 — Runtime Security

Seventh layer of the TECH ONE Security Engine. Runs after **Deployment
Compatibility Engine** (Layer 6) and before the final **Security
Assessment Report** (Layer 8).

Every earlier layer answers *"is this artifact dangerous / compatible
before it ships?"*. This layer answers a different question: **does
the generated Fastify server contain the defense mechanisms it needs
to survive real traffic once it's live?** It stays on static analysis
of the generated source — there is no live process to probe inside
this sandbox — but the category of what it looks for is runtime
defense posture, not source-level vulnerabilities (Code Security,
Layer 3) or supply-chain risk (Build Security, Layer 4).

```
Deployment Compatibility Engine (project ready to deploy)
   ↓
Runtime Security  ← this module
   ↓
Security Assessment Report (Layer 8, final aggregator)
```

## What it checks

| Scanner | Detects | Severity | Auto-fixable |
|---|---|---|---|
| `RateLimitScanner` | No rate-limiting plugin registered | LOW | **No** — a real limiter needs a dependency and tuned thresholds; this stays a recommendation |
| `SecurityHeadersScanner` | No CSP / `X-Content-Type-Options` / `X-Frame-Options` / HSTS applied at runtime | MEDIUM | Yes — injects an `onSend` hook |
| `ErrorLeakageScanner` | Stack trace or raw `Error` object sent to the client | HIGH | Yes — rewrites to a generic response |
| `PayloadLimitScanner` | No explicit `bodyLimit` on the Fastify instance | MEDIUM | Yes — injects a 1MB default |
| `ProcessResilienceScanner` | Missing `uncaughtException` / `unhandledRejection` handlers | HIGH | Yes — appends both handlers |

## Why rate limiting is treated differently

Every other finding in this layer is either informational-and-fixable
or gets corrected automatically. Rate limiting is the one exception,
deliberately: injecting a *working* limiter means adding a real
dependency (`@fastify/rate-limit`) and choosing real thresholds
(requests per window) for the project's expected traffic — a decision
this module surfaces as a recommendation instead of making
unilaterally. A hackathon demo missing rate limiting is not a
deployment blocker. A bank's login endpoint missing it would be — and
that distinction is exactly what `RuntimeSecurityPolicy` encodes via
project sensitivity, not something a scanner should hardcode.

## Decisions

No LLM at this stage → same three-status vocabulary as Layers 3–6:

| Status | Meaning |
|---|---|
| `PASS` | Nothing was found. |
| `CLEANED` | Something was found and every remaining finding is either fixed or the non-blocking LOW rate-limit recommendation. |
| `BLOCKED` | A finding remains after cleanup that the policy considers non-fixable and more severe than LOW — no such scanner exists in this module today, but the decision path is built for one to plug in later (e.g. a hardcoded runtime secret) without touching the orchestrator. |

## Sequence diagram

```mermaid
sequenceDiagram
    participant Caller
    participant Service as RuntimeSecurityService
    participant Scanners as 5 scanners
    participant Policy as RuntimeSecurityPolicy
    participant Score as RuntimeRiskScore
    participant Logger as RuntimeSecurityLogger

    Caller->>Service: run(input)
    Service->>Scanners: scan(files) [initial pass]
    alt no violations
        Service->>Score: compute([])
        Service->>Logger: log(PASS)
        Service-->>Caller: { status: PASS, riskScore: 0 }
    else violations found
        Service->>Scanners: clean(files) [chained]
        Service->>Scanners: scan(cleanedFiles) [re-scan]
        Service->>Policy: blocksDespiteBeingUnfixed(each remaining violation)
        alt any blocking violation remains
            Service->>Score: compute(residual)
            Service->>Logger: log(BLOCKED)
            Service-->>Caller: { status: BLOCKED, violations }
        else nothing blocking
            Service->>Score: compute(residual)
            Service->>Logger: log(CLEANED)
            Service-->>Caller: { status: CLEANED, violations, sanitizedFiles }
        end
    end
```

## Flow diagram

```mermaid
flowchart TD
    A[Project files] --> B[Rate Limit Scan]
    A --> C[Security Headers Scan]
    A --> D[Error Leakage Scan]
    A --> E[Payload Limit Scan]
    A --> F[Process Resilience Scan]
    B & C & D & E & F --> G{Any violation?}
    G -- no --> H[PASS]
    G -- yes --> I[Run clean on every scanner, chained]
    I --> J[Re-scan cleaned files]
    J --> K{Blocking violation remains?}
    K -- yes --> L[BLOCKED]
    K -- no --> M[CLEANED]
    M --> N[Report: fixed items marked autoFixed, residual items listed as-is]
```

## Design decision: the report is an audit trail, not just a residual list

The first version of `RuntimeSecurityService` only reported violations
that survived the re-scan after cleanup — meaning a project with five
issues, all auto-fixed, produced a report with **zero** violations
listed. That technically matches the CLEANED status, but it throws
away exactly the kind of evidence the ITNET DevSecOps guide asks teams
to keep ("*garder une preuve simple*" — keep scan reports as proof,
useful for an audit or a jury pitch). It was caught by the integration
test for the "multiple auto-fixable findings" scenario and fixed
before this was packaged — see `RuntimeSecurityService.ts`.

The fix: the service now tracks the initial scan and the post-cleanup
scan separately.

- **`violations` (the report)** = every finding from the initial scan,
  where each one is re-labeled `autoFixed: true` if its category is no
  longer present after cleanup, and left as-is (with its real,
  post-cleanup detail) if it's still there.
- **`riskScore`** is computed from the *residual* (post-cleanup) state
  only — a report listing five fixed issues and one open LOW
  recommendation should not score as if all six were still live.

This mirrors the class of bug already found and fixed in Layer 5
(Image Security) and re-verified in Layer 6 (Deployment Compatibility
Engine): don't let a decision be made from data that hasn't been given
the chance to be cleaned first. The Layer 5/6 bug was about *when* the
decision was made; this one was about *what got reported afterward* —
same root discipline (verify against the post-cleanup state, and only
the post-cleanup state, before finalizing anything the caller sees).

## Testing

Node's built-in test runner (`node:test` + `node:assert/strict`), run
via `tsx --test` — no external test framework dependency.

```
npx tsc -p tsconfig.json --noEmit   # strict compile, zero errors
npx tsx --test tests/*.test.ts      # 28/28 passing
```

Coverage: each scanner in isolation (detection + auto-fix + re-scan
confirms the fix actually clears the finding), plus an end-to-end
integration test on the orchestrator covering PASS, CLEANED with
multiple simultaneously-fixable findings, and the audit-trail
behavior described above.

## Known scope limits (documented, not hidden)

- Detection is pattern/regex-based static analysis on generated
  source text — it does not start a real Fastify process, so it can't
  observe actual response headers or actual process behavior under
  load. A production version would complement this with a runtime
  smoke test (spin up the built artifact, hit it, inspect real
  headers) behind the same `IRuntimeScanner` interface.
- `SecurityHeadersScanner` and `PayloadLimitScanner` locate the server
  entry point by looking for a `fastify(...)` instantiation on a
  single line. A project that splits configuration across multiple
  files or builds the options object dynamically would need a small
  extension to this detection, not a redesign.
- `ErrorLeakageScanner` covers the response patterns most likely to
  appear in AI-generated Fastify code (`reply.send(err)`,
  `reply.send(err.stack)`, an Express-style `.json({ stack: ... })`).
  It is a fixed rule set, not a general data-flow analysis — a
  differently-worded leak could slip through, same honest limitation
  already noted for the regex-based scanners in Layers 1–6.
