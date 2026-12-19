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

const DEFAULT_GEMINI_MODELS = [
  "gemini-2.5-flash",
  "gemini-2.0-flash",
  "gemini-2.5-flash-lite",
] as const;

const EXCLUDED_GEMINI_MODEL_RE =
  /embedding|imagen|veo|tts|aqa|bisheng|robotics|computer-use|audio|live|image-generation|deep-research/i;

let cachedGeminiModel: { keyPrefix: string; modelId: string } | null = null;

function scoreGeminiModel(modelId: string): number {
  let score = 0;
  if (modelId.startsWith("gemini-")) score += 100;
  if (modelId.includes("flash")) score += 50;
  if (modelId.includes("hydrogen")) score += 45;
  if (modelId.includes("neon")) score += 40;
  if (modelId.includes("pro")) score += 20;
  if (modelId.includes("lite")) score -= 10;
  if (modelId.includes("preview")) score -= 15;
  if (modelId.includes("exp")) score -= 25;
  if (modelId.includes("thinking")) score -= 20;
  if (modelId.includes("image")) score -= 60;
  if (/-\d{3,}$/.test(modelId) || /-\d{2}-\d{2}$/.test(modelId)) score -= 5;

  const versionMatch = modelId.match(/gemini-(\d+)(?:\.(\d+))?/);
  if (versionMatch) {
    const major = Number(versionMatch[1] ?? 0);
    const minor = Number(versionMatch[2] ?? 0);
    score += major * 10 + minor;
  }

  return score;
}

export function selectGeminiCandidateModels(
  models: Array<{ name?: string; supportedGenerationMethods?: string[] }>,
  excludeModelId?: string,
): string[] {
  const names = models
    .filter(
      (m) =>
        typeof m.name === "string" &&
        (m.supportedGenerationMethods ?? []).includes("generateContent"),
    )
    .map((m) => m.name!.replace(/^models\//, "").trim())
    .filter(
      (id) =>
        id.length > 0 &&
        id !== excludeModelId &&
        !EXCLUDED_GEMINI_MODEL_RE.test(id),
    );

  const unique = Array.from(new Set(names));
  unique.sort((a, b) => scoreGeminiModel(b) - scoreGeminiModel(a));
  return unique;
}

async function discoverGeminiModels(
  apiKey: string,
  excludeModelId?: string,
): Promise<string[]> {
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`,
    );
    if (!res.ok) {
      return [];
    }
    const payload = (await res.json()) as {
      models?: Array<{ name?: string; supportedGenerationMethods?: string[] }>;
    };
    return selectGeminiCandidateModels(payload.models ?? [], excludeModelId);
  } catch {
    return [];
  }
}

async function postGeminiGenerateContent(
  apiKey: string,
  modelId: string,
  req: AiGenerateRequest,
  jsonMode: boolean,
): Promise<Response> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelId)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const contents = req.messages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));

  return fetch(endpoint, {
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
}

async function callGemini(
  apiKey: string,
  req: AiGenerateRequest,
  jsonMode = false,
): Promise<AiGenerateResponse> {
  const cleanKey = apiKey.trim();
  const keyPrefix = cleanKey.slice(0, 8);
  const envModel = getServerEnv().GEMINI_MODEL?.trim();
  const initialModel =
    envModel && envModel.length > 0
      ? envModel
      : cachedGeminiModel?.keyPrefix === keyPrefix
        ? cachedGeminiModel.modelId
        : DEFAULT_GEMINI_MODELS[0];

  let usedModelId = initialModel;
  let response = await postGeminiGenerateContent(
    cleanKey,
    initialModel,
    req,
    jsonMode,
  );

  // If the primary model returns 404 (deprecated or not enabled for this API key),
  // query Gemini's live model registry and retry with the highest-ranked fallback.
  if (response.status === 404) {
    const discovered = await discoverGeminiModels(cleanKey, initialModel);
    const fallbacks = Array.from(
      new Set([
        ...discovered,
        ...DEFAULT_GEMINI_MODELS.filter((m) => m !== initialModel),
      ]),
    ).slice(0, 4);

    for (const candidate of fallbacks) {
      usedModelId = candidate;
      response = await postGeminiGenerateContent(
        cleanKey,
        candidate,
        req,
        jsonMode,
      );
      if (response.ok || response.status !== 404) {
        break;
      }
    }
  }

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    console.error(
      `[ai-adapter] Gemini ${usedModelId} failed with status ${response.status}: ${detail.slice(0, 300)}`,
    );
    throw new AppError(
      "PROVIDER_UNAVAILABLE",
      `AI provider returned status ${response.status}.`,
      502,
    );
  }

  cachedGeminiModel = { keyPrefix, modelId: usedModelId };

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
    modelId: usedModelId,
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
