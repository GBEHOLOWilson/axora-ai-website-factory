import { BuildSecurityLogEntry, IBuildSecurityLogger } from './interfaces';

export class BuildSecurityLogger implements IBuildSecurityLogger {
  private readonly history: BuildSecurityLogEntry[] = [];

  public log(entry: BuildSecurityLogEntry): void {
    this.history.push(entry);
  }

  public getHistory(): ReadonlyArray<BuildSecurityLogEntry> {
    return this.history;
  }
}
