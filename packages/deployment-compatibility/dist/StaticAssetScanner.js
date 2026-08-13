"use strict";
/**
 * StaticAssetScanner.ts
 *
 * A component can `import logo from "./logo.svg"` or render
 * `<img src="/images/hero.png">` referencing a file the Project Builder
 * never actually produced. Locally this sometimes still "works" in a
 * dev server with fallback behavior; in a production Wayhost deployment
 * it becomes a broken image or a failed build. Not auto-fixable: we
 * cannot invent the missing asset's actual content.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.StaticAssetScanner = void 0;
const ASSET_EXTENSIONS = "png|jpe?g|gif|svg|css|woff2?|ttf|ico";
const RELATIVE_ASSET_RE = new RegExp(`(?:import\\s+[^'"]*from\\s+|(?:src|href)\\s*=\\s*)["'](\\.[^"']+\\.(?:${ASSET_EXTENSIONS}))["']`, "gi");
const ABSOLUTE_ASSET_RE = new RegExp(`(?:src|href)\\s*=\\s*["'](\\/[^"']+\\.(?:${ASSET_EXTENSIONS}))["']`, "gi");
function resolveRelative(fromPath, relativeImport) {
    const fromDir = fromPath.split("/").slice(0, -1);
    for (const part of relativeImport.split("/")) {
        if (part === "." || part === "")
            continue;
        if (part === "..")
            fromDir.pop();
        else
            fromDir.push(part);
    }
    return fromDir.join("/");
}
function scanFile(file, knownPaths) {
    const violations = [];
    RELATIVE_ASSET_RE.lastIndex = 0;
    let match;
    while ((match = RELATIVE_ASSET_RE.exec(file.content)) !== null) {
        const ref = match[1];
        if (!ref)
            continue;
        const resolved = resolveRelative(file.path, ref);
        if (!knownPaths.has(resolved)) {
            violations.push({
                category: "BROKEN_ASSET_REFERENCE",
                severity: "MEDIUM",
                detail: `"${file.path}" references "${ref}", which does not resolve to any generated file.`,
                location: file.path,
                fixable: false,
            });
        }
    }
    RELATIVE_ASSET_RE.lastIndex = 0;
    ABSOLUTE_ASSET_RE.lastIndex = 0;
    while ((match = ABSOLUTE_ASSET_RE.exec(file.content)) !== null) {
        const ref = match[1];
        if (!ref)
            continue;
        const asPublicPath = `public${ref}`; // conventional public-root asset resolution
        if (!knownPaths.has(ref.slice(1)) && !knownPaths.has(asPublicPath)) {
            violations.push({
                category: "BROKEN_ASSET_REFERENCE",
                severity: "MEDIUM",
                detail: `"${file.path}" references absolute path "${ref}", which does not resolve to any generated file (checked as "${asPublicPath}").`,
                location: file.path,
                fixable: false,
            });
        }
    }
    ABSOLUTE_ASSET_RE.lastIndex = 0;
    return violations;
}
class StaticAssetScanner {
    scan(project) {
        const knownPaths = new Set(project.files.map((f) => f.path));
        const violations = [];
        for (const file of project.files) {
            violations.push(...scanFile(file, knownPaths));
        }
        return { violations, project };
    }
}
exports.StaticAssetScanner = StaticAssetScanner;
