import { afterEach, describe, expect, it, vi } from "vitest";
import { decryptProviderSecret, encryptProviderSecret, maskSecret } from "./crypto";
import {
  listConfiguredProviderCandidates,
  routeAiEmbedding,
  routeAiRequest,
  routeAiStream,
} from "./router";

describe("AI provider credential encryption", () => {
  it("encrypts and decrypts API keys symmetrically with masking", () => {
    const raw = "sk-test-secret-1234567890";
    const encrypted = encryptProviderSecret(raw);
    expect(encrypted).not.toContain(raw);
    expect(encrypted.split(".")).toHaveLength(3);
    expect(decryptProviderSecret(encrypted)).toBe(raw);
    expect(maskSecret(raw)).toBe("sk-t••••7890");
  });
});

describe("Free-first AI Model Router", () => {
  const savedKeys = {
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    GROQ_API_KEY: process.env.GROQ_API_KEY,
    OPENROUTER_API_KEY: process.env.OPENROUTER_API_KEY,
  };

  afterEach(() => {
    vi.unstubAllGlobals();
    for (const [k, v] of Object.entries(savedKeys)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  });

  it("discovers configured providers and falls back cleanly on quota/provider errors", async () => {
    process.env.GEMINI_API_KEY = "gem-router-test-key";
    process.env.GROQ_API_KEY = "groq-router-test-key";
    delete process.env.OPENROUTER_API_KEY;

    const candidates = await listConfiguredProviderCandidates("coding", true);
    expect(candidates.map((c) => c.slug)).toContain("gemini");
    expect(candidates.map((c) => c.slug)).toContain("groq");

    const fetchMock = vi.fn(async (input: string | URL) => {
      const url = String(input);
      if (url.includes("generativelanguage.googleapis.com")) {
        return new Response("Rate limit", { status: 429 });
      }
      if (url.includes("api.groq.com")) {
        return new Response(
          JSON.stringify({
            choices: [{ message: { content: "Groq fallback succeeded" } }],
            usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 },
          }),
          { status: 200 },
        );
      }
      return new Response("Not found", { status: 404 });
    });

    vi.stubGlobal("fetch", fetchMock);

    const res = await routeAiRequest(
      {
        systemInstruction: "Be helpful",
        messages: [{ role: "user", content: "Write hello world" }],
      },
      { taskType: "coding", freeFirst: true },
    );

    expect(res.providerSlug).toBe("groq");
    expect(res.text).toBe("Groq fallback succeeded");
    expect(res.tokenCount).toBe(15);
  });

  it("streams chunks via routeAiStream and generates embeddings via routeAiEmbedding", async () => {
    process.env.GEMINI_API_KEY = "gem-stream-test-key";
    delete process.env.GROQ_API_KEY;
    delete process.env.OPENROUTER_API_KEY;

    const sseBody = new ReadableStream({
      start(controller) {
        controller.enqueue(
          new TextEncoder().encode(
            'data: {"candidates":[{"content":{"parts":[{"text":"Hello "}]}}]}\n\ndata: {"candidates":[{"content":{"parts":[{"text":"World"}]}}]}\n\n',
          ),
        );
        controller.close();
      },
    });

    const fetchMock = vi.fn(async (input: string | URL) => {
      const url = String(input);
      if (url.includes(":streamGenerateContent")) {
        return new Response(sseBody, { status: 200 });
      }
      if (url.includes(":embedContent")) {
        return new Response(
          JSON.stringify({ embedding: { values: [0.1, 0.2, 0.3] } }),
          { status: 200 },
        );
      }
      return new Response("Not found", { status: 404 });
    });

    vi.stubGlobal("fetch", fetchMock);

    const chunks: string[] = [];
    for await (const part of routeAiStream({
      systemInstruction: "Stream concisely",
      messages: [{ role: "user", content: "Hi" }],
    })) {
      chunks.push(part.delta);
    }
    expect(chunks.join("")).toBe("Hello World");

    const emb = await routeAiEmbedding("CampusGrow Project Hub");
    expect(emb.providerSlug).toBe("gemini");
    expect(emb.vector).toEqual([0.1, 0.2, 0.3]);
  });
});
