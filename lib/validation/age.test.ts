import { describe, expect, it } from "vitest";
import { calculateAgeFromDob, isEligibleStudentAge } from "./age";

describe("age derivation and 16+ eligibility", () => {
  const ref = new Date("2026-12-09T00:00:00Z");

  it("derives exact age before and on birthday", () => {
    expect(calculateAgeFromDob("2010-12-10", ref)).toBe(15);
    expect(calculateAgeFromDob("2010-12-09", ref)).toBe(16);
    expect(calculateAgeFromDob("2005-03-15", ref)).toBe(21);
  });

  it("enforces minimum age of 16", () => {
    expect(isEligibleStudentAge("2010-12-10", ref)).toBe(false);
    expect(isEligibleStudentAge("2010-12-09", ref)).toBe(true);
  });
});
