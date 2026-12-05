// Server-only access to the class tables in Supabase. Never import this from a client component.

// Hosting dashboards keep quotes typed around a value; .env files strip them. Accept both.
const env = (name) =>
  process.env[name]
    ?.trim()
    .replace(/^(["'])(.*)\1$/, "$2")
    .trim() || "";

// Resolves to a fetch Response, or null when the database is not configured.
export function trainingDb(path, { method = "GET", body, prefer } = {}) {
  const url = env("SUPABASE_URL").replace(/\/+$/, "");
  const key = env("SUPABASE_SECRET_KEY");
  if (!url || !key) return null;
  const headers = { apikey: key, "Content-Type": "application/json" };
  // New sb_secret_ keys authenticate through apikey. Legacy JWT keys also use Bearer.
  if (!key.startsWith("sb_secret_")) headers.Authorization = `Bearer ${key}`;
  if (prefer) headers.Prefer = prefer;
  return fetch(`${url}/rest/v1/${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
    cache: "no-store",
  });
}

// Rows of a GET, or null when the database is not configured, unreachable or refused the query.
async function rows(path) {
  try {
    const response = await trainingDb(path);
    if (!response?.ok) return null;
    const data = await response.json();
    return Array.isArray(data) ? data : null;
  } catch {
    return null;
  }
}

// { week } for a published week, { week: null } when it is not published, { unavailable: true } when unknown.
export async function publishedWeek(week) {
  const query = `sm_training_weeks?week=eq.${week}&published=is.true&select=week,title,videos,notes,assignment,questions,max_score,updated_at`;
  // extra_assignments comes from migration 005. Until it has been run, the week has its one assignment.
  const found =
    (await rows(`${query},extra_assignments`)) || (await rows(query));
  return found ? { week: found[0] || null } : { unavailable: true };
}

// [{ week, title }] of every published week, oldest first. Empty when unknown.
export async function publishedWeeks() {
  return (
    (await rows(
      "sm_training_weeks?published=is.true&select=week,title&order=week.asc",
    )) || []
  );
}
