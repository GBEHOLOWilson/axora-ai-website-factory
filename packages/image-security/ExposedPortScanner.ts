/**
 * ExposedPortScanner.ts
 *
 * Single responsibility: flag EXPOSE instructions that open a
 * sensitive, unexpected port on a website-generator container (SSH,
 * databases, RDP, etc.) — these should never be reachable from a
 * container whose only job is serving a generated website.
 */

import { IExposedPortScanner } from "./interfaces";
import { DockerfileDto, ImageViolationCategory, ImageViolationDto } from "./types/ImageSecurityTypes";

const EXPOSE_PATTERN = /^EXPOSE\s+(.+)$/gim;

const SENSITIVE_PORTS: Record<number, string> = {
  21: "FTP",
  22: "SSH",
  23: "Telnet",
  25: "SMTP",
  3306: "MySQL",
  3389: "RDP",
  5432: "PostgreSQL",
  6379: "Redis",
  27017: "MongoDB",
};

const EXPECTED_WEB_PORTS = new Set([80, 443, 3000, 3001, 4000, 5000, 8000, 8080]);

export class ExposedPortScanner implements IExposedPortScanner {
  public scan(dockerfile: DockerfileDto): ImageViolationDto[] {
    const violations: ImageViolationDto[] = [];

    for (const match of dockerfile.content.matchAll(EXPOSE_PATTERN)) {
      for (const token of match[1].split(/\s+/)) {
        const port = Number.parseInt(token.split("/")[0], 10);
        if (Number.isNaN(port)) continue;

        if (port in SENSITIVE_PORTS) {
          violations.push({
            category: ImageViolationCategory.UNNECESSARY_EXPOSED_PORT,
            detail: `Port ${port} (${SENSITIVE_PORTS[port]}) is exposed — a website container should never expose this service.`,
            severity: 70,
            cleanable: true, // safe to strip: a static/SSR website has no legitimate reason to expose it
            location: `Dockerfile (EXPOSE ${port})`,
          });
        } else if (!EXPECTED_WEB_PORTS.has(port)) {
          violations.push({
            category: ImageViolationCategory.UNNECESSARY_EXPOSED_PORT,
            detail: `Port ${port} is exposed but is not a recognised web-serving port — please confirm it is intentional.`,
            severity: 20,
            cleanable: false, // may be a legitimate app-specific port; do not remove without confirmation
            location: `Dockerfile (EXPOSE ${port})`,
          });
        }
      }
    }

    return violations;
  }

  public sanitize(dockerfile: DockerfileDto, violations: ImageViolationDto[]): DockerfileDto {
    let content = dockerfile.content;

    for (const violation of violations) {
      if (violation.category !== ImageViolationCategory.UNNECESSARY_EXPOSED_PORT || !violation.cleanable) {
        continue;
      }
      const portMatch = violation.location.match(/EXPOSE (\d+)/);
      if (!portMatch) continue;
      const port = portMatch[1];

      content = content
        .split("\n")
        .filter((line) => !new RegExp(`^EXPOSE\\s+${port}(/\\w+)?\\s*$`, "i").test(line.trim()))
        .join("\n");
    }

    return { content };
  }
}
