import { IScanner } from './interfaces';
import { FileEntry, ProjectContext, ScannerResult } from './types';
/**
 * Detects malicious npm lifecycle scripts — the classic supply-chain attack vector where a
 * dependency (or a transitive sub-dependency listed directly in package.json for this project)
 * runs arbitrary code the instant `npm install` executes, before any application code runs.
 */
export declare class SupplyChainScriptScanner implements IScanner {
    readonly name = "SupplyChainScriptScanner";
    scan(files: FileEntry[], _context?: ProjectContext): ScannerResult;
}
