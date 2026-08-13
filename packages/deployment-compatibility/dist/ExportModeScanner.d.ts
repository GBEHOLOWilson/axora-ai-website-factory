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
import type { IExportModeScanner } from "./interfaces";
import type { DeploymentProject, StepResult, WayhostOffer } from "./types";
export declare class ExportModeScanner implements IExportModeScanner {
    scan(project: DeploymentProject, wayhostOffer: WayhostOffer): StepResult;
}
