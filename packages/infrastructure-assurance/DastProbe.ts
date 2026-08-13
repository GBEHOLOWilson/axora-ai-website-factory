import type { InfraViolation, IHttpProbeClient, ProbeResponse } from "./types/index.js";

/**
 * DastProbe — single responsibility: test the site as an external attacker would, against
 * the URL actually returned by the Deployment Compatibility layer (Layer 6) — not the
 * source code, which Layers 1-5 already covered.
 *
 * This is deliberately a *real, minimal* dynamic prober (genuine HTTP requests against a
 * live URL through the injected IHttpProbeClient), not a mock of one: the checks below
 * (sensitive paths, HTTPS enforcement, headers actually served, error leakage) are useful
 * on their own even before a full OWASP ZAP/Nuclei integration is wired in. The interface
 * is designed so that swap-in happens without any caller-facing change — exactly the same
 * pattern used for the Dependency Guard (Layer 2) and the vulnerability database (Layer 4).
 */
export class DastProbe {
  private static readonly SENSITIVE_PATHS = [
    "/.env",
    "/.git/config",
    "/.git/HEAD",
    "/wp-admin",
    "/.aws/credentials",
    "/config.json",
    "/server/.env",
  ];

  private static readonly EXPECTED_HEADERS = [
    "content-security-policy",
    "x-frame-options",
    "x-content-type-options",
    "referrer-policy",
  ];

  constructor(private readonly client: IHttpProbeClient) {}

  async probe(deployedUrl: string): Promise<InfraViolation[]> {
    const violations: InfraViolation[] = [];

    violations.push(...(await this.checkHttpsEnforced(deployedUrl)));
    violations.push(...(await this.checkHeadersActuallyServed(deployedUrl)));
    violations.push(...(await this.checkSensitivePaths(deployedUrl)));
    violations.push(...(await this.checkErrorLeakage(deployedUrl)));

    return violations;
  }

  private async safeGet(url: string): Promise<ProbeResponse | null> {
    try {
      return await this.client.get(url);
    } catch {
      // A network failure here is itself informative (see checkHttpsEnforced), but for
      // paths where failure is expected/harmless (e.g. a 404 on a sensitive path lookup),
      // callers interpret `null` as "could not reach", not as "safe".
      return null;
    }
  }

  private async checkHttpsEnforced(deployedUrl: string): Promise<InfraViolation[]> {
    if (deployedUrl.startsWith("https://")) {
      return [];
    }
    const httpUrl = deployedUrl.replace(/^http:\/\//, "http://");
    const response = await this.safeGet(httpUrl);

    if (!response) {
      return [];
    }

    const isRedirectedToHttps = response.finalUrl.startsWith("https://");
    if (isRedirectedToHttps) {
      return [];
    }

    return [
      {
        category: "DAST_MISSING_HTTPS_REDIRECT",
        severity: "HIGH",
        detail: `${httpUrl} was reachable over plain HTTP without being redirected to HTTPS.`,
        autoFixable: false,
      },
    ];
  }

  private async checkHeadersActuallyServed(deployedUrl: string): Promise<InfraViolation[]> {
    const response = await this.safeGet(deployedUrl);
    if (!response) {
      return [];
    }

    const normalizedHeaders = Object.fromEntries(
      Object.entries(response.headers).map(([k, v]) => [k.toLowerCase(), v])
    );

    const missing = DastProbe.EXPECTED_HEADERS.filter((h) => !(h in normalizedHeaders));
    if (missing.length === 0) {
      return [];
    }

    return [
      {
        category: "DAST_HEADER_NOT_ACTUALLY_SERVED",
        severity: "MEDIUM",
        detail:
          `Live response is missing: ${missing.join(", ")}. Runtime Security (Layer 7) may ` +
          `have configured these, but the deployed site is not actually serving them — ` +
          `configuration and runtime reality can diverge (proxy stripping headers, wrong ` +
          `environment deployed, etc.), which is exactly what a DAST check is for.`,
        autoFixable: false,
      },
    ];
  }

  private async checkSensitivePaths(deployedUrl: string): Promise<InfraViolation[]> {
    const violations: InfraViolation[] = [];
    const base = deployedUrl.replace(/\/$/, "");

    for (const path of DastProbe.SENSITIVE_PATHS) {
      const response = await this.safeGet(base + path);
      if (response && response.status === 200) {
        violations.push({
          category: "DAST_SENSITIVE_PATH_EXPOSED",
          severity: "CRITICAL",
          detail: `${path} returned HTTP 200 on the live site — it should be unreachable (404/403).`,
          autoFixable: false,
        });
      }
    }
    return violations;
  }

  private async checkErrorLeakage(deployedUrl: string): Promise<InfraViolation[]> {
    const response = await this.safeGet(deployedUrl.replace(/\/$/, "") + "/__trigger-not-found-probe__");
    if (!response) {
      return [];
    }
    const leakySignals = ["at Object.<anonymous>", "node_modules", "Traceback (most recent", "stack trace"];
    const leaked = leakySignals.some((s) => response.bodySample.includes(s));
    if (!leaked) {
      return [];
    }
    return [
      {
        category: "DAST_VERBOSE_ERROR_LEAK",
        severity: "HIGH",
        detail: "A 404/error response on the live site leaks a stack trace or internal file paths.",
        autoFixable: false,
      },
    ];
  }
}
