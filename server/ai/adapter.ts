import { z } from "zod";
import { AppError } from "@/lib/errors";
import {
  selectGeminiCandidateModels,
  type AiProviderSlug,
} from "./providers";
import { routeAiRequest } from "./router";

export { selectGeminiCandidateModels };

export interface AiGenerateRequest {
  systemInstruction: string;
  messages: Array<{ role: "user" | "assistant"; content: string }>;
  preferredProvider?: AiProviderSlug;
  preferredModel?: string;
  userId?: string;
  projectId?: string;
}

export interface AiGenerateResponse {
  text: string;
  modelId: string;
  providerSlug?: AiProviderSlug;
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
    .max(20),
});

export type GeneratedProjectPayload = z.infer<
  typeof generatedProjectPayloadSchema
>;

export async function generateMentorReply(
  req: AiGenerateRequest,
): Promise<AiGenerateResponse> {
  const res = await routeAiRequest(
    {
      systemInstruction: req.systemInstruction,
      messages: req.messages,
      jsonMode: false,
    },
    {
      taskType: "chat",
      preferredProvider: req.preferredProvider,
      preferredModel: req.preferredModel,
      userId: req.userId,
      projectId: req.projectId,
      freeFirst: true,
    },
  );

  return {
    text: res.text,
    modelId: res.modelId,
    providerSlug: res.providerSlug,
    tokenCount: res.tokenCount,
  };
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
  runtime: string;
  contextSummary?: string;
  preferredProvider?: AiProviderSlug;
  preferredModel?: string;
  userId?: string;
  projectId?: string;
}): Promise<{
  providerSlug: AiProviderSlug;
  modelId: string;
  payload: GeneratedProjectPayload;
}> {
  const res = await routeAiRequest(
    {
      systemInstruction:
        "You are CampusGrow Project Hub's software engineer. Generate clean, minimal, runnable project files as strict JSON: { summary: string, files: [{ path: string, content: string }] }. Never include secrets or placeholder promises.",
      messages: [
        {
          role: "user",
          content: [
            `Project Title: ${params.title}`,
            `Runtime / Stack: ${params.runtime}`,
            `Description: ${params.description || "N/A"}`,
            ...(params.contextSummary
              ? [`Project Context:\n${params.contextSummary}`]
              : []),
            `Student Request: ${params.prompt}`,
            "Return valid JSON only matching { summary, files: [{ path, content }] }.",
          ].join("\n"),
        },
      ],
      jsonMode: true,
    },
    {
      taskType: "coding",
      preferredProvider: params.preferredProvider,
      preferredModel: params.preferredModel,
      userId: params.userId,
      projectId: params.projectId,
      freeFirst: true,
    },
  );

  return {
    providerSlug: res.providerSlug,
    modelId: res.modelId,
    payload: parseGeneratedProjectJson(res.text),
  };
}
