export interface AuthFormInput {
  mode: "sign-in" | "sign-up";
  name?: string;
  email: string;
  password: string;
}

export interface AuthValidationResult {
  valid: boolean;
  fieldErrors: {
    name?: string;
    email?: string;
    password?: string;
  };
  summary?: string;
}

export function validateAuthForm(input: AuthFormInput): AuthValidationResult {
  const fieldErrors: AuthValidationResult["fieldErrors"] = {};
  const email = input.email.trim();

  if (input.mode === "sign-up") {
    const name = (input.name ?? "").trim();
    if (!name) {
      fieldErrors.name = "Please enter your full name.";
    } else if (name.length < 2) {
      fieldErrors.name = "Name must be at least 2 characters.";
    }
  }

  if (!email) {
    fieldErrors.email = "Please enter your email address.";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    fieldErrors.email = "Please enter a valid email address.";
  }

  if (!input.password) {
    fieldErrors.password = "Please enter your password.";
  } else if (input.password.length < 8) {
    fieldErrors.password = "Password must be at least 8 characters.";
  }

  const firstError =
    fieldErrors.name ?? fieldErrors.email ?? fieldErrors.password;

  return {
    valid: !firstError,
    fieldErrors,
    ...(firstError ? { summary: firstError } : {}),
  };
}
