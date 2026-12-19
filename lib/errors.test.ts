import { describe, expect, it } from "vitest";
import { AppError, toErrorEnvelope } from "./errors";

describe("toErrorEnvelope", () => {
  it("formats AppError with status and requestId", () => {
    const err = new AppError("FORBIDDEN", "Access denied", 403);
    const result = toErrorEnvelope(err, "req_123");

    expect(result.status).toBe(403);
    expect(result.body).toEqual({
      error: {
        code: "FORBIDDEN",
        message: "Access denied",
        requestId: "req_123",
      },
    });
  });

  it("hides unexpected error internals", () => {
    const err = new Error("Sensitive DB connection string leaked");
    const result = toErrorEnvelope(err, "req_456");

    expect(result.status).toBe(500);
    expect(result.body.error.code).toBe("INTERNAL_ERROR");
    expect(result.body.error.message).toBe("An unexpected error occurred.");
    expect(result.body.error.requestId).toBe("req_456");
  });
});
