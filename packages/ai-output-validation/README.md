# AI Output Validation — Security Engine, Layer 2

Second layer of TECH ONE's Security Engine. No output from the AI Gateway
becomes a real project file without passing through this module first.

> **Prompt Security protects the entrance. AI Output Validation protects the exit.**
> A prompt can be perfectly safe and the model can still hallucinate dangerous
> code, a malformed structure, or a dependency that doesn't exist. This module
> assumes zero trust in the model's output, regardless of how safe the input was.

## 1. Architecture

```
ai-output-validation/
│
├── AIOutputValidationService.ts   ← orchestrator, single entry point
├── SchemaValidator.ts             ← conformance of the JSON shape
├── ContentSecurityScanner.ts      ← XSS, eval(), inline JS, iframes, prompt leaks
├── SecretScanner.ts               ← hardcoded API keys / tokens / secrets
├── DependencyGuard.ts             ← existence of declared npm packages
├── StructureValidator.ts          ← local file references actually resolve
├── OutputSizeGuard.ts             ← output size vs policy limit
├── OutputPolicy.ts                ← per-policy-level thresholds (LOW/MEDIUM/HIGH)
├── OutputLogger.ts                ← structured audit log, one entry per decision
├── OutputReport.ts                ← human-readable SecurityReport builder
├── interfaces/                    ← one interface per service (DI, mockable)
├── types/                         ← shared types + Common Security Contract
├── tests/                         ← unit + integration tests (all passing)
└── index.ts                       ← public entry point / default DI wiring
```

Every validator implements a narrow interface (`interfaces/index.ts`) and is
injected into the orchestrator via its constructor — nothing is instantiated
internally, so every dependency is mockable in isolation (see `tests/`).

## 2. Common Security Contract

Matches the contract already established for Layer 1 (Prompt Security), so
both modules are interchangeable inside the Security Engine orchestrator:

```ts
interface ValidationResult {
  status: "PASS" | "CLEANED" | "RETRY" | "BLOCKED";
  riskScore: number;        // 0-100
  sanitizedOutput: unknown; // null when BLOCKED
  violations: Violation[];
  recommendations: string[];
  executionTime: string;
  securityReport: SecurityReport;
}
```

## 3. Sequence diagram

```mermaid
sequenceDiagram
    participant Gateway as AI Gateway (LLM)
    participant Service as AIOutputValidationService
    participant Schema as SchemaValidator
    participant Content as ContentSecurityScanner
    participant Secret as SecretScanner
    participant Dep as DependencyGuard
    participant Struct as StructureValidator
    participant Size as OutputSizeGuard
    participant Builder as Project Builder

    Gateway->>Service: rawOutput
    Service->>Schema: validate(rawOutput)
    alt schema invalid
        Schema-->>Service: errors
        Service-->>Gateway: RETRY (bounded) or BLOCKED
    else schema valid
        Schema-->>Service: parsed GeneratedProjectOutput
        Service->>Content: scan(output)
        Content-->>Service: violations + cleaned output
        Service->>Secret: scan(output)
        Secret-->>Service: violations + cleaned output
        Service->>Dep: check(output)
        Dep-->>Service: violations (UNVERIFIED flags)
        Service->>Struct: validate(output)
        Struct-->>Service: violations (broken refs)
        alt broken refs and retries remain
            Service-->>Gateway: RETRY (bounded)
        else
            Service->>Size: check(output)
            Size-->>Service: violations (oversized?)
            Service->>Service: computeRiskScore + decide
            Service-->>Builder: PASS/CLEANED (sanitizedOutput)
            Service-->>Gateway: BLOCKED (sanitizedOutput=null)
        end
    end
```

## 4. Flow / decision diagram

```mermaid
flowchart TD
    A[LLM Output] --> B[Schema Validation]
    B -->|invalid, retries left| R1[RETRY]
    B -->|invalid, exhausted| BLK[BLOCKED]
    B -->|valid| C[Content Security Scan]
    C --> D[Secret Scanner]
    D --> E[Dependency Guard]
    E --> F[Structure Validator]
    F -->|broken refs, retries left| R1
    F -->|ok or exhausted| G[Output Size Guard]
    G --> H{Non-cleanable HIGH/CRITICAL<br/>or riskScore >= threshold?}
    H -->|yes| BLK
    H -->|no, violations found| CLN[CLEANED]
    H -->|no violations| PASS[PASS]
    CLN --> I[Project Builder]
    PASS --> I
```

## 5. Decision matrix

| Status | Meaning | sanitizedOutput |
|---|---|---|
| `PASS` | No violations found. | original output |
| `CLEANED` | Violations found and repaired (redacted secret, stripped handler, sandboxed iframe...). | sanitized output |
| `RETRY` | Schema invalid or broken file references, and a retry budget remains. Bounded by `maxRetries`. | `null` |
| `BLOCKED` | A non-cleanable HIGH/CRITICAL violation (e.g. `eval()`), or the combined risk score crosses the policy's block threshold, or retries are exhausted. | `null` |

## 6. Risk score

Same philosophy as Layer 1: the single most severe violation dominates the
score; every additional violation only contributes 15% of its own weight —
so ten low-severity notices can't dilute one critical finding, but they
still nudge the score upward and can tip a borderline case into `BLOCKED`
even when every individual violation was cleanable (see the dedicated test
`"combining several cleanable violations can still exceed the risk
threshold"`).

```
0-20   Safe        21-40  Low Risk
41-60  Medium Risk 61-100 High / Critical Risk
```

Thresholds for what counts as "blocking" are policy-dependent
(`OutputPolicy.ts`): a `LOW`-sensitivity demo project tolerates more than a
`HIGH`-sensitivity one (banking, health, etc.).

## 7. Dependency Guard — slopsquatting protection

The most differentiating check in this layer: an LLM can suggest a plausible
but non-existent npm package name. If nothing verifies that, an attacker can
register that exact name after the fact with malicious code inside —
anyone trusting the model's suggestion installs it blind.

`DependencyGuard` never silently approves an unknown name. By default it
checks a static allowlist (works offline — this sandbox has no network
access to call a real registry). The `PackageExistenceChecker` seam lets a
real lookup be injected later without touching the orchestrator:

```ts
import { createAIOutputValidationService, createAllowlistChecker } from "./index";

// Production: plug in a real registry lookup instead of the offline allowlist.
const realChecker = async (pkg: string) => {
  const res = await fetch(`https://registry.npmjs.org/${pkg}`);
  return res.ok;
};

const service = createAIOutputValidationService("MEDIUM", realChecker);
```

## 8. Usage

```ts
import { createAIOutputValidationService } from "./index";

const service = createAIOutputValidationService("MEDIUM");

const result = await service.validate({
  rawOutput: llmResponse, // string or already-parsed JSON
  projectContext: {
    projectId: "proj-123",
    projectType: "showcase-website",
    sector: "bakery",
    securityPolicyLevel: "MEDIUM",
  },
  retryCount: 0,
  maxRetries: 2,
});

if (result.status === "PASS" || result.status === "CLEANED") {
  projectBuilder.build(result.sanitizedOutput);
} else if (result.status === "RETRY") {
  // call the AI Gateway again with retryCount + 1
} else {
  // BLOCKED: surface result.securityReport to the team, do not deploy
}
```

## 9. Coding standards followed

- SOLID, Clean Architecture, constructor-based Dependency Injection
- `I`-prefixed interfaces, `Service` suffix on the orchestrator
- Strong typing throughout, `tsc --strict` with zero errors
- Every violation carries a `cleanable` flag, so the orchestrator's decision
  logic never has to special-case a specific category

## 10. Tests — actually executed, not just written

Unlike a typical sandbox constraint, this environment happened to have
`tsx` available globally, so the full suite was run for real with Node's
built-in test runner:

```
tsx --test tests/*.test.ts
# tests 23
# pass 23
# fail 0
```

Coverage: each validator unit-tested in isolation (`SchemaValidator`,
`ContentSecurityScanner`, `SecretScanner`, `DependencyGuard`), plus an
end-to-end integration suite covering `PASS`, `CLEANED`, `RETRY` →
`BLOCKED` once retries are exhausted, `BLOCKED` on non-cleanable content,
`BLOCKED` on oversized output, and edge cases (empty output, a dangerous
payload hidden inside an otherwise-valid JSON string field).

To run them in your own project once `npm install` has network access:

```bash
npm install --save-dev @types/node   # replaces types/node-shim.d.ts — delete that file after
npm install                          # optional: jest/vitest if you prefer those runners
npx tsc --noEmit --strict
npx tsx --test tests/*.test.ts       # or your preferred runner
```

## 11. Known sandbox limitation (documented, not hidden)

This build environment has no network access, so:

- No external validation library (zod/ajv) — `SchemaValidator` is a small
  hand-rolled structural checker instead. Swapping it for zod later is a
  contained change (just `SchemaValidator.ts`), since the rest of the
  pipeline only depends on the `ISchemaValidator` interface.
- `@types/node` isn't installed — `types/node-shim.d.ts` declares the
  minimal ambient types actually used (`process.hrtime`, `console.log`,
  `Buffer.byteLength`). Delete that file once you run `npm install
  --save-dev @types/node` in a networked environment.
- `DependencyGuard`'s default checker is allowlist-only (no live npm
  registry lookup). The injection seam for a real lookup is implemented and
  unit-tested (`createAllowlistChecker` vs. a custom `PackageExistenceChecker`).
