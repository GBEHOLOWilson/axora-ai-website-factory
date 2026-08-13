import { BuildSecurityInput, BuildSecurityOutput, FileEntry, LockfileEntry, ProjectContext, ScannerResult, SecurityPolicyLevel, SecurityStatus, Violation } from '../types';
export interface IScanner {
    readonly name: string;
    scan(files: FileEntry[], context: ProjectContext, lockfiles?: LockfileEntry[]): ScannerResult;
}
export interface IBuildSecurityPolicy {
    getBlockingSeverities(level: SecurityPolicyLevel): ReadonlySet<Violation['severity']>;
    computeStatus(violations: Violation[], level: SecurityPolicyLevel): SecurityStatus;
}
export interface BuildSecurityLogEntry {
    timestamp: string;
    userId: string;
    projectId: string;
    riskScore: number;
    detectedViolations: number;
    decision: SecurityStatus;
    executionDuration: number;
}
export interface IBuildSecurityLogger {
    log(entry: BuildSecurityLogEntry): void;
    getHistory(): ReadonlyArray<BuildSecurityLogEntry>;
}
export interface BuildSecurityReportInput {
    status: SecurityStatus;
    riskScore: number;
    violations: Violation[];
    recommendations: string[];
    executionTime: number;
    projectId: string;
}
export interface IBuildSecurityReport {
    generate(data: BuildSecurityReportInput): string;
}
export interface IBuildSecurityService {
    analyze(input: BuildSecurityInput): BuildSecurityOutput;
}
