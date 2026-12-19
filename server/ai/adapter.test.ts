import { describe, expect, it } from "vitest";
import { AppError } from "@/lib/errors";
import { parseGeneratedProjectJson } from "./adapter";

describe("parseGeneratedProjectJson", () => {
  it("parses valid structured project output even inside json code fences", () => {
    const raw = [
      "```json",
      JSON.stringify({
        summary: "Minimal Node starter",
        files: [{ path: "index.js", content: "console.log('hi');" }],
      }),
      "```",
    ].join("\n");

    const parsed = parseGeneratedProjectJson(raw);
    expect(parsed.summary).toBe("Minimal Node starter");
    expect(parsed.files).toHaveLength(1);
    expect(parsed.files[0]?.path).toBe("index.js");
  });

  it("rejects malformed JSON and empty file arrays", () => {
    expect(() => parseGeneratedProjectJson("{bad")).toThrow(AppError);
    expect(() =>
      parseGeneratedProjectJson(
        JSON.stringify({ summary: "Empty project", files: [] }),
      ),
    ).toThrow(AppError);
  });
});
