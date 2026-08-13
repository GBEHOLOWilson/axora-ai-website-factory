"use strict";
/**
 * types/index.ts
 *
 * Shared types for the Deployment Compatibility Engine (Security Engine
 * — Layer 6). Same Common Contract shape as Layers 1-5 (status / score /
 * violations / recommendations / executionTime / report), so this module
 * stays interchangeable inside the Security Engine orchestrator.
 *
 * ONE DELIBERATE DIFFERENCE, DOCUMENTED HERE SO IT IS NEVER MISREAD:
 * every earlier layer computes a `riskScore` where HIGHER = MORE
 * DANGEROUS. This layer computes a `readinessScore` where HIGHER = MORE
 * READY TO DEPLOY. The question this layer answers isn't "is this
 * dangerous?" — it's "will this actually run once deployed?". Inverting
 * the polarity keeps the number intuitive for its own domain (a 95%
 * readiness score reads naturally as "almost ready"), at the cost of
 * requiring the reader to remember the direction flips here. See
 * `calculateReadinessScore` in DeploymentCompatibilityService.ts for the
 * inverted formula, mirrored directly from the risk-score algorithm used
 * everywhere else.
 */
Object.defineProperty(exports, "__esModule", { value: true });
