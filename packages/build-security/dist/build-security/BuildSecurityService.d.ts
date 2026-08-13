import { IBuildSecurityLogger, IBuildSecurityPolicy, IBuildSecurityReport, IBuildSecurityService, IScanner } from './interfaces';
import { BuildSecurityInput, BuildSecurityOutput } from './types';
/**
 * Layer 4 orchestrator: Build Security.
 *
 * Code Security (code source audité)
 *    ↓
 * Build Security  ← you are here
 *    ↓
 * Image Security (Docker/Trivy)
 *
 * Runs every scanner independently (each has a single responsibility), merges their violations,
 * asks the policy for a PASS/CLEANED/BLOCKED decision, logs the run, and produces a report.
 * Scanners are injected so each can be unit-tested in isolation and swapped (e.g. a real
 * OSV.dev-backed DependencyVulnerabilityScanner in production) without touching this class.
 */
export declare class BuildSecurityService implements IBuildSecurityService {
    private readonly policy;
    private readonly logger;
    private readonly report;
    private readonly scanners;
    constructor(scanners?: IScanner[], policy?: IBuildSecurityPolicy, logger?: IBuildSecurityLogger, report?: IBuildSecurityReport);
    analyze(input: BuildSecurityInput): BuildSecurityOutput;
    private buildRecommendations;
}
