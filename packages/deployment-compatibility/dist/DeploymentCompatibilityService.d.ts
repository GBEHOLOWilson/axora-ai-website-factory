/**
 * DeploymentCompatibilityService.ts
 *
 * Orchestrator for Layer 6. Runs after Image Security, before Runtime
 * Security.
 *
 * Pipeline:
 *   Node Version → Env Variable → Build/Start Script → Static Asset
 *   → Port Configuration → Export Mode → decide
 *
 * DECISION LOGIC — DELIBERATELY DIFFERENT FROM THE RISK-SCORING LAYERS:
 *
 * Layer 5 (Image Security) shipped a bug where the orchestrator blocked
 * a Dockerfile purely because the *aggregate* risk score crossed the
 * policy threshold, even though every individual violation was
 * cleanable. This layer is built to never repeat that mistake: status
 * is NOT_READY only when a genuinely structural violation exists — one
 * that is both `fixable: false` AND severity MEDIUM or above. A LOW-
 * severity, non-fixable finding (e.g. "this static project would be
 * cheaper on Wayhost's static offer") is informational and never blocks
 * by itself. The readinessScore is otherwise informational (it feeds the
 * report and the jury-facing percentage), never a blocking gate on its
 * own. Ten fixable issues combined can drag the score down without ever
 * forcing NOT_READY — because "ten small, correctable things" is a
 * fundamentally different situation from "one thing that requires a
 * human decision".
 */
import type { IBuildStartScriptScanner, IDeploymentCompatibilityService, IDeploymentLogger, IDeploymentReportGenerator, IEnvironmentVariableScanner, IExportModeScanner, INodeVersionScanner, IPortConfigurationScanner, IStaticAssetScanner } from "./interfaces";
import type { DeploymentCompatibilityInput, DeploymentCompatibilityResult } from "./types";
export declare class DeploymentCompatibilityService implements IDeploymentCompatibilityService {
    private readonly nodeVersionScanner;
    private readonly environmentVariableScanner;
    private readonly buildStartScriptScanner;
    private readonly staticAssetScanner;
    private readonly portConfigurationScanner;
    private readonly exportModeScanner;
    private readonly logger;
    private readonly reportGenerator;
    constructor(nodeVersionScanner: INodeVersionScanner, environmentVariableScanner: IEnvironmentVariableScanner, buildStartScriptScanner: IBuildStartScriptScanner, staticAssetScanner: IStaticAssetScanner, portConfigurationScanner: IPortConfigurationScanner, exportModeScanner: IExportModeScanner, logger: IDeploymentLogger, reportGenerator: IDeploymentReportGenerator);
    check(input: DeploymentCompatibilityInput): Promise<DeploymentCompatibilityResult>;
}
