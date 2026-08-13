import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { DastProbe } from "../DastProbe.js";
import type { IHttpProbeClient, ProbeResponse } from "../types/index.js";

function response(overrides: Partial<ProbeResponse> = {}): ProbeResponse {
  return {
    status: 404,
    headers: {},
    bodySample: "",
    finalUrl: "https://demo.wayhost.cloud/",
    ...overrides,
  };
}

class MockClient implements IHttpProbeClient {
  constructor(private readonly handler: (url: string) => ProbeResponse | Promise<never>) {}
  async get(url: string): Promise<ProbeResponse> {
    return this.handler(url);
  }
}

describe("DastProbe", () => {
  test("flags a sensitive path that returns 200 on the live site", async () => {
    const client = new MockClient((url) =>
      url.endsWith("/.env") ? response({ status: 200 }) : response({ status: 404 })
    );
    const probe = new DastProbe(client);
    const violations = await probe.probe("https://demo.wayhost.cloud");
    assert.ok(violations.some((v) => v.category === "DAST_SENSITIVE_PATH_EXPOSED" && v.detail.includes("/.env")));
  });

  test("no sensitive path violation when all probes 404", async () => {
    const client = new MockClient(() => response({ status: 404 }));
    const probe = new DastProbe(client);
    const violations = await probe.probe("https://demo.wayhost.cloud");
    assert.equal(violations.filter((v) => v.category === "DAST_SENSITIVE_PATH_EXPOSED").length, 0);
  });

  test("flags missing security headers actually served", async () => {
    const client = new MockClient((url) => {
      if (url === "https://demo.wayhost.cloud") {
        return response({ status: 200, headers: { "content-type": "text/html" } });
      }
      return response({ status: 404 });
    });
    const probe = new DastProbe(client);
    const violations = await probe.probe("https://demo.wayhost.cloud");
    assert.ok(violations.some((v) => v.category === "DAST_HEADER_NOT_ACTUALLY_SERVED"));
  });

  test("no header violation when all expected headers are present", async () => {
    const client = new MockClient((url) => {
      if (url === "https://demo.wayhost.cloud") {
        return response({
          status: 200,
          headers: {
            "content-security-policy": "default-src 'self'",
            "x-frame-options": "DENY",
            "x-content-type-options": "nosniff",
            "referrer-policy": "no-referrer",
          },
        });
      }
      return response({ status: 404 });
    });
    const probe = new DastProbe(client);
    const violations = await probe.probe("https://demo.wayhost.cloud");
    assert.equal(violations.filter((v) => v.category === "DAST_HEADER_NOT_ACTUALLY_SERVED").length, 0);
  });

  test("flags plain HTTP that is not redirected to HTTPS", async () => {
    const client = new MockClient((url) => response({ status: 200, finalUrl: url }));
    const probe = new DastProbe(client);
    const violations = await probe.probe("http://demo.wayhost.cloud");
    assert.ok(violations.some((v) => v.category === "DAST_MISSING_HTTPS_REDIRECT"));
  });

  test("does not flag HTTPS enforcement when the deployed URL is already https", async () => {
    const client = new MockClient(() => response({ status: 404 }));
    const probe = new DastProbe(client);
    const violations = await probe.probe("https://demo.wayhost.cloud");
    assert.equal(violations.filter((v) => v.category === "DAST_MISSING_HTTPS_REDIRECT").length, 0);
  });

  test("flags a leaked stack trace on an error page", async () => {
    const client = new MockClient((url) =>
      url.includes("__trigger-not-found-probe__")
        ? response({ status: 500, bodySample: "Error: boom\n    at Object.<anonymous> (node_modules/foo/index.js:1:1)" })
        : response({ status: 404 })
    );
    const probe = new DastProbe(client);
    const violations = await probe.probe("https://demo.wayhost.cloud");
    assert.ok(violations.some((v) => v.category === "DAST_VERBOSE_ERROR_LEAK"));
  });

  test("an unreachable host produces no false-positive violations", async () => {
    const client: IHttpProbeClient = {
      get: async () => {
        throw new Error("network unreachable");
      },
    };
    const probe = new DastProbe(client);
    const violations = await probe.probe("https://unreachable.example");
    assert.deepEqual(violations, []);
  });
});
