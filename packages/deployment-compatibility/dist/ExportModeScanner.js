"use strict";
/**
 * ExportModeScanner.ts
 *
 * Detects a mismatch between how the project is built and what the
 * selected Wayhost offer can actually run:
 *
 *  - An SSR-dependent project (API routes, `getServerSideProps`, other
 *    server-only code) selected against a "static" offer is a hard
 *    failure — static hosting cannot execute server code at all.
 *    NOT_READY, not auto-fixable: switching offers or removing
 *    server-dependent code is a product decision, not a mechanical fix.
 *  - A fully static project selected against "ssr"/"container" is not
 *    broken — it will still run — just unnecessarily provisioned.
 *    Flagged as a low-severity recommendation only, never blocking.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ExportModeScanner = void 0;
const SSR_INDICATOR_RE = /\/api\/|getServerSideProps|getInitialProps|export const dynamic/;
function projectIsSSRDependent(project) {
    return project.files.some((f) => SSR_INDICATOR_RE.test(f.path) || SSR_INDICATOR_RE.test(f.content));
}
class ExportModeScanner {
    scan(project, wayhostOffer) {
        const violations = [];
        const isSSR = projectIsSSRDependent(project);
        if (wayhostOffer === "static" && isSSR) {
            violations.push({
                category: "EXPORT_MODE_MISMATCH",
                severity: "CRITICAL",
                detail: 'Project contains server-dependent code (API routes / getServerSideProps) but the "static" Wayhost offer cannot execute server code. Switch to the "ssr" or "container" offer, or remove the server-dependent routes.',
                location: "rendering mode",
                fixable: false,
            });
        }
        else if (wayhostOffer !== "static" && !isSSR) {
            violations.push({
                category: "EXPORT_MODE_MISMATCH",
                severity: "LOW",
                detail: `Project appears fully static but the "${wayhostOffer}" offer provisions a long-lived server — the "static" offer would be simpler and cheaper.`,
                location: "rendering mode",
                fixable: false,
            });
        }
        return { violations, project };
    }
}
exports.ExportModeScanner = ExportModeScanner;
