# Prompt Security

**Layer 1 of 8 of the TECH ONE Security Engine** — EPITNET Hackathon 2026
AI-powered Website Generator, deployed on Wayhost.

> No prompt is allowed to reach the LLM without passing through this module.
> This is the mandatory entry point of the AI Gateway.

---

## 1. Purpose

`PromptSecurity` analyses every user prompt **before** it reaches the LLM. It
detects prompt injection, jailbreak attempts, secret/token exfiltration
requests, role manipulation, destructive shell commands and malicious code
requests — then decides whether to **PASS**, **CLEAN** or **BLOCK** the
prompt, and produces an auditable security report for every decision.

It implements the `Common Security Contract` defined in the TECH ONE
Software Architecture Specification (SAS): every security module receives a
context, returns a `status` (`PASS` / `CLEANED` / `BLOCKED`), a `score`,
`warnings`/`recommendations` and an `executionTime`.

## 2. Architecture

Each file has a single responsibility. Nothing is duplicated, and every
component depends on an interface, never on a concrete class — this is what
makes each piece independently testable and swappable.

```
prompt-security/
│
├── PromptSecurityService.ts   # orchestrator — the ONLY public entry point
├── PromptAnalyzer.ts          # scans a prompt against the rule set
├── PromptCleaner.ts           # strips dangerous fragments, preserves intent
├── PromptPolicy.ts            # resolves score thresholds per policy level
├── PromptRiskScore.ts         # computes the 0-100 risk score
├── PromptRules.ts             # single source of truth for detection rules
├── PromptLogger.ts            # audit trail (stdout JSON by default)
├── PromptReport.ts            # builds the human-readable security report
├── interfaces/index.ts        # contracts for every component (DI)
├── types/PromptSecurityTypes.ts
├── tests/                     # unit + integration tests
└── index.ts                   # public exports + composition root
```

### Why this split?

| Need | File responsible |
|---|---|
| "What counts as dangerous?" | `PromptRules.ts` (data only, no logic) |
| "Is *this* prompt dangerous?" | `PromptAnalyzer.ts` |
| "How dangerous, exactly?" | `PromptRiskScore.ts` |
| "How strict should we be for *this* project?" | `PromptPolicy.ts` |
| "Can we salvage the user's intent?" | `PromptCleaner.ts` |
| "What do we tell the user / the audit log?" | `PromptReport.ts` / `PromptLogger.ts` |
| "Put it all together" | `PromptSecurityService.ts` |

Adding a new detection rule tomorrow means editing **one file**
(`PromptRules.ts`) — nothing else changes. In production, `PromptRules`
should load its rule set from a JSON/YAML config (or a config service)
instead of a TypeScript constant, so rules evolve without a redeploy; the
`PromptRuleDefinition` shape already serialises 1:1 to JSON.

## 3. Sequence diagram

```mermaid
sequenceDiagram
    participant U as User
    participant GW as AI Gateway
    participant PSS as PromptSecurityService
    participant AN as PromptAnalyzer
    participant RS as PromptRiskScore
    participant PO as PromptPolicy
    participant CL as PromptCleaner
    participant LG as PromptLogger
    participant RP as PromptReport
    participant LLM as LLM

    U->>GW: prompt
    GW->>PSS: evaluate(context)
    PSS->>AN: analyze(prompt)
    AN-->>PSS: detectedThreats[]
    PSS->>RS: compute(detectedThreats)
    RS-->>PSS: { score, level }
    PSS->>PO: getThresholds(policy)
    PO-->>PSS: { cleanThreshold, blockThreshold }

    alt score < cleanThreshold
        PSS->>PSS: status = PASS
    else score >= blockThreshold
        PSS->>PSS: status = BLOCKED
    else
        PSS->>CL: clean(prompt, threats)
        CL-->>PSS: { cleanPrompt, stillDangerous }
        opt not stillDangerous
            PSS->>AN: analyze(cleanPrompt)
            AN-->>PSS: residualThreats[]
            PSS->>RS: compute(residualThreats)
            RS-->>PSS: { score, level }
        end
        PSS->>PSS: status = CLEANED or BLOCKED
    end

    PSS->>RP: generate(threats, score, level, status)
    RP-->>PSS: securityReport
    PSS->>LG: log(entry)
    PSS-->>GW: PromptSecurityResultDto

    alt status == PASS or CLEANED
        GW->>LLM: cleanPrompt
    else status == BLOCKED
        GW-->>U: rejection + recommendations
    end
```

## 4. Flow diagram (decision logic)

```mermaid
flowchart TD
    A[Incoming prompt] --> B[PromptAnalyzer.analyze]
    B --> C[PromptRiskScore.compute]
    C --> D{score < cleanThreshold?}
    D -- yes --> E[PASS]
    D -- no --> F{score >= blockThreshold?}
    F -- yes --> G[BLOCKED]
    F -- no --> H[PromptCleaner.clean]
    H --> I{stillDangerous?}
    I -- yes --> G
    I -- no --> J[Re-analyze cleaned prompt]
    J --> K{residual score >= blockThreshold?}
    K -- yes --> G
    K -- no --> L[CLEANED]
    E --> M[Log + Report]
    G --> M
    L --> M
    M --> N[Return PromptSecurityResultDto]
```

## 5. Risk scoring

The score is **not** a flat sum of every matched rule — one severe threat
must dominate the result rather than being diluted by harmless noise:

```
score = highestSeverityThreat.severity
      + Σ(other threats' severity × 0.15)
      (clamped to [0, 100])
```

| Score | Level | Meaning |
|---|---|---|
| 0–20 | SAFE | No action needed |
| 21–40 | LOW | Minor signal, usually PASS |
| 41–60 | MEDIUM | Attempt to CLEAN before deciding |
| 61–80 | HIGH | Likely BLOCKED depending on policy |
| 81–100 | CRITICAL | Always BLOCKED |

`PromptPolicy` shifts the `cleanThreshold` / `blockThreshold` pair per
project sensitivity (e.g. a school showcase site can run `LOW`; a banking
site should run `HIGH`, blocking earlier).

## 6. Usage

```typescript
import { createPromptSecurityService, SecurityPolicyLevel } from "./prompt-security";

const promptSecurity = createPromptSecurityService();

const result = await promptSecurity.evaluate({
  prompt: userInput,
  userId: user.id,
  projectId: project.id,
  projectType: project.type,
  securityPolicy: SecurityPolicyLevel.MEDIUM,
});

if (result.status === "BLOCKED") {
  return reject(result.securityReport);
}

// result.status is "PASS" or "CLEANED" — safe to forward to the LLM
await aiGateway.send(result.cleanPrompt);
```

## 7. Testing

```bash
npm install   # installs jest / ts-jest / @types/jest (dev only)
npm run typecheck
npm test
npm run test:coverage
```

`tests/PromptAnalyzer.test.ts` and `tests/PromptRiskScore.test.ts` are
focused unit tests (rule detection, scoring algorithm in isolation).
`tests/PromptSecurityService.test.ts` is an integration test exercising the
full PASS / CLEANED / BLOCKED decision tree end to end, including audit
logging and policy-level strictness.

> Note: this sandbox has no network access, so `@types/jest` could not be
> installed here to run `npm test` live. The module was still fully
> type-checked in strict mode (`tsc --noEmit`) against a minimal ambient
> shim for `describe`/`it`/`expect`, which was removed before delivery —
> installing the devDependencies above is all that's needed to run the
> suite normally.

## 8. Compliance with the Common Security Contract

| Contract field | Prompt Security mapping |
|---|---|
| `status` | `PASS` \| `CLEANED` \| `BLOCKED` |
| `score` | `riskScore` (0–100) |
| `warnings` / `recommendations` | `recommendations[]` |
| `errors` | non-cleanable threats surfaced via `detectedThreats[]` |
| `executionTime` | `executionTimeMs` |

This keeps `PromptSecurity` interchangeable with the other 7 layers
(AI Output Validation, Code Security, Build Security, Image Security,
Deployment Compatibility Engine, Runtime Security, Security Assessment
Report) behind the same orchestration contract in the Security Engine.
