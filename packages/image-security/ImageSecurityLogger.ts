/**
 * ImageSecurityLogger.ts
 *
 * Single responsibility: persist an audit trail of every evaluation.
 * Same design as the loggers in Layers 1-4: structured JSON to stdout
 * by default, swappable via IImageSecurityLogger in production.
 */

import { IImageSecurityLogger } from "./interfaces";
import { ImageSecurityLogEntryDto } from "./types/ImageSecurityTypes";

export class ImageSecurityLogger implements IImageSecurityLogger {
  public log(entry: ImageSecurityLogEntryDto): void {
    // eslint-disable-next-line no-console
    console.log(JSON.stringify({ module: "ImageSecurity", ...entry }));
  }
}
