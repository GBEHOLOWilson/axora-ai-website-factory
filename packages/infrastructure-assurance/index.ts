import { DastProbe } from "./DastProbe.js";
import { CiCdPipelineVerifier } from "./CiCdPipelineVerifier.js";
import { FirewallPolicyScanner } from "./FirewallPolicyScanner.js";
import { SshKeyHygieneScanner } from "./SshKeyHygieneScanner.js";
import { DomainSecurityScanner } from "./DomainSecurityScanner.js";
import { BackupReadinessScanner } from "./BackupReadinessScanner.js";
import { DefaultInfrastructureAssurancePolicy } from "./InfrastructureAssurancePolicy.js";
import { ConsoleInfrastructureAssuranceLogger } from "./InfrastructureAssuranceLogger.js";
import { InfrastructureAssuranceReport } from "./InfrastructureAssuranceReport.js";
import { InfrastructureAssuranceService } from "./InfrastructureAssuranceService.js";
import type { IHttpProbeClient, ProbeResponse } from "./types/index.js";

export * from "./types/index.js";
export * from "./interfaces/index.js";
export { DastProbe } from "./DastProbe.js";
export { CiCdPipelineVerifier } from "./CiCdPipelineVerifier.js";
export { FirewallPolicyScanner } from "./FirewallPolicyScanner.js";
export { SshKeyHygieneScanner } from "./SshKeyHygieneScanner.js";
export { DomainSecurityScanner } from "./DomainSecurityScanner.js";
export { BackupReadinessScanner } from "./BackupReadinessScanner.js";
export { DefaultInfrastructureAssurancePolicy } from "./InfrastructureAssurancePolicy.js";
export { ConsoleInfrastructureAssuranceLogger } from "./InfrastructureAssuranceLogger.js";
export { InfrastructureAssuranceReport } from "./InfrastructureAssuranceReport.js";
export { InfrastructureAssuranceService } from "./InfrastructureAssuranceService.js";

/**
 * Default fetch-backed probe client. This is real production code (uses the global
 * `fetch`, available in Node 18+), not a stub — it simply happens to be unused by the
 * test suite, which injects a mock IHttpProbeClient instead so tests never make a real
 * network call (the sandbox this module was built in has no network access either).
 */
export class FetchHttpProbeClient implements IHttpProbeClient {
  async get(url: string): Promise<ProbeResponse> {
    const response = await fetch(url, { redirect: "follow" });
    const bodySample = (await response.text()).slice(0, 2000);
    const headers: Record<string, string> = {};
    response.headers.forEach((value, key) => {
      headers[key] = value;
    });
    return { status: response.status, headers, bodySample, finalUrl: response.url };
  }
}

export function createInfrastructureAssuranceService(
  httpProbeClient: IHttpProbeClient = new FetchHttpProbeClient()
): InfrastructureAssuranceService {
  return new InfrastructureAssuranceService(
    new DastProbe(httpProbeClient),
    new CiCdPipelineVerifier(),
    new FirewallPolicyScanner(),
    new SshKeyHygieneScanner(),
    new DomainSecurityScanner(),
    new BackupReadinessScanner(),
    new DefaultInfrastructureAssurancePolicy(),
    new ConsoleInfrastructureAssuranceLogger(),
    new InfrastructureAssuranceReport()
  );
}
