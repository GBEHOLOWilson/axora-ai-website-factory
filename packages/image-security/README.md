# Image Security

**Layer 5 of 8 of the TECH ONE Security Engine** — EPITNET Hackathon 2026
AI-powered Website Generator, deployed on Wayhost.

> Build Security audited the npm toolchain. Image Security audits the
> Dockerfile itself, before `docker build` ever runs.

---

## 1. Purpose

`ImageSecurity` performs **static analysis of the Dockerfile** — base
image identity/pinning, root-user execution, secrets embedded in layer
instructions, unnecessary exposed ports, and general hardening
best-practices (multi-stage builds, HEALTHCHECK, ADD vs COPY).

## 2. Scope (read this before comparing to a "real" Trivy scan)

A production-grade image scanner (Trivy, Grype, Snyk Container) inspects
the **built image**: its OS layers, installed system packages, and their
known CVEs. That requires a Docker daemon and a live vulnerability feed —
neither is available in this hackathon sandbox (no Docker-in-Docker, no
network access).

**Image Security here is deliberately scoped to static Dockerfile
analysis instead.** This is a documented scope choice, not a missed
requirement — see the Couche 5 spec: *"cohérent avec le fait qu'on n'a
pas d'accès réseau/Docker daemon en environnement de hackathon."* Wiring
a real `trivy image <tag>` call behind the same `IImageSecurityService`
contract is a drop-in extension for production — the interface doesn't
change, only what backs it.

## 3. Architecture

```
image-security/
│
├── ImageSecurityService.ts       # orchestrator — the ONLY public entry point
├── DockerfileLintScanner.ts      # USER, multi-stage, HEALTHCHECK, ADD vs COPY
├── BaseImageScanner.ts           # tag pinning, official/verified image identity
├── LayerSecretScanner.ts         # secrets in ARG/ENV/COPY (the differentiator)
├── ExposedPortScanner.ts         # sensitive/unnecessary EXPOSE ports
├── ImageSecurityPolicy.ts        # score thresholds per policy level
├── ImageSecurityLogger.ts        # audit trail (stdout JSON by default)
├── ImageSecurityReport.ts        # builds the human-readable report
├── interfaces/index.ts           # contracts for every component (DI)
├── types/ImageSecurityTypes.ts
├── tests/                        # unit + integration tests (node:test)
└── index.ts                      # public exports + composition root
```

Same discipline as Layers 1-4: every scanner is injected by interface,
none is instantiated by the orchestrator directly.

### Why LayerSecretScanner never cleans

Every other cleanable scanner here rewrites the Dockerfile safely
*before* any `docker build` has run — there is no image history yet to
worry about. `LayerSecretScanner` is the one exception: it always marks
its findings `cleanable: false`. Per the layer's decision table, a
secret-looking `ARG`/`ENV`/`COPY .env` always forces `BLOCKED`, on
purpose — not because a text edit couldn't remove the line, but because
finding one means a human needs to **rotate the actual secret and
redesign how it's injected** (Docker BuildKit secrets, a runtime env,
or a secrets manager). Silently deleting the line would hide that a
credential may already be compromised.

## 4. Threats covered

| Category | What it catches |
|---|---|
| `UNPINNED_BASE_IMAGE` | `FROM node` or `FROM node:latest` — the same Dockerfile can resolve to a different image tomorrow |
| `UNOFFICIAL_BASE_IMAGE` | Base image outside Docker Official Images / known publishers — never auto-fixed |
| `ROOT_USER` | No `USER` instruction — the container runs as root by default |
| `MISSING_MULTISTAGE_BUILD` | Build tooling (`npm run build`) present in a single-stage image, unnecessarily widening the final image's attack surface |
| `MISSING_HEALTHCHECK` | No `HEALTHCHECK` — an orchestrator cannot detect a hung container |
| `ADD_INSTEAD_OF_COPY` | `ADD` used where `COPY` would do (implicit remote-fetch/auto-extract behaviour) |
| `SECRET_IN_LAYER` | Secret-looking `ARG`/`ENV`, or an `.env` file `COPY`'d into the image — recoverable via `docker history` even if removed later |
| `UNNECESSARY_EXPOSED_PORT` | `EXPOSE 22`/`5432`/etc. on a website container that should only serve HTTP(S) |

## 5. Decisions — 3, not 4

Like Layers 3 and 4 (and unlike Layers 1-2), there is **no RETRY**: by
this stage there is no LLM left to ask for a new generation.

| Decision | Trigger |
|---|---|
| `PASS` | No violations, or score below the clean threshold |
| `CLEANED` | Every violation found is mechanically fixable, and the rewritten Dockerfile scores below the block threshold |
| `BLOCKED` | Any non-cleanable violation (secret in a layer, unofficial base image) — **or** the rewritten Dockerfile still scores at/above the block threshold |

A subtlety worth flagging (found via the integration test, see §8): a
Dockerfile can accumulate several *individually cleanable* violations
(e.g. root user + missing healthcheck + a sensitive exposed port) whose
**combined** score already sits above the block threshold. The service
does **not** block in that case without trying — it always attempts the
fix first when nothing is non-cleanable, and only blocks if the
*residual* score (after rewriting) is still too high. Blocking a fully
fixable Dockerfile without even attempting the fix would defeat the
purpose of having a cleaner.

## 6. Flow diagram

```mermaid
flowchart TD
    A[Dockerfile] --> B[DockerfileLintScanner.scan]
    A --> C[BaseImageScanner.scan]
    A --> D[LayerSecretScanner.scan]
    A --> E[ExposedPortScanner.scan]
    B & C & D & E --> F[violations[] + risk score]
    F --> G{score < cleanThreshold?}
    G -- yes --> H[PASS]
    G -- no --> I{any non-cleanable violation?}
    I -- yes --> J[BLOCKED]
    I -- no --> K[Sanitize: Lint + BaseImage + Port rewrites]
    K --> L[Re-scan rewritten Dockerfile]
    L --> M{residual non-cleanable OR score >= blockThreshold?}
    M -- yes --> J
    M -- no --> N[CLEANED]
    H --> O[Log + Report]
    J --> O
    N --> O
    O --> P[Return ImageSecurityResultDto]
```

## 7. Usage

```typescript
import { createImageSecurityService, ImagePolicyLevel } from "./image-security";

const imageSecurity = createImageSecurityService();

const result = await imageSecurity.evaluate({
  dockerfile: { content: generatedDockerfileContent },
  projectId: project.id,
  projectType: project.type,
  securityPolicy: ImagePolicyLevel.MEDIUM,
});

if (result.status === "BLOCKED") {
  return reject(result.securityReport);
}

// PASS or CLEANED — result.sanitizedDockerfile is safe to hand to `docker build`
await deploymentCompatibilityEngine.build(result.sanitizedDockerfile);
```

## 8. Testing — real execution, no jest required

Unlike Layers 1-2 (blocked on installing `@types/jest`/`jest` without
network access), this module's tests run with Node's **built-in** test
runner (`node:test` + `node:assert/strict`, available since Node 18),
executed directly through `tsx` — no test framework installation
needed at all:

```bash
npm install   # only @types/node, for editor/tsc support — not required to run tests
npm run typecheck
npm test      # tsx --test tests/*.test.ts
```

**This was run for real in this environment: 31/31 tests pass.**
Compilation was also verified in strict mode (`tsc --noEmit`), including
confirming the module's *source* compiles cleanly on its own — only the
test files need `@types/node` for `node:test`/`node:assert` type
declarations (a temporary local shim was used to strict-type-check the
tests here without network access, then deleted; it is not part of this
delivery — `npm install` gives you the real declarations).

One real bug was found and fixed by actually running these tests:

- **`BaseImageScanner.sanitize()` regex over-reach.** The first version
  pinned an unpinned base image with a whole-content regex
  (`\bnode\b`), which also matched the string `"node"` inside an
  unrelated `CMD ["node", "index.js"]` array — corrupting the run
  command while "fixing" the `FROM` line. Fixed by scoping the rewrite
  to lines matching the `FROM` instruction pattern only. Covered by
  `BaseImageScanner.test.ts`'s `sanitize()` test.
- **Premature BLOCKED before attempting to clean.** The first version
  of `ImageSecurityService` blocked whenever the aggregate risk score
  reached the block threshold, even when every single violation was
  individually cleanable. A Dockerfile with root user + missing
  healthcheck + an exposed sensitive port scored high enough in
  aggregate to trip that check, so it was blocked without ever trying
  the fix. Fixed by only pre-empting the cleaning attempt when a
  **non-cleanable** violation is present; the aggregate score is now
  only evaluated *after* the rewrite, against the residual violations.
  Covered by `ImageSecurityService.test.ts`'s `"CLEANS a Dockerfile
  with only mechanically-fixable issues"` test.

## 9. Compliance with the Common Security Contract

| Contract field | Image Security mapping |
|---|---|
| `status` | `PASS` \| `CLEANED` \| `BLOCKED` |
| `score` | `riskScore` (0–100) |
| `warnings` / `recommendations` | `recommendations[]` |
| `errors` | non-cleanable violations surfaced via `violations[]` |
| `executionTime` | `executionTimeMs` |

Same weighted scoring philosophy as every earlier layer: the single
highest-severity violation dominates the score, additional violations
each add 15% of their own severity, clamped to [0, 100].
