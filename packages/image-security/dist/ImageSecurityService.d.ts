/**
 * ImageSecurityService.ts
 *
 * Single responsibility: orchestrate the Image Security pipeline.
 * This is the ONLY public entry point of the module — no Dockerfile
 * reaches the actual `docker build` step without going through
 * ImageSecurityService.evaluate().
 *
 * Flow:
 *   Dockerfile -> run all 4 scanners -> violations[]
 *     none / score < cleanThreshold           -> PASS
 *     any non-cleanable violation, OR
 *     score >= blockThreshold                 -> BLOCKED
 *     otherwise                               -> rewrite (sanitize) ->
 *         re-scan -> residual still risky?    -> BLOCKED
 *                                              -> CLEANED
 *   -> log -> report -> return ImageSecurityResultDto
 *
 * No RETRY here (unlike Layer 2): there is no LLM to ask for a new
 * generation at this stage — matches Layers 3 and 4.
 *
 * All collaborators are injected through the constructor (Dependency
 * Injection) — the service never instantiates its dependencies.
 */
import { IBaseImageScanner, IDockerfileLintScanner, IExposedPortScanner, IImageSecurityLogger, IImageSecurityPolicy, IImageSecurityReport, IImageSecurityService, ILayerSecretScanner } from "./interfaces";
import { ImageSecurityContextDto, ImageSecurityResultDto } from "./types/ImageSecurityTypes";
export declare class ImageSecurityService implements IImageSecurityService {
    private readonly lintScanner;
    private readonly baseImageScanner;
    private readonly layerSecretScanner;
    private readonly exposedPortScanner;
    private readonly policy;
    private readonly logger;
    private readonly reportGenerator;
    constructor(lintScanner: IDockerfileLintScanner, baseImageScanner: IBaseImageScanner, layerSecretScanner: ILayerSecretScanner, exposedPortScanner: IExposedPortScanner, policy: IImageSecurityPolicy, logger: IImageSecurityLogger, reportGenerator: IImageSecurityReport);
    evaluate(context: ImageSecurityContextDto): Promise<ImageSecurityResultDto>;
    private runScanners;
    /** Same scoring philosophy as Layers 1-4: the worst violation dominates. */
    private computeRiskScore;
    private static levelFor;
}
