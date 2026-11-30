// Server-only student logins: password hashing, login sessions and reset links.
// Never import this from a client component; the shared rules are in lib/training-login.js.
import {
  createHash,
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";
import { trainingDb } from "./training-db.js";
import { SITE_URL } from "./seo.js";

const scrypt = promisify(scryptCallback);

export const SESSION_COOKIE = "sm_student";
const SESSION_DAYS = 30;
const RESET_MINUTES = 60;
const RESETS_PER_HOUR = 3;
export const MAX_FAILED_LOGINS = 10;
const LOCK_MINUTES = 15;
// scrypt cost. 16384 × 8 uses 16 MB per hash, well inside a serverless function.
const COST = { N: 16384, r: 8, p: 1 };

const now = () => new Date().toISOString();
const later = (ms) => new Date(Date.now() + ms).toISOString();

// ---- Passwords --------------------------------------------------------------

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = await scrypt(password.normalize("NFC"), salt, 64, COST);
  return [
    "scrypt",
    COST.N,
    COST.r,
    COST.p,
    salt.toString("base64url"),
    hash.toString("base64url"),
  ].join("$");
}

export async function verifyPassword(password, stored) {
  const [kind, N, r, p, salt, hash] = String(stored || "").split("$");
  const cost = { N: Number(N), r: Number(r), p: Number(p) };
  if (
    kind !== "scrypt" ||
    !salt ||
    !hash ||
    !(cost.N >= 1024 && cost.N <= 2 ** 17) ||
    !(cost.r >= 1 && cost.r <= 16) ||
    !(cost.p >= 1 && cost.p <= 4)
  )
    return false;
  const expected = Buffer.from(hash, "base64url");
  if (expected.length < 32) return false;
  const actual = await scrypt(
    String(password).normalize("NFC"),
    Buffer.from(salt, "base64url"),
    expected.length,
    cost,
  );
  return timingSafeEqual(actual, expected);
}

// ---- Tokens and cookies -------------------------------------------------------

// 32 random bytes: 43 URL-safe characters. Only the SHA-256 of a token is ever stored.
const newToken = () => randomBytes(32).toString("base64url");
const tokenHash = (token) => createHash("sha256").update(token).digest("hex");
export const isToken = (value) =>
  typeof value === "string" && /^[\w-]{43}$/.test(value);

export function readSessionToken(cookieHeader) {
  for (const part of String(cookieHeader || "").split(";")) {
    const [name, ...value] = part.trim().split("=");
    if (name === SESSION_COOKIE) {
      const token = value.join("=");
      return isToken(token) ? token : null;
    }
  }
  return null;
}

function isHttps(request) {
  const forwarded = request.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    .trim();
  return forwarded
    ? forwarded === "https"
    : new URL(request.url).protocol === "https:";
}

// Set-Cookie value that logs this browser in, or (with no token) logs it out.
export function sessionCookie(request, token) {
  return [
    `${SESSION_COOKIE}=${token || ""}`,
    "Path=/",
    `Max-Age=${token ? SESSION_DAYS * 86400 : 0}`,
    "HttpOnly",
    "SameSite=Lax",
    ...(isHttps(request) ? ["Secure"] : []),
  ].join("; ");
}

// The site address for links in emails. Local testing keeps its own address; everywhere else
// uses the configured site, so a forged Host header can't point a reset link at another site.
export function siteOrigin(request) {
  const origin = new URL(request.url).origin;
  return /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(origin)
    ? origin
    : SITE_URL;
}

// ---- Database ---------------------------------------------------------------
// These throw Error("not configured") when Supabase is not set up and another Error when it
// refuses a request. Routes turn those into 503 and 502.

async function db(path, options) {
  const response = await trainingDb(path, options);
  if (!response) throw new Error("not configured");
  return response;
}

async function rows(path) {
  const response = await db(path);
  if (!response.ok) throw new Error(`database answered ${response.status}`);
  return response.json();
}

async function write(path, options) {
  const response = await db(path, options);
  if (!response.ok) throw new Error(`database answered ${response.status}`);
  return response;
}

// { id, email, name } of the registration with this email, or null.
export async function findStudent(email) {
  const found = await rows(
    `sm_training_registrations?email=eq.${encodeURIComponent(email)}&select=id,email,name`,
  );
  return found[0] || null;
}

export async function findAccount(registrationId) {
  const found = await rows(
    `sm_training_accounts?registration_id=eq.${registrationId}&select=registration_id,password_hash,failed_attempts,locked_until`,
  );
  return found[0] || null;
}

// First password for a student. Resolves false when the student already has one.
export async function createAccount(registrationId, password) {
  const response = await db("sm_training_accounts", {
    method: "POST",
    body: {
      registration_id: registrationId,
      password_hash: await hashPassword(password),
    },
    prefer: "return=minimal",
  });
  if (response.status === 409) return false;
  if (!response.ok) throw new Error(`database answered ${response.status}`);
  return true;
}

// New password from a reset link. Creates the account if the student never set one.
export async function setPassword(registrationId, password) {
  await write("sm_training_accounts?on_conflict=registration_id", {
    method: "POST",
    body: {
      registration_id: registrationId,
      password_hash: await hashPassword(password),
      failed_attempts: 0,
      locked_until: null,
      updated_at: now(),
    },
    prefer: "resolution=merge-duplicates,return=minimal",
  });
}

// Minutes until a locked account can try again, or 0.
export function lockedMinutes(account) {
  const until = Date.parse(account?.locked_until || "");
  return until > Date.now() ? Math.ceil((until - Date.now()) / 60000) : 0;
}

// Counts a wrong password. Resolves the minutes the account is now locked for, or 0.
export async function recordFailedLogin(account) {
  const failed = (account.failed_attempts || 0) + 1;
  const lock = failed >= MAX_FAILED_LOGINS;
  await write(
    `sm_training_accounts?registration_id=eq.${account.registration_id}`,
    {
      method: "PATCH",
      body: {
        failed_attempts: lock ? 0 : failed,
        locked_until: lock ? later(LOCK_MINUTES * 60000) : null,
      },
      prefer: "return=minimal",
    },
  );
  return lock ? LOCK_MINUTES : 0;
}

export async function recordLogin(registrationId) {
  await write(`sm_training_accounts?registration_id=eq.${registrationId}`, {
    method: "PATCH",
    body: { failed_attempts: 0, locked_until: null, last_login_at: now() },
    prefer: "return=minimal",
  });
}

// Logs a student in. Resolves the token for the session cookie.
export async function startSession(registrationId) {
  const token = newToken();
  await write("sm_training_sessions", {
    method: "POST",
    body: {
      token_hash: tokenHash(token),
      registration_id: registrationId,
      expires_at: later(SESSION_DAYS * 86400000),
    },
    prefer: "return=minimal",
  });
  return token;
}

export async function endSession(token) {
  if (!isToken(token)) return;
  await write(`sm_training_sessions?token_hash=eq.${tokenHash(token)}`, {
    method: "DELETE",
    prefer: "return=minimal",
  });
}

// Logs a student out everywhere, after their password changes.
export async function endAllSessions(registrationId) {
  await write(`sm_training_sessions?registration_id=eq.${registrationId}`, {
    method: "DELETE",
    prefer: "return=minimal",
  });
}

// { id, email, name } of the student a session cookie belongs to, or null when it has expired.
export async function sessionStudent(token) {
  if (!isToken(token)) return null;
  const found = await rows(
    `sm_training_sessions?token_hash=eq.${tokenHash(token)}&expires_at=gt.${now()}&select=registration:sm_training_registrations(id,email,name)`,
  );
  return found[0]?.registration || null;
}

// A one-hour reset token, or null when this student already asked for several in the last hour.
export async function createReset(registrationId) {
  const recent = await rows(
    `sm_training_password_resets?registration_id=eq.${registrationId}&created_at=gt.${later(-3600000)}&select=token_hash`,
  );
  if (recent.length >= RESETS_PER_HOUR) return null;
  const token = newToken();
  await write("sm_training_password_resets", {
    method: "POST",
    body: {
      token_hash: tokenHash(token),
      registration_id: registrationId,
      expires_at: later(RESET_MINUTES * 60000),
    },
    prefer: "return=minimal",
  });
  return token;
}

// Uses up a reset token. Resolves the student's registration id, or null when the link is
// unknown, expired or already used.
export async function redeemReset(token) {
  if (!isToken(token)) return null;
  const response = await write(
    `sm_training_password_resets?token_hash=eq.${tokenHash(token)}&used_at=is.null&expires_at=gt.${now()}`,
    {
      method: "PATCH",
      body: { used_at: now() },
      prefer: "return=representation",
    },
  );
  const used = await response.json();
  return used[0]?.registration_id || null;
}

// ---- Route helpers ----------------------------------------------------------

export function json(body, status = 200, cookie) {
  return Response.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
      ...(cookie ? { "Set-Cookie": cookie } : {}),
    },
  });
}

// The JSON body of a small request, or null when it is missing, too large or not an object.
export async function readJson(request, max = 2000) {
  try {
    const text = await request.text();
    if (text.length > max) return null;
    const data = JSON.parse(text);
    return data && typeof data === "object" && !Array.isArray(data)
      ? data
      : null;
  } catch {
    return null;
  }
}

export function failure(cause, what) {
  console.error(`Student login: ${what} failed:`, cause?.message);
  return cause?.message === "not configured"
    ? json(
        {
          error:
            "Student login isn’t available right now. Please try again later.",
        },
        503,
      )
    : json(
        { error: "Something went wrong on our side. Please try again." },
        502,
      );
}

export const firstName = (name) => String(name || "").split(/\s+/)[0];

export const UNREGISTERED =
  "We couldn’t find a class registration with that email. Use the email you registered with.";
