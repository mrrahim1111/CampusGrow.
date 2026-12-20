import { afterEach, describe, expect, it, vi } from "vitest";
import { decryptProviderSecret, encryptProviderSecret, maskSecret } from "./crypto";
import { pcm16ToWavBuffer } from "./providers";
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

  it("emits fallback metadata in routeAiStream and rejects vision when no vision provider exists", async () => {
    process.env.GEMINI_API_KEY = "gem-fail-key";
    process.env.GROQ_API_KEY = "groq-ok-key";
    delete process.env.OPENAI_API_KEY;
    delete process.env.ANTHROPIC_API_KEY;

    const groqStream = new ReadableStream({
      start(controller) {
        controller.enqueue(
          new TextEncoder().encode(
            'data: {"choices":[{"delta":{"content":"Fallback answer"}}]}\n\ndata: [DONE]\n\n',
          ),
        );
        controller.close();
      },
    });

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL) => {
        const url = String(input);
        if (url.includes("generativelanguage.googleapis.com")) {
          return new Response("Quota exceeded", { status: 429 });
        }
        if (url.includes("api.groq.com")) {
          return new Response(groqStream, { status: 200 });
        }
        return new Response("Not found", { status: 404 });
      }),
    );

    const events = [];
    for await (const chunk of routeAiStream(
      {
        systemInstruction: "Be brief",
        messages: [{ role: "user", content: "Explain BFS" }],
      },
      { preferredProvider: "gemini", taskType: "chat" },
    )) {
      events.push(chunk);
    }

    expect(events[0]?.providerSlug).toBe("groq");
    expect(events[0]?.fallbackUsed).toBe(true);
    expect(events[0]?.requestedProvider).toBe("gemini");
    expect(events[0]?.delta).toBe("Fallback answer");

    delete process.env.GEMINI_API_KEY;
    await expect(async () => {
      for await (const chunk of routeAiStream(
        {
          systemInstruction: "Inspect image",
          messages: [{ role: "user", content: "What is this?" }],
        },
        { requireVision: true },
      )) {
        void chunk;
      }
    }).rejects.toThrow(/image attachments/i);
  });

  it("wraps PCM audio buffers into valid RIFF/WAV headers for Neural TTS", () => {
    const pcm = Buffer.alloc(64, 1);
    const wav = pcm16ToWavBuffer(pcm, 24_000, 1);
    expect(wav.byteLength).toBe(44 + 64);
    expect(wav.toString("ascii", 0, 4)).toBe("RIFF");
    expect(wav.toString("ascii", 8, 12)).toBe("WAVE");
    expect(wav.readUInt32LE(24)).toBe(24_000);
    expect(wav.readUInt32LE(40)).toBe(64);
  });
});
