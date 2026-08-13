import { BuildSecurityReportInput, IBuildSecurityReport } from './interfaces';
export declare class BuildSecurityReport implements IBuildSecurityReport {
    generate(data: BuildSecurityReportInput): string;
}
