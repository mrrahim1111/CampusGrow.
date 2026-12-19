import { describe, expect, it } from "vitest";
import { computeLineDiff, summarizeSnapshotDiff } from "./version-service";

describe("Project version snapshots & line diffs", () => {
  it("computes line additions and removals accurately", () => {
    const diff = computeLineDiff("const a = 1;\nconst b = 2;", "const a = 1;\nconst b = 3;\nconst c = 4;");
    expect(diff.some((d) => d.type === "added" && d.content === "const b = 3;")).toBe(true);
    expect(diff.some((d) => d.type === "added" && d.content === "const c = 4;")).toBe(true);
    expect(diff.some((d) => d.type === "removed" && d.content === "const b = 2;")).toBe(true);
  });

  it("summarizes added, modified, and deleted files between snapshots", () => {
    const summary = summarizeSnapshotDiff(
      [
        { path: "a.js", sha256: "111", sizeBytes: 10, content: "old" },
        { path: "old.js", sha256: "222", sizeBytes: 5, content: "rm" },
      ],
      [
        { path: "a.js", sha256: "112", sizeBytes: 12, content: "new" },
        { path: "b.js", sha256: "333", sizeBytes: 8, content: "add" },
      ],
    );

    expect(summary).toHaveLength(3);
    expect(summary.find((e) => e.path === "a.js")?.change).toBe("modified");
    expect(summary.find((e) => e.path === "b.js")?.change).toBe("added");
    expect(summary.find((e) => e.path === "old.js")?.change).toBe("deleted");
  });
});
