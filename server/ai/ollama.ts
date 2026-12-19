import { z } from "zod";
import { getServerEnv } from "@/lib/env";
import { AppError } from "@/lib/errors";

export const ollamaCurriculumDraftSchema = z.object({
  title: z.string().min(3),
  summary: z.string().min(10),
  estimatedHours: z.number().int().min(10).max(2000),
  levels: z
    .array(
      z.object({
        levelNumber: z.number().int().min(1).max(5),
        title: z.string().min(3),
        purpose: z.string().min(5),
        recommendedCourseSlugs: z.array(z.string().min(1)).min(1),
        suggestedNewTopics: z.array(z.string().min(2)).default([]),
      }),
    )
    .length(5),
});

export type OllamaCurriculumDraft = z.infer<typeof ollamaCurriculumDraftSchema>;

export function parseAndValidateOllamaDraft(
  rawJsonText: string,
): OllamaCurriculumDraft {
  let decoded: unknown;
  try {
    decoded = JSON.parse(rawJsonText);
  } catch {
    throw new AppError(
      "PROVIDER_UNAVAILABLE",
      "Ollama returned invalid JSON output.",
      502,
    );
  }

  const parsed = ollamaCurriculumDraftSchema.safeParse(decoded);
  if (!parsed.success) {
    throw new AppError(
      "PROVIDER_UNAVAILABLE",
      `Ollama curriculum draft failed validation: ${parsed.error.issues[0]?.message ?? "invalid structure"}`,
      502,
    );
  }

  return parsed.data;
}

export async function generateCurriculumDraftWithOllama(params: {
  roleTitle: string;
  roleSummary: string;
  availableCourseSlugs: string[];
}): Promise<{ modelName: string; draft: OllamaCurriculumDraft }> {
  const env = getServerEnv();
  const baseUrl = env.OLLAMA_BASE_URL ?? "http://127.0.0.1:11434";
  const modelName = env.OLLAMA_MODEL ?? "llama3.1:8b";

  const prompt = [
    `Generate a 5-level engineering curriculum JSON for the role "${params.roleTitle}".`,
    `Role summary: ${params.roleSummary}`,
    `Reuse ONLY these existing course slugs in recommendedCourseSlugs where relevant: ${params.availableCourseSlugs.join(", ")}.`,
    `Return strict JSON matching { title, summary, estimatedHours, levels: [{ levelNumber (1..5), title, purpose, recommendedCourseSlugs, suggestedNewTopics }] }.`,
  ].join("\n");

  let response: Response;
  try {
    response = await fetch(`${baseUrl.replace(/\/$/, "")}/api/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: modelName,
        prompt,
        format: "json",
        stream: false,
      }),
    });
  } catch {
    throw new AppError(
      "PROVIDER_UNAVAILABLE",
      "Local Ollama runtime is not reachable. Start Ollama or edit curricula manually.",
      503,
    );
  }

  if (!response.ok) {
    throw new AppError(
      "PROVIDER_UNAVAILABLE",
      `Ollama returned HTTP ${response.status}.`,
      503,
    );
  }

  const payload = (await response.json()) as { response?: string };
  if (!payload.response) {
    throw new AppError(
      "PROVIDER_UNAVAILABLE",
      "Ollama returned an empty response.",
      502,
    );
  }

  const draft = parseAndValidateOllamaDraft(payload.response);
  return { modelName, draft };
}
