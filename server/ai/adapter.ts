import { z } from "zod";
import { getServerEnv } from "@/lib/env";
import { AppError } from "@/lib/errors";

export interface AiGenerateRequest {
  systemInstruction: string;
  messages: Array<{ role: "user" | "assistant"; content: string }>;
}

export interface AiGenerateResponse {
  text: string;
  modelId: string;
  tokenCount: number;
}

const generatedProjectPayloadSchema = z.object({
  summary: z.string().min(5).max(500),
  files: z
    .array(
      z.object({
        path: z.string().min(1).max(200),
        content: z.string().max(100_000),
      }),
    )
    .min(1)
    .max(12),
});

export type GeneratedProjectPayload = z.infer<
  typeof generatedProjectPayloadSchema
>;

async function callGemini(
  apiKey: string,
  req: AiGenerateRequest,
  jsonMode = false,
): Promise<AiGenerateResponse> {
  const modelId = "gemini-2.5-flash";
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelId}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const contents = req.messages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: req.systemInstruction }] },
      contents,
      ...(jsonMode
        ? { generationConfig: { responseMimeType: "application/json" } }
        : {}),
    }),
  });

  if (!response.ok) {
    throw new AppError(
      "PROVIDER_UNAVAILABLE",
      `AI provider returned status ${response.status}.`,
      502,
    );
  }

  const data = (await response.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
    usageMetadata?: { totalTokenCount?: number };
  };

  const text =
    data.candidates?.[0]?.content?.parts
      ?.map((p) => p.text ?? "")
      .join("")
      .trim() ?? "";

  if (!text) {
    throw new AppError(
      "PROVIDER_UNAVAILABLE",
      "AI provider returned an empty response.",
      502,
    );
  }

  return {
    text,
    modelId,
    tokenCount: data.usageMetadata?.totalTokenCount ?? 0,
  };
}

async function callOllamaChat(
  baseUrl: string,
  modelName: string,
  req: AiGenerateRequest,
  jsonMode = false,
): Promise<AiGenerateResponse> {
  let response: Response;
  try {
    response = await fetch(`${baseUrl.replace(/\/$/, "")}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: modelName,
        messages: [
          { role: "system", content: req.systemInstruction },
          ...req.messages,
        ],
        ...(jsonMode ? { format: "json" } : {}),
        stream: false,
      }),
    });
  } catch {
    throw new AppError(
      "PROVIDER_UNAVAILABLE",
      "AI provider is not configured or unreachable (missing GEMINI_API_KEY and local Ollama unavailable).",
      503,
    );
  }

  if (!response.ok) {
    throw new AppError(
      "PROVIDER_UNAVAILABLE",
      `Ollama returned status ${response.status}.`,
      502,
    );
  }

  const payload = (await response.json()) as {
    message?: { content?: string };
    eval_count?: number;
  };
  const text = payload.message?.content?.trim() ?? "";
  if (!text) {
    throw new AppError(
      "PROVIDER_UNAVAILABLE",
      "AI provider returned an empty response.",
      502,
    );
  }

  return {
    text,
    modelId: `ollama:${modelName}`,
    tokenCount: payload.eval_count ?? 0,
  };
}

export async function generateMentorReply(
  req: AiGenerateRequest,
): Promise<AiGenerateResponse> {
  const { GEMINI_API_KEY, OLLAMA_BASE_URL, OLLAMA_MODEL } = getServerEnv();
  if (GEMINI_API_KEY) {
    return callGemini(GEMINI_API_KEY, req, false);
  }
  if (OLLAMA_BASE_URL) {
    return callOllamaChat(
      OLLAMA_BASE_URL,
      OLLAMA_MODEL ?? "llama3.1:8b",
      req,
      false,
    );
  }

  throw new AppError(
    "PROVIDER_UNAVAILABLE",
    "AI Mentor is not configured yet (missing GEMINI_API_KEY or OLLAMA_BASE_URL).",
    503,
  );
}

export function parseGeneratedProjectJson(
  rawText: string,
): GeneratedProjectPayload {
  const stripped = rawText
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  let decoded: unknown;
  try {
    decoded = JSON.parse(stripped);
  } catch {
    throw new AppError(
      "PROVIDER_UNAVAILABLE",
      "AI project generator returned invalid JSON.",
      502,
    );
  }

  const parsed = generatedProjectPayloadSchema.safeParse(decoded);
  if (!parsed.success) {
    throw new AppError(
      "PROVIDER_UNAVAILABLE",
      `Generated project failed schema validation: ${parsed.error.issues[0]?.message ?? "invalid output"}`,
      502,
    );
  }

  return parsed.data;
}

export async function generateProjectFilesWithAi(params: {
  title: string;
  description: string;
  prompt: string;
  runtime: "node22" | "python312";
}): Promise<{ modelId: string; payload: GeneratedProjectPayload }> {
  const { GEMINI_API_KEY, OLLAMA_BASE_URL, OLLAMA_MODEL } = getServerEnv();
  if (!GEMINI_API_KEY && !OLLAMA_BASE_URL) {
    throw new AppError(
      "PROVIDER_UNAVAILABLE",
      "AI code generation requires GEMINI_API_KEY or OLLAMA_BASE_URL.",
      503,
    );
  }

  const req: AiGenerateRequest = {
    systemInstruction:
      "You are CampusGrow Project Hub's software engineer. Generate clean, minimal, runnable starter files as strict JSON: { summary: string, files: [{ path: string, content: string }] }. Never include secrets or placeholder promises.",
    messages: [
      {
        role: "user",
        content: [
          `Project Title: ${params.title}`,
          `Runtime: ${params.runtime}`,
          `Description: ${params.description || "N/A"}`,
          `Student Prompt: ${params.prompt}`,
          "Include a README.md and runnable entrypoint file plus a unit test file when helpful.",
        ].join("\n"),
      },
    ],
  };

  const reply = GEMINI_API_KEY
    ? await callGemini(GEMINI_API_KEY, req, true)
    : await callOllamaChat(
        OLLAMA_BASE_URL!,
        OLLAMA_MODEL ?? "llama3.1:8b",
        req,
        true,
      );

  return {
    modelId: reply.modelId,
    payload: parseGeneratedProjectJson(reply.text),
  };
}
