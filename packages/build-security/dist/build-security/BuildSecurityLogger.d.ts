import { BuildSecurityLogEntry, IBuildSecurityLogger } from './interfaces';
export declare class BuildSecurityLogger implements IBuildSecurityLogger {
    private readonly history;
    log(entry: BuildSecurityLogEntry): void;
    getHistory(): ReadonlyArray<BuildSecurityLogEntry>;
}
