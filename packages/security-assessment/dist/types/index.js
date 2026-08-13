"use strict";
/**
 * Shared types for the Security Assessment Report layer (Layer 8 — the final aggregator
 * of the Security Engine). This layer performs no scanning of its own: it consumes the
 * seven outputs already produced by Layers 1-7 (each conforming to the Common Security
 * Contract: status / riskScore|readinessScore / violations / recommendations /
 * executionTime / securityReport) and produces a single GO / GO_WITH_WARNINGS / NO_GO
 * verdict for the pitch and for deployment.
 */
Object.defineProperty(exports, "__esModule", { value: true });
