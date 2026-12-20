import { describe, expect, it } from "vitest";
import { deriveStageStatuses } from "./career-track-service";

describe("deriveStageStatuses", () => {
  it("marks stage 1 in_progress, stage 2 upcoming, and remaining stages locked for new learners", () => {
    const statuses = deriveStageStatuses([
      { totalUnits: 4, completedUnits: 0 },
      { totalUnits: 5, completedUnits: 0 },
      { totalUnits: 4, completedUnits: 0 },
      { totalUnits: 3, completedUnits: 0 },
      { totalUnits: 2, completedUnits: 0 },
    ]);

    expect(statuses).toEqual([
      "in_progress",
      "upcoming",
      "locked",
      "locked",
      "locked",
    ]);
  });

  it("advances in_progress and upcoming when earlier stages are completed", () => {
    const statuses = deriveStageStatuses([
      { totalUnits: 4, completedUnits: 4 },
      { totalUnits: 5, completedUnits: 2 },
      { totalUnits: 4, completedUnits: 0 },
      { totalUnits: 3, completedUnits: 0 },
    ]);

    expect(statuses).toEqual(["completed", "in_progress", "upcoming", "locked"]);
  });

  it("keeps later stages with partial progress unlocked as in_progress", () => {
    const statuses = deriveStageStatuses([
      { totalUnits: 4, completedUnits: 4 },
      { totalUnits: 5, completedUnits: 0 },
      { totalUnits: 4, completedUnits: 1 },
      { totalUnits: 3, completedUnits: 0 },
    ]);

    expect(statuses).toEqual([
      "completed",
      "in_progress",
      "in_progress",
      "locked",
    ]);
  });

  it("marks all stages completed when every unit is done", () => {
    const statuses = deriveStageStatuses([
      { totalUnits: 2, completedUnits: 2 },
      { totalUnits: 3, completedUnits: 3 },
    ]);

    expect(statuses).toEqual(["completed", "completed"]);
  });
});
