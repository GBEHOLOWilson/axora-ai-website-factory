# Deployment Compatibility Engine — Security Engine, Layer 6

Sixth layer of TECH ONE's Security Engine. Runs after Image Security,
before Runtime Security. Its question is fundamentally different from
every earlier layer:

> **Layers 1-5 ask "is this dangerous?". Layer 6 asks "will this actually
> run once deployed on Wayhost?"** A project can be perfectly secure —
> zero secrets, no root, no CVEs — and still fail at deploy time because
> of a Node version mismatch, an undeclared environment variable, or a
> rendering mode the selected hosting offer can't run.

## 1. The score polarity inversion — read this first

Every earlier layer computes a `riskScore` where **higher = more
dangerous**. This layer computes a `readinessScore` where **higher =
more ready to deploy**. This is a deliberate, documented inversion, not
an inconsistency:

```ts
// Layers 1-5 (risk, higher = worse):
score = highestSeverityWeight + 0.15 * sum(otherWeights)

// Layer 6 (readiness, higher = better) — same weighted formula, inverted:
readinessScore = 100 - (highestSeverityWeight + 0.15 * sum(otherWeights))
```

A 95% readiness score reads naturally as "almost ready" — inverting it
keeps the number intuitive for its own domain, at the cost of requiring
the reader to remember the direction flips here. See
`calculateReadinessScore` in `DeploymentCompatibilityService.ts`.

## 2. Architecture

```
deployment-compatibility-engine/
│
├── DeploymentCompatibilityService.ts  ← orchestrator, single entry point
├── NodeVersionScanner.ts               ← declared Node engine vs Wayhost runtime
├── EnvironmentVariableScanner.ts       ← process.env.X reads with no declaration
├── BuildStartScriptScanner.ts          ← package.json build/start scripts
├── StaticAssetScanner.ts               ← asset references that resolve nowhere
├── PortConfigurationScanner.ts         ← listening port vs offer expectation
├── ExportModeScanner.ts                ← SSR vs static vs selected offer
├── DeploymentPolicy.ts                 ← expected port per Wayhost offer
├── DeploymentLogger.ts                 ← structured audit log
├── DeploymentReport.ts                 ← human-readable ReadinessReport builder
├── interfaces/                         ← one interface per scanner (DI, mockable)
├── types/                              ← shared types + Common Contract
├── tests/                              ← unit + integration tests (32/32 passing)
└── index.ts                            ← public entry point / default DI wiring
```

## 3. Common Contract, with the READY/FIXABLE/NOT_READY vocabulary

Same shape as Layers 1-5, so this module stays interchangeable inside
the Security Engine orchestrator — no RETRY here either (no LLM to ask
for a new generation at this stage):

| Status | Risk-layer equivalent | Meaning |
|---|---|---|
| `READY` | `PASS` | Everything compatible, deploy directly |
| `FIXABLE` | `CLEANED` | Auto-corrected (env placeholder injected, port remapped) |
| `NOT_READY` | `BLOCKED` | Structural incompatibility — needs a human decision |

## 4. Flow diagram

```mermaid
flowchart TD
    A[Image validated - Layer 5] --> B[Node Version Scan]
    B --> C[Env Variable Scan]
    C --> D[Build/Start Script Scan]
    D --> E[Static Asset Scan]
    E --> F[Port Configuration Scan]
    F --> G[Export Mode Scan]
    G --> H{Non-fixable violation<br/>with severity >= MEDIUM?}
    H -->|yes| NR[NOT_READY]
    H -->|no, violations found| FX[FIXABLE]
    H -->|no violations| RD[READY]
    FX --> I[Runtime Security - Layer 7]
    RD --> I
```

## 5. Sequence diagram

```mermaid
sequenceDiagram
    participant Image as Image Security (Layer 5)
    participant Service as DeploymentCompatibilityService
    participant Node as NodeVersionScanner
    participant Env as EnvironmentVariableScanner
    participant Scripts as BuildStartScriptScanner
    participant Assets as StaticAssetScanner
    participant Port as PortConfigurationScanner
    participant Export as ExportModeScanner
    participant Runtime as Runtime Security (Layer 7)

    Image->>Service: validated project + wayhostOffer + declaredPort
    Service->>Node: scan(project, supportedNodeVersions)
    Service->>Env: scan(project)
    Env-->>Service: violations + project with .env placeholders
    Service->>Scripts: scan(project)
    Service->>Assets: scan(project)
    Service->>Port: scan(project, declaredPort, offer)
    Port-->>Service: violations + project with rewritten port
    Service->>Export: scan(project, offer)
    Service->>Service: computeReadinessScore + decide
    Service-->>Runtime: READY / FIXABLE (sanitizedProject)
    Service-->>Image: NOT_READY (sanitizedProject = null)
```

## 6. Why this layer never blocks on aggregate score alone

Layer 5 (Image Security) shipped a real bug: its orchestrator blocked a
Dockerfile purely because the combined risk score crossed the policy
threshold, even though every individual violation was cleanable. This
layer is built from the start to never repeat that mistake:

```
NOT_READY  ⟺  at least one violation has fixable === false AND severity !== "LOW"
```

The readiness score is informational — it feeds the report and the
jury-facing percentage — but it never gates the decision by itself.
Explicitly tested: `"several individually-fixable issues combine without
forcing a block"` (three combined MEDIUM findings, all fixable, still
returns `FIXABLE`), and `"a fully static project against a container
offer as low-severity, non-blocking"` (a LOW-severity, non-fixable,
purely informational finding that must never block alone).

## 7. Fixable vs. Not Ready, by category

| Category | Fixable? | Why |
|---|---|---|
| `NODE_VERSION_UNSUPPORTED` | No | Silently rewriting the engine could mask a real incompatibility |
| `MISSING_ENV_VAR` | **Yes** | Placeholder appended to `.env`, flagged for the user to fill in |
| `MISSING_BUILD_SCRIPT` / `MISSING_START_SCRIPT` | No | Inventing a script risks masking real misconfiguration |
| `BROKEN_ASSET_REFERENCE` | No | Cannot fabricate the missing asset's content |
| `PORT_MISMATCH` | **Yes** | Rewriting a `.listen(port)` call is a safe, mechanical change |
| `EXPORT_MODE_MISMATCH` (SSR on static) | No | Switching offers or removing routes is a product decision |
| `EXPORT_MODE_MISMATCH` (static on container/ssr) | No, but LOW severity | Not broken — just unnecessarily provisioned; informational only |

## 8. Usage

```ts
import { createDeploymentCompatibilityService } from "./index";

const service = createDeploymentCompatibilityService();

const result = await service.check({
  project: imageValidatedProject, // { files, packageJson }
  declaredPort: 8080,
  wayhostOffer: "ssr",
  supportedNodeVersions: [18, 20, 22],
  projectContext: { projectId: "proj-123", projectType: "showcase-website" },
});

if (result.status === "READY" || result.status === "FIXABLE") {
  runtimeSecurity.run(result.sanitizedProject);
} else {
  // NOT_READY: surface result.readinessReport, do not deploy
}
```

## 9. Tests — actually executed

```
tsx --test tests/*.test.ts
# tests 32
# pass 32
# fail 0
```

Coverage: each scanner unit-tested in isolation, plus an end-to-end
integration suite covering `READY`, `FIXABLE` (port auto-remap),
`NOT_READY` (unsupported Node version; SSR-on-static), the explicit
"several fixable issues don't force a block" case, and edge cases (empty
project, one non-fixable issue mixed among several fixable ones — still
`NOT_READY`, proving the exemption is precise, not blanket).

One real design bug was found and fixed while writing these tests,
documented honestly rather than hidden: the first version of the
decision rule treated **any** non-fixable violation as blocking,
including the intentionally-informational "static project on a
container offer" LOW-severity finding — which meant a project that
wasn't actually broken still came back `NOT_READY`. Fixed by requiring
severity `>= MEDIUM` in addition to `fixable: false` (see section 6).

## 10. Known sandbox limitation

Same as every earlier layer: no network access, so `types/node-shim.d.ts`
provides the minimal ambient Node types actually used
(`process.hrtime`, `console.log`). Delete it once `@types/node` is
installed for real. All detection here is heuristic/regex-based,
appropriate for a hackathon-scale static check — a production version
would parse `package.json` with a real JSON schema and resolve asset
imports through the actual bundler's module resolution instead.
