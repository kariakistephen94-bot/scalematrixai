// Shared by /training/week-N, its submission form and POST /api/training/submissions.

export const MAX_WEEK = 24;
export const SUBMISSION_LIMITS = {
  email: 200,
  body: 5000,
  links: 5,
  link: 500,
};
// A student can correct a submission by sending another; this stops one address flooding a week.
export const MAX_SUBMISSIONS_PER_WEEK = 10;

export const weekPath = (week) => `/training/week-${week}`;

// "week-3" -> 3. Anything else (including "week-03" or "week-99") -> null.
export function weekFromSlug(slug) {
  const match = /^week-([1-9]\d?)$/.exec(typeof slug === "string" ? slug : "");
  const week = match ? Number(match[1]) : 0;
  return week >= 1 && week <= MAX_WEEK ? week : null;
}

// The 11-character video id of a YouTube watch, share, live, shorts or embed link, or null.
export function youtubeId(value) {
  let url;
  try {
    url = new URL(String(value).trim());
  } catch {
    return null;
  }
  if (!["http:", "https:"].includes(url.protocol)) return null;
  const host = url.hostname.replace(/^(www|m|music)\./, "");
  let id = "";
  if (host === "youtu.be") id = url.pathname.slice(1).split("/")[0];
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    if (url.pathname === "/watch") id = url.searchParams.get("v") || "";
    else
      id = /^\/(?:embed|live|shorts|v)\/([^/]+)/.exec(url.pathname)?.[1] || "";
  }
  return /^[\w-]{11}$/.test(id) ? id : null;
}

const emailPattern = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;
const text = (value) => (typeof value === "string" ? value.trim() : "");

function cleanLink(value) {
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) &&
      url.hostname.includes(".")
      ? url.href
      : null;
  } catch {
    return null;
  }
}

// Returns { submission } ready to store, or { error } with a message for the student.
export function parseSubmission(data) {
  if (!data || typeof data !== "object")
    return { error: "Invalid submission." };
  const week = Number.isInteger(data.week)
    ? data.week
    : Number(text(data.week));
  if (!Number.isInteger(week) || week < 1 || week > MAX_WEEK)
    return { error: "Invalid submission." };
  const email = text(data.email).toLowerCase();
  if (!email) return { error: "Enter the email address you registered with." };
  if (email.length > SUBMISSION_LIMITS.email || !emailPattern.test(email))
    return { error: "Please check your email address." };
  const body = text(data.body);
  if (body.length > SUBMISSION_LIMITS.body)
    return {
      error: `Your answer is too long. Keep it under ${SUBMISSION_LIMITS.body} characters, or put the rest in a document and add its link.`,
    };
  const typed = (Array.isArray(data.links) ? data.links : [])
    .map(text)
    .filter(Boolean);
  if (typed.length > SUBMISSION_LIMITS.links)
    return { error: `Add at most ${SUBMISSION_LIMITS.links} links.` };
  const links = [];
  for (const link of typed) {
    const clean = link.length <= SUBMISSION_LIMITS.link && cleanLink(link);
    if (!clean)
      return {
        error: `“${link.slice(0, 60)}” is not a link we can open. Paste the full address, starting with https://`,
      };
    if (!links.includes(clean)) links.push(clean);
  }
  if (!body && !links.length)
    return { error: "Write your answer or add at least one link." };
  return { submission: { week, email, body, links } };
}
