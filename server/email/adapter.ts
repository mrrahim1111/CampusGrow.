import { getServerEnv } from "@/lib/env";
import { AppError } from "@/lib/errors";

export interface TransactionalEmailPayload {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export interface EmailSendResult {
  delivered: boolean;
  provider: "resend" | "webhook" | "dev-log";
  messageId?: string;
}

/**
 * Provider-independent server email transport supporting Resend REST API,
 * generic HTTPS webhook relay, and explicit non-production dev console logging.
 */
export async function sendTransactionalEmail(
  payload: TransactionalEmailPayload,
): Promise<EmailSendResult> {
  const env = getServerEnv();
  const fromAddress =
    env.EMAIL_FROM?.trim() || "CampusGrow <no-reply@campusgrow.local>";

  if (env.RESEND_API_KEY?.trim()) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY.trim()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [payload.to],
        subject: payload.subject,
        text: payload.text,
        ...(payload.html ? { html: payload.html } : {}),
      }),
    });

    if (!res.ok) {
      throw new AppError(
        "PROVIDER_UNAVAILABLE",
        `Email provider rejected delivery (HTTP ${res.status}).`,
        502,
      );
    }

    const data = (await res.json()) as { id?: string };
    return {
      delivered: true,
      provider: "resend",
      messageId: data.id,
    };
  }

  if (env.EMAIL_WEBHOOK_URL?.trim()) {
    const res = await fetch(env.EMAIL_WEBHOOK_URL.trim(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from: fromAddress,
        to: payload.to,
        subject: payload.subject,
        text: payload.text,
        ...(payload.html ? { html: payload.html } : {}),
      }),
    });

    if (!res.ok) {
      throw new AppError(
        "PROVIDER_UNAVAILABLE",
        `Email webhook relay failed (HTTP ${res.status}).`,
        502,
      );
    }

    return { delivered: true, provider: "webhook" };
  }

  if (env.NODE_ENV !== "production") {
    console.info(
      JSON.stringify({
        level: "info",
        event: "email.dev_fallback",
        to: payload.to,
        subject: payload.subject,
        text: payload.text,
      }),
    );
    return { delivered: false, provider: "dev-log" };
  }

  console.error(
    JSON.stringify({
      level: "error",
      event: "email.provider_unconfigured",
      subject: payload.subject,
    }),
  );
  throw new AppError(
    "PROVIDER_UNAVAILABLE",
    "Transactional email provider is not configured in production.",
    503,
  );
}
