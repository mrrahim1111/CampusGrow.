import { afterEach, describe, expect, it, vi } from "vitest";
import { AppError } from "@/lib/errors";
import {
  generateMentorReply,
  parseGeneratedProjectJson,
  selectGeminiCandidateModels,
} from "./adapter";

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

describe("Gemini model discovery and fallback", () => {
  const originalKey = process.env.GEMINI_API_KEY;

  afterEach(() => {
    vi.unstubAllGlobals();
    if (originalKey === undefined) {
      delete process.env.GEMINI_API_KEY;
    } else {
      process.env.GEMINI_API_KEY = originalKey;
    }
  });

  it("filters out embeddings/media models and prioritizes flash generateContent models", () => {
    const selected = selectGeminiCandidateModels(
      [
        {
          name: "models/text-embedding-004",
          supportedGenerationMethods: ["embedContent"],
        },
        {
          name: "models/imagen-3.0-generate-002",
          supportedGenerationMethods: ["generateContent"],
        },
        {
          name: "models/gemini-2.0-flash-exp",
          supportedGenerationMethods: ["generateContent"],
        },
        {
          name: "models/gemini-3.5-flash",
          supportedGenerationMethods: ["generateContent"],
        },
        {
          name: "models/gemini-2.5-flash",
          supportedGenerationMethods: ["generateContent"],
        },
      ],
      "gemini-2.5-flash",
    );

    expect(selected[0]).toBe("gemini-3.5-flash");
    expect(selected).not.toContain("gemini-2.5-flash");
    expect(selected).not.toContain("imagen-3.0-generate-002");
    expect(selected).not.toContain("text-embedding-004");
  });

  it("recovers from 404 on primary model by discovering live generateContent models", async () => {
    process.env.GEMINI_API_KEY = "test-gemini-fallback-key";

    const fetchMock = vi.fn(async (input: string | URL) => {
      const url = String(input);
      if (url.includes("/models/gemini-3.5-flash-lite:generateContent")) {
        return new Response(JSON.stringify({ error: { status: "NOT_FOUND" } }), {
          status: 404,
        });
      }
      if (url.includes("/v1beta/models?")) {
        return new Response(
          JSON.stringify({
            models: [
              {
                name: "models/gemini-3-flash-preview",
                supportedGenerationMethods: ["generateContent"],
              },
            ],
          }),
          { status: 200 },
        );
      }
      if (url.includes("/models/gemini-3-flash-preview:generateContent")) {
        return new Response(
          JSON.stringify({
            candidates: [
              { content: { parts: [{ text: "Discovered model reply" }] } },
            ],
            usageMetadata: { totalTokenCount: 42 },
          }),
          { status: 200 },
        );
      }
      return new Response("unexpected", { status: 500 });
    });

    vi.stubGlobal("fetch", fetchMock);

    const res = await generateMentorReply({
      systemInstruction: "Be concise.",
      messages: [{ role: "user", content: "Hello" }],
    });

    expect(res.text).toBe("Discovered model reply");
    expect(res.modelId).toBe("gemini-3-flash-preview");
    expect(res.tokenCount).toBe(42);
  });
});
