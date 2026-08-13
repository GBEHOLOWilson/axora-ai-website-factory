import { IScanner } from './interfaces';
import { FileEntry, LockfileEntry, ProjectContext, ScannerResult } from './types';
/**
 * Without a trustworthy, single lockfile, `npm install` can resolve different transitive
 * versions on two different runs — the build that was tested (and scanned by the other four
 * scanners in this layer) is not guaranteed to be the build that gets deployed. This scanner
 * does not touch package-manager registries; it only reasons about what was assembled.
 */
export declare class LockfileIntegrityScanner implements IScanner {
    readonly name = "LockfileIntegrityScanner";
    scan(files: FileEntry[], _context: ProjectContext, lockfiles?: LockfileEntry[]): ScannerResult;
    /**
     * A dependency can appear in a lockfile in several shapes depending on the package manager
     * and lockfile version: npm v1 ("dependencies": {"react": ...}), npm v2/v3
     * ("node_modules/react": ...), or yarn.lock ("react@^18.0.0:" / react@^18.0.0:). We only need
     * to know it is *present somewhere*, not parse the exact resolved version.
     */
    private isDependencyPresent;
}
