import { afterEach, describe, expect, it, vi } from "vitest";
import { sendTransactionalEmail } from "./adapter";

describe("sendTransactionalEmail", () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.restoreAllMocks();
  });

  it("logs safely in non-production when no provider is configured", async () => {
    delete process.env.RESEND_API_KEY;
    delete process.env.EMAIL_WEBHOOK_URL;
    vi.stubEnv("NODE_ENV", "test");
    const infoSpy = vi.spyOn(console, "info").mockImplementation(() => {});

    const res = await sendTransactionalEmail({
      to: "student@campusgrow.test",
      subject: "Reset Password",
      text: "Reset link: https://example.test/reset?token=abc",
    });

    expect(res).toEqual({ delivered: false, provider: "dev-log" });
    expect(infoSpy).toHaveBeenCalledOnce();
  });

  it("fails explicitly in production when no email provider is configured", async () => {
    delete process.env.RESEND_API_KEY;
    delete process.env.EMAIL_WEBHOOK_URL;
    vi.stubEnv("NODE_ENV", "production");
    vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(
      sendTransactionalEmail({
        to: "student@campusgrow.test",
        subject: "Reset Password",
        text: "Reset",
      }),
    ).rejects.toThrow("Transactional email provider is not configured in production.");
  });

  it("sends via Resend REST API when RESEND_API_KEY is set", async () => {
    process.env.RESEND_API_KEY = "re_test_123";
    process.env.EMAIL_FROM = "CampusGrow <auth@campusgrow.dev>";
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ id: "email_99" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const res = await sendTransactionalEmail({
      to: "student@campusgrow.test",
      subject: "Verify Email",
      text: "Code: 123456",
    });

    expect(res).toEqual({
      delivered: true,
      provider: "resend",
      messageId: "email_99",
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.resend.com/emails",
      expect.objectContaining({ method: "POST" }),
    );
  });
});
