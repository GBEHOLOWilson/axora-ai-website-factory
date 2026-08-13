"use strict";
/**
 * NodeVersionScanner.ts
 *
 * Reads `package.json#engines.node` and checks its major version against
 * the list Wayhost's runtime currently supports. Not auto-fixable:
 * silently rewriting the declared engine could mask a real
 * incompatibility (a dependency that genuinely requires a newer Node
 * feature) rather than fix it.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.NodeVersionScanner = void 0;
function extractMajorVersion(engineNode) {
    const match = engineNode.match(/(\d+)/);
    return match?.[1] ? Number.parseInt(match[1], 10) : null;
}
class NodeVersionScanner {
    scan(project, supportedNodeVersions) {
        const violations = [];
        const engineNode = project.packageJson.engines?.node;
        if (!engineNode) {
            violations.push({
                category: "NODE_VERSION_UNSUPPORTED",
                severity: "MEDIUM",
                detail: 'package.json is missing "engines.node" — the deployed runtime version cannot be guaranteed.',
                location: "package.json#engines.node",
                fixable: false,
            });
        }
        else {
            const major = extractMajorVersion(engineNode);
            if (major === null || !supportedNodeVersions.includes(major)) {
                violations.push({
                    category: "NODE_VERSION_UNSUPPORTED",
                    severity: "CRITICAL",
                    detail: `Declared Node engine "${engineNode}" is not among Wayhost's supported versions (${supportedNodeVersions.join(", ")}).`,
                    location: "package.json#engines.node",
                    fixable: false,
                });
            }
        }
        return { violations, project };
    }
}
exports.NodeVersionScanner = NodeVersionScanner;
