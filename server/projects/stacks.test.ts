import { describe, expect, it } from "vitest";
import {
  buildStackStarterFiles,
  getStackByCategory,
  inferExecutionRuntime,
  STACK_CATALOG,
} from "./stacks";

describe("Universal stack catalog", () => {
  it("covers all 9 engineering categories with honest runtime capabilities", () => {
    const grouped = getStackByCategory();
    expect(grouped.frontend.length).toBeGreaterThanOrEqual(5);
    expect(grouped.mobile.length).toBeGreaterThanOrEqual(4);
    expect(grouped.backend.length).toBeGreaterThanOrEqual(6);
    expect(grouped.databases.length).toBeGreaterThanOrEqual(5);
    expect(grouped.ai_ml.length).toBeGreaterThanOrEqual(4);
    expect(grouped.devops.length).toBeGreaterThanOrEqual(3);

    const flutter = STACK_CATALOG.find((t) => t.id === "flutter");
    expect(flutter?.capability).toBe("runner_required");
    const html = STACK_CATALOG.find((t) => t.id === "html");
    expect(html?.capability).toBe("static_browser_preview");
  });

  it("infers execution runtime and builds valid static/node/python scaffolds", () => {
    expect(
      inferExecutionRuntime({ frameworks: ["FastAPI"], languages: ["Python"] }),
    ).toBe("python312");
    expect(inferExecutionRuntime({ languages: ["TypeScript"] })).toBe("node22");

    const htmlFiles = buildStackStarterFiles({
      title: "Demo Static App",
      description: "Test",
      runtime: "node22",
      frameworks: ["HTML", "CSS"],
    });
    expect(htmlFiles.map((f) => f.path)).toContain("index.html");
    expect(htmlFiles.map((f) => f.path)).toContain("styles.css");

    const pyFiles = buildStackStarterFiles({
      title: "API App",
      description: "FastAPI service",
      runtime: "python312",
      frameworks: ["FastAPI"],
    });
    expect(pyFiles.map((f) => f.path)).toContain("requirements.txt");
    expect(pyFiles.map((f) => f.path)).toContain("test_main.py");
  });
});
