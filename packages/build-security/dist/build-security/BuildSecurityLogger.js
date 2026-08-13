"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BuildSecurityLogger = void 0;
class BuildSecurityLogger {
    constructor() {
        this.history = [];
    }
    log(entry) {
        this.history.push(entry);
    }
    getHistory() {
        return this.history;
    }
}
exports.BuildSecurityLogger = BuildSecurityLogger;
