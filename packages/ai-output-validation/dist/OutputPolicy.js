"use strict";
/**
 * OutputPolicy.ts
 *
 * Resolves strictness thresholds from a project's declared security
 * policy level. A "school landing page" (LOW) and a "banking micro-site"
 * (HIGH) must not be judged by the same yardstick — this is the single
 * place that encodes that difference, so no validator hardcodes its own
 * thresholds.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.OutputPolicy = void 0;
const BASE_ALLOWLIST = [
    "react",
    "react-dom",
    "next",
    "typescript",
    "tailwindcss",
    "postcss",
    "autoprefixer",
    "clsx",
    "axios",
    "dayjs",
    "lodash",
    "framer-motion",
    "lucide-react",
    "zod",
    "react-icons",
];
const POLICIES = {
    LOW: {
        level: "LOW",
        blockThreshold: 85,
        maxOutputSizeBytes: 5 * 1024 * 1024, // 5 MB
        requireIframeSandbox: false,
        dependencyAllowlist: BASE_ALLOWLIST,
    },
    MEDIUM: {
        level: "MEDIUM",
        blockThreshold: 70,
        maxOutputSizeBytes: 2 * 1024 * 1024, // 2 MB
        requireIframeSandbox: true,
        dependencyAllowlist: BASE_ALLOWLIST,
    },
    HIGH: {
        level: "HIGH",
        blockThreshold: 50,
        maxOutputSizeBytes: 1 * 1024 * 1024, // 1 MB
        requireIframeSandbox: true,
        dependencyAllowlist: BASE_ALLOWLIST,
    },
};
class OutputPolicy {
    getPolicy(level) {
        return POLICIES[level];
    }
}
exports.OutputPolicy = OutputPolicy;
