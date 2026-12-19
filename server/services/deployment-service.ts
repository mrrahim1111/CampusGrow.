import { and, desc, eq } from "drizzle-orm";
import { getServerEnv } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { getDb } from "@/server/db";
import {
  projectDeployments,
  projectFiles,
  projects,
} from "@/server/db/schema";
import {
  putPrivateProjectFile,
  readPrivateProjectFile,
} from "@/server/storage/project-storage";

export type DeploymentProvider =
  | "vercel"
  | "cloudflare_pages"
  | "cloudflare_workers"
  | "github_pages"
  | "self_hosted";

export interface DeployTargetInfo {
  provider: DeploymentProvider;
  label: string;
  configured: boolean;
  requiresPayment: boolean;
  freeTierSummary: string;
  missingCredentials: string[];
}

export function listDeploymentTargets(): DeployTargetInfo[] {
  const env = getServerEnv();
  const hasVercel = Boolean(env.VERCEL_API_TOKEN?.trim());
  const hasCf = Boolean(
    env.CLOUDFLARE_API_TOKEN?.trim() && env.CLOUDFLARE_ACCOUNT_ID?.trim(),
  );
  const hasGh = Boolean(env.GITHUB_TOKEN?.trim());

  return [
    {
      provider: "vercel",
      label: "Vercel",
      configured: hasVercel,
      requiresPayment: false,
      freeTierSummary: "Hobby free tier for personal student projects (Pro/Team requires paid plan).",
      missingCredentials: hasVercel ? [] : ["VERCEL_API_TOKEN"],
    },
    {
      provider: "cloudflare_pages",
      label: "Cloudflare Pages",
      configured: hasCf,
      requiresPayment: false,
      freeTierSummary: "Free unlimited bandwidth static/Pages deployments.",
      missingCredentials: hasCf
        ? []
        : ["CLOUDFLARE_ACCOUNT_ID", "CLOUDFLARE_API_TOKEN"],
    },
    {
      provider: "cloudflare_workers",
      label: "Cloudflare Workers",
      configured: hasCf,
      requiresPayment: false,
      freeTierSummary: "100k free requests/day on Workers free tier.",
      missingCredentials: hasCf
        ? []
        : ["CLOUDFLARE_ACCOUNT_ID", "CLOUDFLARE_API_TOKEN"],
    },
    {
      provider: "github_pages",
      label: "GitHub Pages",
      configured: hasGh,
      requiresPayment: false,
      freeTierSummary: "Free static hosting directly from your GitHub repository.",
      missingCredentials: hasGh ? [] : ["GITHUB_TOKEN (or linked GitHub OAuth)"],
    },
    {
      provider: "self_hosted",
      label: "Self-Hosted Docker / VPS",
      configured: true,
      requiresPayment: false,
      freeTierSummary: "Generates Dockerfile & setup manifest for any self-hosted server.",
      missingCredentials: [],
    },
  ];
}

export async function listProjectDeployments(userId: string, projectId: string) {
  const db = getDb();
  return db
    .select()
    .from(projectDeployments)
    .where(
      and(
        eq(projectDeployments.projectId, projectId),
        eq(projectDeployments.userId, userId),
      ),
    )
    .orderBy(desc(projectDeployments.createdAt))
    .limit(15);
}

export async function prepareOrExecuteDeployment(params: {
  userId: string;
  projectId: string;
  provider: DeploymentProvider;
  environment?: "preview" | "production";
  executeLive?: boolean;
}) {
  const db = getDb();
  const [project] = await db
    .select()
    .from(projects)
    .where(and(eq(projects.id, params.projectId), eq(projects.userId, params.userId)));

  if (!project) {
    throw new AppError("NOT_FOUND", "Project not found.", 404);
  }

  const files = await db
    .select()
    .from(projectFiles)
    .where(eq(projectFiles.projectId, params.projectId));

  const generatedConfigPath =
    params.provider === "vercel"
      ? "vercel.json"
      : params.provider === "cloudflare_pages" || params.provider === "cloudflare_workers"
        ? "wrangler.toml"
        : params.provider === "github_pages"
          ? ".github/workflows/pages.yml"
          : "Dockerfile";

  const generatedConfigContent =
    params.provider === "vercel"
      ? JSON.stringify({ framework: project.runtime === "python312" ? null : "nextjs" }, null, 2)
      : params.provider === "cloudflare_pages" || params.provider === "cloudflare_workers"
        ? `name = "${project.title.toLowerCase().replace(/[^a-z0-9-]+/g, "-") || "campusgrow-app"}"\ncompatibility_date = "2026-01-01"\n`
        : params.provider === "github_pages"
          ? `name: Deploy Static App\non:\n  push:\n    branches: [main]\njobs:\n  deploy:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n      - uses: actions/upload-pages-artifact@v3\n        with:\n          path: .\n      - uses: actions/deploy-pages@v4\n`
          : `FROM ${project.runtime === "python312" ? "python:3.12-slim" : "node:22-alpine"}\nWORKDIR /app\nCOPY . .\nCMD ["${project.runtime === "python312" ? "python" : "npm"}", "${project.runtime === "python312" ? "main.py" : "start"}"]\n`;

  const hasConfig = files.some((f) => f.path === generatedConfigPath);
  if (!hasConfig) {
    const stored = await putPrivateProjectFile({
      userId: params.userId,
      projectId: params.projectId,
      filePath: generatedConfigPath,
      content: generatedConfigContent,
    });
    await db
      .insert(projectFiles)
      .values({
        projectId: params.projectId,
        userId: params.userId,
        path: stored.normalizedPath,
        mimeType: stored.mimeType,
        storageKey: stored.storageKey,
        contentText: generatedConfigContent,
        sizeBytes: stored.sizeBytes,
        sha256: stored.sha256,
      })
      .onConflictDoNothing();
  }

  const target = listDeploymentTargets().find((t) => t.provider === params.provider);
  const env = getServerEnv();
  const environment = params.environment ?? "preview";

  if (params.provider === "vercel" && params.executeLive) {
    const token = env.VERCEL_API_TOKEN?.trim();
    if (!token) {
      const [row] = await db
        .insert(projectDeployments)
        .values({
          projectId: params.projectId,
          userId: params.userId,
          provider: params.provider,
          environment,
          status: "requires_credentials",
          configSnapshotJson: { configFile: generatedConfigPath, missing: ["VERCEL_API_TOKEN"] },
          logsText: `Prepared ${generatedConfigPath}. Live Vercel API deployment skipped: VERCEL_API_TOKEN is not configured.`,
          requiresPayment: false,
          finishedAt: new Date(),
        })
        .returning();
      return row!;
    }

    const vercelFiles: Array<{ file: string; data: string }> = [];
    for (const f of files) {
      if (f.path.endsWith(".gitkeep")) continue;
      const content =
        f.contentText ?? (await readPrivateProjectFile(f.storageKey)) ?? "";
      vercelFiles.push({ file: f.path, data: content });
    }
    if (!hasConfig) {
      vercelFiles.push({ file: generatedConfigPath, data: generatedConfigContent });
    }

    const teamQuery = env.VERCEL_TEAM_ID?.trim()
      ? `?teamId=${encodeURIComponent(env.VERCEL_TEAM_ID.trim())}`
      : "";
    const deployRes = await fetch(
      `https://api.vercel.com/v13/deployments${teamQuery}`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name:
            project.title.toLowerCase().replace(/[^a-z0-9-]+/g, "-").slice(0, 50) ||
            "campusgrow-app",
          target: environment === "production" ? "production" : undefined,
          files: vercelFiles,
        }),
      },
    );

    const payload = (await deployRes.json().catch(() => ({}))) as {
      url?: string;
      error?: { message?: string };
    };

    const [row] = await db
      .insert(projectDeployments)
      .values({
        projectId: params.projectId,
        userId: params.userId,
        provider: params.provider,
        environment,
        status: deployRes.ok ? "deployed" : "failed",
        deploymentUrl: payload.url ? `https://${payload.url}` : null,
        configSnapshotJson: { configFile: generatedConfigPath, fileCount: vercelFiles.length },
        logsText: deployRes.ok
          ? `Deployed ${vercelFiles.length} files to Vercel (${environment}): https://${payload.url}`
          : `Vercel API returned HTTP ${deployRes.status}: ${payload.error?.message ?? "Deployment failed"}`,
        errorMessage: deployRes.ok
          ? null
          : payload.error?.message ?? `HTTP ${deployRes.status}`,
        requiresPayment: false,
        finishedAt: new Date(),
      })
      .returning();
    return row!;
  }

  const missingCreds = target?.missingCredentials ?? [];
  const status =
    params.executeLive && missingCreds.length > 0
      ? "requires_credentials"
      : "prepared";

  const [row] = await db
    .insert(projectDeployments)
    .values({
      projectId: params.projectId,
      userId: params.userId,
      provider: params.provider,
      environment,
      status,
      configSnapshotJson: {
        configFile: generatedConfigPath,
        missingCredentials: missingCreds,
      },
      logsText:
        status === "requires_credentials"
          ? `Generated ${generatedConfigPath}. Missing provider credentials: ${missingCreds.join(", ")}.`
          : `Prepared ${generatedConfigPath} for ${target?.label ?? params.provider} (${environment}).`,
      requiresPayment: false,
      finishedAt: new Date(),
    })
    .returning();

  return row!;
}
