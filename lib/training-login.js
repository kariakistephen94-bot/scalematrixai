// Student login rules shared by the login pages (browser) and /api/training/auth/* (server).
// Nothing secret lives here; the server-only half is lib/training-auth.js.

export const LOGIN_PATH = "/training/login";
export const CLASSROOM_PATH = "/training/classroom";
export const FORGOT_PATH = "/training/forgot";
export const RESET_PATH = "/training/reset";

// Session storage key that carries the typed email from the login form to "Forgot password".
export const EMAIL_KEY = "sm-login-email";

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 200;
const EMAIL_MAX = 200;
const emailPattern = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

// { email } lowercased and trimmed, or { error } for the student.
export function checkEmail(value) {
  const email = typeof value === "string" ? value.trim().toLowerCase() : "";
  if (!email) return { error: "Enter the email address you registered with." };
  if (email.length > EMAIL_MAX || !emailPattern.test(email))
    return { error: "Please check your email address." };
  return { email };
}

// An error message for a new password, or "" when it is acceptable.
export function passwordProblem(password, confirm) {
  if (typeof password !== "string" || password.length < PASSWORD_MIN)
    return `Use at least ${PASSWORD_MIN} characters for your password.`;
  if (password.length > PASSWORD_MAX)
    return `Keep your password under ${PASSWORD_MAX} characters.`;
  if (!password.trim()) return "Your password can’t be only spaces.";
  if (confirm !== undefined && password !== confirm)
    return "The two passwords don’t match.";
  return "";
}

// Where to go after logging in: a class page on this site, never another site.
export function safeNext(value) {
  const path = typeof value === "string" ? value : "";
  return /^\/training\/[\w-]+(?:[?#][^\s]*)?$/.test(path) &&
    !path.startsWith(LOGIN_PATH)
    ? path
    : CLASSROOM_PATH;
}

// Browser helper for the login forms: { ok, status, result } and never throws.
export async function postJson(url, body) {
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const result = await response.json().catch(() => ({}));
    return { ok: response.ok, status: response.status, result };
  } catch {
    return {
      ok: false,
      status: 0,
      result: { error: "We couldn’t reach the server. Check your connection." },
    };
  }
}
