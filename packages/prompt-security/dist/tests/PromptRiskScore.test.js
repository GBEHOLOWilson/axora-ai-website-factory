"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const PromptRiskScore_1 = require("../PromptRiskScore");
const PromptSecurityTypes_1 = require("../types/PromptSecurityTypes");
function threat(severity, cleanable = true) {
    return {
        category: PromptSecurityTypes_1.ThreatCategory.PROMPT_INJECTION,
        pattern: "TEST",
        matchedText: "test",
        severity,
        cleanable,
        description: "test threat",
    };
}
describe("PromptRiskScore", () => {
    const calculator = new PromptRiskScore_1.PromptRiskScore();
    it("returns SAFE / 0 when there are no threats", () => {
        const result = calculator.compute([]);
        expect(result.score).toBe(0);
        expect(result.level).toBe(PromptSecurityTypes_1.RiskLevel.SAFE);
    });
    it("uses the highest severity as the dominant factor", () => {
        const result = calculator.compute([threat(90)]);
        expect(result.score).toBe(90);
        expect(result.level).toBe(PromptSecurityTypes_1.RiskLevel.CRITICAL);
    });
    it("adds a smaller contribution for additional threats", () => {
        const single = calculator.compute([threat(60)]);
        const multiple = calculator.compute([threat(60), threat(40), threat(20)]);
        expect(multiple.score).toBeGreaterThan(single.score);
    });
    it("clamps the score at 100", () => {
        const result = calculator.compute([threat(95), threat(95), threat(95), threat(95)]);
        expect(result.score).toBeLessThanOrEqual(100);
    });
    it.each([
        [10, PromptSecurityTypes_1.RiskLevel.SAFE],
        [30, PromptSecurityTypes_1.RiskLevel.LOW],
        [50, PromptSecurityTypes_1.RiskLevel.MEDIUM],
        [70, PromptSecurityTypes_1.RiskLevel.HIGH],
        [90, PromptSecurityTypes_1.RiskLevel.CRITICAL],
    ])("maps score %i to level %s", (severity, expectedLevel) => {
        const result = calculator.compute([threat(severity)]);
        expect(result.level).toBe(expectedLevel);
    });
});
