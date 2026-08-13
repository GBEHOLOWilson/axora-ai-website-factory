"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PayloadLimitScanner = void 0;
/**
 * PayloadLimitScanner.ts
 *
 * Fastify defaults to a 1MB body limit already, but AI-generated
 * server bootstrap code frequently omits any explicit `bodyLimit` —
 * meaning the actual limit in production is whatever the framework's
 * current default happens to be, undocumented and unverified in this
 * project's own code. This scanner requires the limit to be explicit,
 * not implicit, so a future framework upgrade can't silently change
 * the effective limit without anyone noticing.
 *
 * Auto-fixable: inserting an explicit, conservative default is a
 * strictly additive change to the Fastify constructor options object.
 */
class PayloadLimitScanner {
    name = "PayloadLimitScanner";
    static DEFAULT_BODY_LIMIT_BYTES = 1_048_576; // 1 MB
    static INSTANTIATION_PATTERN = /fastify\s*\(\s*(\{[^}]*\})?\s*\)/;
    static BODY_LIMIT_PATTERN = /bodyLimit\s*:/;
    scan(context) {
        const entryFile = context.files.find((file) => PayloadLimitScanner.INSTANTIATION_PATTERN.test(file.content));
        if (!entryFile) {
            return [];
        }
        if (PayloadLimitScanner.BODY_LIMIT_PATTERN.test(entryFile.content)) {
            return [];
        }
        return [
            {
                category: "MISSING_PAYLOAD_LIMIT",
                severity: "MEDIUM",
                detail: "The Fastify server does not set an explicit bodyLimit. The application relies on the " +
                    "framework's implicit default instead of a value this project controls and can verify.",
                location: entryFile.path,
                autoFixed: true,
            },
        ];
    }
    clean(files) {
        return files.map((file) => {
            if (!PayloadLimitScanner.INSTANTIATION_PATTERN.test(file.content) || PayloadLimitScanner.BODY_LIMIT_PATTERN.test(file.content)) {
                return file;
            }
            return { path: file.path, content: this.injectBodyLimit(file.content) };
        });
    }
    injectBodyLimit(content) {
        const match = PayloadLimitScanner.INSTANTIATION_PATTERN.exec(content);
        if (!match) {
            return content;
        }
        const existingOptions = match[1];
        const bodyLimitAssignment = `bodyLimit: ${PayloadLimitScanner.DEFAULT_BODY_LIMIT_BYTES}`;
        let replacement;
        if (!existingOptions) {
            // fastify() with no arguments at all.
            replacement = `fastify({ ${bodyLimitAssignment} })`;
        }
        else {
            // fastify({ ...existing }) — insert as the first property.
            const withoutBraces = existingOptions.slice(1, -1).trim();
            const merged = withoutBraces.length > 0 ? `${bodyLimitAssignment}, ${withoutBraces}` : bodyLimitAssignment;
            replacement = `fastify({ ${merged} })`;
        }
        return content.replace(match[0], replacement);
    }
}
exports.PayloadLimitScanner = PayloadLimitScanner;
