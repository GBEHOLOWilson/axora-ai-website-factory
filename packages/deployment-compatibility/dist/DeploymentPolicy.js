"use strict";
/**
 * DeploymentPolicy.ts
 *
 * Encodes what each Wayhost offer expects, rather than scattering that
 * knowledge across scanners. A "static" offer serves prebuilt files and
 * runs no long-lived process (no port to check); "ssr" and "container"
 * offers front a real Node process on a fixed port.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.DeploymentPolicy = void 0;
const POLICY = {
    expectedPortByOffer: {
        static: null,
        ssr: 3000,
        container: 3000,
    },
};
class DeploymentPolicy {
    getPolicy() {
        return POLICY;
    }
}
exports.DeploymentPolicy = DeploymentPolicy;
