# Code Security — Security Engine, Layer 3

Third layer of TECH ONE's Security Engine. Runs after the Project Builder
has assembled real files from the validated AI output (Layer 2), and
before Build Security (Layer 4) packages anything into a Docker image.

> **AI Output Validation checks a fragment before it becomes a file.**
> **Code Security checks the assembled project as a whole** — some
> vulnerabilities (CORS config, a query built from several concatenated
> pieces, a template's forgotten default secret) only become visible once
> every file exists together.

## 1. Architecture

```
code-security/
│
├── CodeSecurityService.ts        ← orchestrator, single entry point
├── XSSScanner.ts                  ← dangerouslySetInnerHTML with dynamic content
├── InjectionScanner.ts            ← SQL / command injection, path traversal
├── CryptoWeaknessScanner.ts       ← Math.random() misuse, MD5/SHA1
├── SecretScanner.ts               ← 2nd pass, catches builder-template secrets
├── ConfigSecurityScanner.ts       ← CORS wildcard, insecure cookies
├── PrototypePollutionScanner.ts   ← unsafe merges of request-controlled objects
├── CodeSecurityPolicy.ts          ← per-policy-level thresholds
├── CodeSecurityLogger.ts          ← structured audit log
├── CodeSecurityReport.ts          ← human-readable SecurityReport builder
├── interfaces/                    ← one interface per scanner (DI, mockable)
├── types/                         ← shared types + Common Security Contract
├── tests/                         ← unit + integration tests (33/33 passing)
└── index.ts                       ← public entry point / default DI wiring
```

Same Dependency Injection discipline as Layers 1 and 2: every scanner is
injected via the orchestrator's constructor, nothing is instantiated
internally.

## 2. Common Security Contract

Same shape as Layers 1 and 2, so all three stay interchangeable inside the
Security Engine orchestrator — with one difference: **no RETRY here**.
There is no LLM to ask for a new generation at this stage; the project
already exists as files.

```ts
type CodeStatus = "PASS" | "CLEANED" | "BLOCKED";

interface CodeSecurityResult {
  status: CodeStatus;
  riskScore: number;               // 0-100
  sanitizedProject: GeneratedProject | null; // null when BLOCKED
  violations: CodeViolation[];
  recommendations: string[];
  executionTime: string;
  securityReport: SecurityReport;
}
```

## 3. Flow diagram

```mermaid
flowchart TD
    A[Assembled project] --> B[XSS Scan]
    B --> C[Injection Scan]
    C --> D[Crypto Weakness Scan]
    D --> E[Secret Scan - 2nd pass]
    E --> F[Config Security Scan]
    F --> G[Prototype Pollution Scan]
    G --> H{Non-cleanable HIGH/CRITICAL<br/>or riskScore >= threshold?}
    H -->|yes| BLK[BLOCKED]
    H -->|no, violations found| CLN[CLEANED]
    H -->|no violations| PASS[PASS]
    CLN --> I[Build Security - Layer 4]
    PASS --> I
```

## 4. What each scanner catches

| Scanner | Detects | Cleanable? |
|---|---|---|
| XSSScanner | `dangerouslySetInnerHTML` fed a dynamic expression instead of a static string | No — needs a deliberate sanitizer |
| InjectionScanner | SQL built by concatenation/interpolation; `exec`/`execSync`/`spawn` with dynamic args; filesystem calls fed a request-derived path | No — needs a deliberate rewrite |
| CryptoWeaknessScanner | `Math.random()` in a security-sensitive context; `createHash('md5'\|'sha1')` | No — algorithm change is deliberate |
| SecretScanner | Hardcoded API keys/tokens/private keys **reintroduced by the Project Builder itself**, not just the raw LLM output | **Yes** — redacted automatically |
| ConfigSecurityScanner | CORS wildcard origin; `res.cookie()` missing `httpOnly`/`secure`/`sameSite` | **Yes** — safe defaults applied automatically |
| PrototypePollutionScanner | `Object.assign`/`merge` fed `req.body` directly; dynamic key assignment from request input | No — needs an explicit allowlist |

## 5. Why a second secret scan (Layer 2 already has one)

Layer 2 only ever sees the *raw LLM output*. It cannot catch a value that
never came from the model — for example a sample API key left in a
Project Builder boilerplate template (a config file scaffolded for every
project, independent of what the AI generated). This is deliberate
defense-in-depth, not redundant duplication: two different sources of
risk, two checkpoints.

## 6. Risk score

Same philosophy as Layers 1 and 2: the single most severe violation
dominates the score, every additional violation only contributes 15% of
its own weight. A combination of several individually-cleanable findings
(e.g. a CORS wildcard + an insecure cookie + a hardcoded secret) can still
cross the policy's block threshold and force `BLOCKED` — covered
explicitly by the integration test `"several individually-cleanable
findings can still cross the risk threshold"`.

## 7. Usage

```ts
import { createCodeSecurityService } from "./index";

const service = createCodeSecurityService("MEDIUM");

const result = await service.scan({
  project: assembledProjectFromBuilder, // { files: [{ path, content }, ...] }
  projectContext: {
    projectId: "proj-123",
    projectType: "showcase-website",
    sector: "bakery",
    securityPolicyLevel: "MEDIUM",
  },
});

if (result.status === "PASS" || result.status === "CLEANED") {
  buildSecurity.run(result.sanitizedProject);
} else {
  // BLOCKED: surface result.securityReport, do not build/deploy
}
```

## 8. Tests — actually executed

```
tsx --test tests/*.test.ts
# tests 33
# pass 33
# fail 0
```

Coverage: each scanner unit-tested in isolation, plus an end-to-end
integration suite covering `PASS`, `CLEANED` (auto-repaired cookie),
`BLOCKED` on SQL injection, `BLOCKED` on dynamic `dangerouslySetInnerHTML`,
`BLOCKED` from several cleanable findings combining past the risk
threshold, and edge cases (empty project, a dangerous pattern buried
inside an otherwise ordinary file).

Two real bugs were found and fixed while writing these tests (documented
honestly, not swept under the rug):
1. A `\b` word-boundary regex silently failed to match `token`/`session`
   inside a camelCase identifier like `sessionToken` (no boundary exists
   between "session" and "Token") — fixed by dropping the boundary anchors.
2. The initial `dangerouslySetInnerHTML` detector used a single regex
   capture group, which broke on a template literal containing `${...}`
   (its own `}` was mistaken for the end of the expression) — replaced
   with a brace-aware mini-parser that correctly skips over string/
   template contents.

To run in your own project once you have network access:

```bash
npm install --save-dev @types/node   # replaces types/node-shim.d.ts — delete it after
npx tsc --noEmit --strict
npx tsx --test tests/*.test.ts       # or your preferred runner (jest/vitest)
```

## 9. Known sandbox limitation

Same as Layers 1 and 2: no network access in this environment, so no
external SAST library (Semgrep/CodeQL) was used — every scanner here is a
hand-rolled, regex/heuristic-based check appropriate for a hackathon-scale
static analysis pass. `types/node-shim.d.ts` provides the minimal ambient
Node types actually used (`process.hrtime`, `console.log`); delete it once
`@types/node` is installed for real.
