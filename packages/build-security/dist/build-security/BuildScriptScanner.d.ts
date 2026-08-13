import { IScanner } from './interfaces';
import { FileEntry, ProjectContext, ScannerResult } from './types';
export declare class BuildScriptScanner implements IScanner {
    readonly name = "BuildScriptScanner";
    scan(files: FileEntry[], _context?: ProjectContext): ScannerResult;
}
