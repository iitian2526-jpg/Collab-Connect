export type SignupErrorCode =
  | "VALIDATION_ERROR"
  | "ALREADY_REGISTERED"
  | "DUPLICATE_PHONE"
  | "RATE_LIMITED"
  | "WEAK_PASSWORD"
  | "INVALID_EMAIL"
  | "SIGNUP_DISABLED"
  | "AUTH_CONFIG_ERROR"
  | "DB_TRIGGER_ERROR"
  | "REGISTRATION_FAILED";

export interface MappedSignupError {
  status: number;
  errorCode: SignupErrorCode;
  error: string;
}

/**
 * Maps Supabase Auth / Postgres signup errors to safe, actionable user messages
 * without leaking internal stack traces, keys, or database details.
 */
export function mapSupabaseSignupError(err: {
  message?: string | null;
  code?: string | null;
  status?: number | null;
}): MappedSignupError {
  const msg = (err.message ?? "").toLowerCase();
  const code = (err.code ?? "").toLowerCase();
  const status = err.status ?? 400;

  if (
    code === "user_already_exists" ||
    code === "email_exists" ||
    msg.includes("already registered") ||
    msg.includes("already exists") ||
    msg.includes("already been registered")
  ) {
    return {
      status: 409,
      errorCode: "ALREADY_REGISTERED",
      error:
        "An account with this email already exists. Please sign in or reset your password.",
    };
  }

  if (
    status === 429 ||
    code === "over_email_send_rate_limit" ||
    code === "over_request_rate_limit" ||
    msg.includes("rate limit") ||
    msg.includes("too many requests") ||
    msg.includes("security purposes")
  ) {
    return {
      status: 429,
      errorCode: "RATE_LIMITED",
      error:
        "Too many verification emails were requested recently. Please wait a few minutes and try again.",
    };
  }

  if (
    code === "weak_password" ||
    msg.includes("password should") ||
    msg.includes("weak password") ||
    msg.includes("pwned")
  ) {
    return {
      status: 400,
      errorCode: "WEAK_PASSWORD",
      error:
        "Please choose a stronger password (10+ characters with uppercase, lowercase, number, and symbol, avoiding common passwords).",
    };
  }

  if (
    code === "email_address_invalid" ||
    code === "email_address_not_authorized" ||
    code === "validation_failed" ||
    msg.includes("unable to validate email") ||
    msg.includes("invalid email") ||
    msg.includes("email address") && msg.includes("invalid")
  ) {
    return {
      status: 400,
      errorCode: "INVALID_EMAIL",
      error:
        "Please enter a valid, deliverable email address (some disposable or unauthorized domains may be blocked).",
    };
  }

  if (
    code === "signup_disabled" ||
    code === "email_provider_disabled" ||
    msg.includes("signups not allowed") ||
    msg.includes("email logins are disabled")
  ) {
    return {
      status: 503,
      errorCode: "SIGNUP_DISABLED",
      error:
        "Email registration is currently disabled in authentication settings. Please contact support.",
    };
  }

  if (
    status === 0 ||
    msg.includes("fetch failed") ||
    msg.includes("failed to fetch") ||
    msg.includes("enotfound") ||
    msg.includes("econnrefused") ||
    msg.includes("invalid url")
  ) {
    return {
      status: 503,
      errorCode: "AUTH_CONFIG_ERROR",
      error:
        "Unable to reach the authentication server. Please verify NEXT_PUBLIC_SUPABASE_URL and ensure your Supabase project is active.",
    };
  }

  if (
    msg.includes("invalid api key") ||
    msg.includes("invalid jwt") ||
    status === 401 ||
    status === 403
  ) {
    return {
      status: 503,
      errorCode: "AUTH_CONFIG_ERROR",
      error:
        "Authentication service configuration mismatch. Please verify Supabase project URL and API keys.",
    };
  }

  if (
    status >= 500 ||
    code === "unexpected_failure" ||
    msg.includes("database error saving new user") ||
    msg.includes("database error")
  ) {
    return {
      status: 500,
      errorCode: "DB_TRIGGER_ERROR",
      error:
        "Account setup failed while saving your profile. Please try again shortly or contact support.",
    };
  }

  return {
    status: 400,
    errorCode: "REGISTRATION_FAILED",
    error: "Could not complete registration. Please check your details or sign in.",
  };
}
