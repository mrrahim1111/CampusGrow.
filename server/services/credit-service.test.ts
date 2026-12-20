import { describe, expect, it } from "vitest";
import { estimateCreditCost } from "./credit-service";

describe("CampusGrow Credit Estimation", () => {
  it("computes baseline costs per feature type", () => {
    expect(estimateCreditCost({ feature: "text" })).toBe(4);
    expect(estimateCreditCost({ feature: "attachment" })).toBe(6);
    expect(estimateCreditCost({ feature: "voice" })).toBe(8);
  });

  it("scales proportionally with token consumption up to capped ceiling", () => {
    expect(
      estimateCreditCost({
        feature: "text",
        inputTokens: 1500,
        outputTokens: 1000,
      }),
    ).toBe(9);

    expect(
      estimateCreditCost({
        feature: "voice",
        inputTokens: 50000,
        outputTokens: 50000,
      }),
    ).toBe(33);
  });
});
