import { IScanner } from './interfaces';
import { FileEntry, ProjectContext, ScannerResult } from './types';
/**
 * This is the most React/Next.js-specific check in the whole Security Engine.
 *
 * A secret scanner that only looks at source code (Layer 2, and the re-pass in Layer 3) will
 * never catch this: the danger here is not that a key is hardcoded, it's that a perfectly
 * "clean-looking" environment variable is *named* with a public-bundler prefix, so the bundler
 * inlines its value into the JavaScript served to every visitor. The leak happens at build time,
 * not in the source.
 */
export declare class ClientSecretExposureScanner implements IScanner {
    readonly name = "ClientSecretExposureScanner";
    scan(files: FileEntry[], _context?: ProjectContext): ScannerResult;
    private scanEnvContent;
    private scanSourceReferences;
}
