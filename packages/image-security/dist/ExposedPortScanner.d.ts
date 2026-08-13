/**
 * ExposedPortScanner.ts
 *
 * Single responsibility: flag EXPOSE instructions that open a
 * sensitive, unexpected port on a website-generator container (SSH,
 * databases, RDP, etc.) — these should never be reachable from a
 * container whose only job is serving a generated website.
 */
import { IExposedPortScanner } from "./interfaces";
import { DockerfileDto, ImageViolationDto } from "./types/ImageSecurityTypes";
export declare class ExposedPortScanner implements IExposedPortScanner {
    scan(dockerfile: DockerfileDto): ImageViolationDto[];
    sanitize(dockerfile: DockerfileDto, violations: ImageViolationDto[]): DockerfileDto;
}
