import { describe, expect, it } from "vitest";
import { validateAuthForm } from "./validation";

describe("validateAuthForm", () => {
  it("rejects empty inputs and invalid email addresses", () => {
    const empty = validateAuthForm({
      mode: "sign-in",
      email: "",
      password: "",
    });
    expect(empty.valid).toBe(false);
    expect(empty.fieldErrors.email).toBeDefined();
    expect(empty.fieldErrors.password).toBeDefined();

    const badEmail = validateAuthForm({
      mode: "sign-in",
      email: "not-an-email",
      password: "password123",
    });
    expect(badEmail.valid).toBe(false);
    expect(badEmail.fieldErrors.email).toBe("Please enter a valid email address.");
  });

  it("requires full name for sign-up and 8+ char password", () => {
    const shortPw = validateAuthForm({
      mode: "sign-up",
      name: "A",
      email: "student@campusgrow.edu",
      password: "123",
    });
    expect(shortPw.valid).toBe(false);
    expect(shortPw.fieldErrors.name).toBeDefined();
    expect(shortPw.fieldErrors.password).toBeDefined();

    const valid = validateAuthForm({
      mode: "sign-in",
      email: "student@campusgrow.edu",
      password: "strongpassword",
    });
    expect(valid.valid).toBe(true);
  });
});
