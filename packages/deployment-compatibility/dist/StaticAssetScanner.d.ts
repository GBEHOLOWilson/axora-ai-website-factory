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
import type { IStaticAssetScanner } from "./interfaces";
import type { DeploymentProject, StepResult } from "./types";
export declare class StaticAssetScanner implements IStaticAssetScanner {
    scan(project: DeploymentProject): StepResult;
}
