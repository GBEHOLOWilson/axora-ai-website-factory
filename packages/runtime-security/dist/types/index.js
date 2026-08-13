"use strict";
/**
 * types/index.ts
 *
 * Shared type definitions for the Runtime Security module (Layer 7).
 *
 * This layer sits after Deployment Compatibility Engine (Layer 6) and
 * before the final Security Assessment Report (Layer 8). It stays on
 * static analysis of the generated Fastify server code — there is no
 * live process to probe in this sandbox — but the *category* of what
 * it looks for is runtime defense posture, not source-level
 * vulnerabilities (already covered by Code Security, Layer 3) or
 * build-time supply chain risk (Build Security, Layer 4).
 */
Object.defineProperty(exports, "__esModule", { value: true });
