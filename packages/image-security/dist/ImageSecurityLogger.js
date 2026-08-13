"use strict";
/**
 * ImageSecurityLogger.ts
 *
 * Single responsibility: persist an audit trail of every evaluation.
 * Same design as the loggers in Layers 1-4: structured JSON to stdout
 * by default, swappable via IImageSecurityLogger in production.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ImageSecurityLogger = void 0;
class ImageSecurityLogger {
    log(entry) {
        // eslint-disable-next-line no-console
        console.log(JSON.stringify({ module: "ImageSecurity", ...entry }));
    }
}
exports.ImageSecurityLogger = ImageSecurityLogger;
