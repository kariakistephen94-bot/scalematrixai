// Shared by /training/week-N, its submission form and POST /api/training/submissions.

export const MAX_WEEK = 24;
export const SUBMISSION_LIMITS = {
  email: 200,
  body: 5000,
  links: 5,
  link: 500,
  // The whole request, as sent. Week 2 alone has 20 long questions of up to 5000 characters each,
  // and JSON escaping (line breaks, quotes) can double that, so this is far above a single answer.
  request: 500000,
};
// A student can correct a submission by sending another; this stops one address flooding a week.
// The limit is counted for each assignment of the week on its own.
export const MAX_SUBMISSIONS_PER_WEEK = 10;
// A week has Assignment 1 and can have more, up to this many.
export const MAX_ASSIGNMENTS = 6;

// Every assignment of a week row, in order: [{ no, title, assignment, questions, max_score }].
// Assignment 1 is the week's own columns; the rest come from extra_assignments.
export function weekAssignments(week) {
  const list = (value) => (Array.isArray(value) ? value : []);
  const extras = list(week?.extra_assignments)
    .filter((extra) => extra && typeof extra === "object")
    .slice(0, MAX_ASSIGNMENTS - 1);
  return [week || {}, ...extras].map((item, index) => ({
    no: index + 1,
    title: index && typeof item.title === "string" ? item.title : "",
    assignment: typeof item.assignment === "string" ? item.assignment : "",
    questions: list(item.questions),
    max_score: item.max_score || 100,
  }));
}

export const weekPath = (week) => `/training/week-${week}`;

// Assignment 1 keeps the key drafts were saved under before a week could have several.
export const draftStorageKey = (week, email, assignment = 1) =>
  `sm-training-draft:w${Number(week) || 0}${assignment > 1 ? `a${Number(assignment)}` : ""}:${text(email).toLowerCase()}`;

export function normalizeDraft(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const body =
    typeof raw.body === "string"
      ? raw.body.slice(0, SUBMISSION_LIMITS.body)
      : "";
  const rawLinks = Array.isArray(raw.links)
    ? raw.links
        .filter((link) => typeof link === "string")
        .map((link) => link.slice(0, SUBMISSION_LIMITS.link))
        .slice(0, SUBMISSION_LIMITS.links)
    : [];
  const links = rawLinks.length ? rawLinks : [""];
  const linkedin =
    typeof raw.linkedin === "string"
      ? raw.linkedin.slice(0, SUBMISSION_LIMITS.link)
      : "";
  const answers = {};
  if (
    raw.answers &&
    typeof raw.answers === "object" &&
    !Array.isArray(raw.answers)
  ) {
    for (const [key, value] of Object.entries(raw.answers)) {
      if (typeof value === "string") answers[key] = value;
      else if (Array.isArray(value)) {
        const items = value.filter((item) => typeof item === "string");
        if (items.length) answers[key] = items;
      }
    }
  }
  return { body, links, linkedin, answers };
}

export function hasDraftContent(draft) {
  if (!draft) return false;
  if (text(draft.body) || text(draft.linkedin)) return true;
  if (Array.isArray(draft.links) && draft.links.some((link) => text(link)))
    return true;
  return Object.values(draft.answers || {}).some((value) =>
    Array.isArray(value) ? value.length > 0 : Boolean(text(value)),
  );
}

const defaultStorage = () => {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
};

export function readDraft(key, storage = defaultStorage()) {
  if (!key || !storage) return null;
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    const draft = normalizeDraft(JSON.parse(raw));
    return hasDraftContent(draft) ? draft : null;
  } catch {
    return null;
  }
}

export function writeDraft(key, draft, storage = defaultStorage()) {
  if (!key || !storage) return;
  try {
    const clean = normalizeDraft(draft);
    if (hasDraftContent(clean)) storage.setItem(key, JSON.stringify(clean));
    else storage.removeItem(key);
  } catch {}
}

export function clearDraft(key, storage = defaultStorage()) {
  if (!key || !storage) return;
  try {
    storage.removeItem(key);
  } catch {}
}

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

// The http(s) address in what a student pasted, cleaned, or null.
// Phones and apps often copy invisible characters (zero-width spaces, direction marks) or a
// line of text along with a link, so those are dropped, as is a full stop or quote after it.
function cleanLink(value) {
  const pasted = String(value ?? "").replace(/\p{Cf}/gu, "");
  let link = /https?:\/\/\S+/i.exec(pasted)?.[0];
  if (!link) return null;
  link = link.replace(/[.,;:!?'"”’»]+$/, "");
  if (link.endsWith(")") && !link.includes("(")) link = link.slice(0, -1);
  try {
    const url = new URL(link);
    return ["http:", "https:"].includes(url.protocol) &&
      url.hostname.includes(".")
      ? url.href
      : null;
  } catch {
    return null;
  }
}

export const QUESTION_TYPES = [
  "short",
  "long",
  "choice",
  "checkboxes",
  "dropdown",
  "link",
];
export const ANSWER_LIMITS = { short: 300, long: 5000, link: 500 };

// A link to a LinkedIn post, cleaned, or null.
export function linkedInUrl(value) {
  const pasted = text(value);
  const clean = pasted.length <= SUBMISSION_LIMITS.link && cleanLink(pasted);
  if (!clean) return null;
  const host = new URL(clean).hostname.toLowerCase();
  return host === "lnkd.in" ||
    host === "linkedin.com" ||
    host.endsWith(".linkedin.com")
    ? clean
    : null;
}

// The week number, assignment number and email of a submission, before its answers are checked.
export function parseIdentity(data) {
  if (!data || typeof data !== "object")
    return { error: "Invalid submission." };
  const week = Number.isInteger(data.week)
    ? data.week
    : Number(text(data.week));
  if (!Number.isInteger(week) || week < 1 || week > MAX_WEEK)
    return { error: "Invalid submission." };
  const assignment =
    data.assignment === undefined || data.assignment === null
      ? 1
      : Number.isInteger(data.assignment)
        ? data.assignment
        : Number(text(data.assignment));
  if (
    !Number.isInteger(assignment) ||
    assignment < 1 ||
    assignment > MAX_ASSIGNMENTS
  )
    return { error: "Invalid submission." };
  const email = text(data.email).toLowerCase();
  if (!email) return { error: "Enter the email address you registered with." };
  if (email.length > SUBMISSION_LIMITS.email || !emailPattern.test(email))
    return { error: "Please check your email address." };
  return { week, assignment, email };
}

// The most characters an answer to a question of this type can have.
export const answerLimit = (type) => ANSWER_LIMITS[type] || ANSWER_LIMITS.short;

// Checks a student's answers against the week's questions.
// Returns { answers: [{ id, label, type, value }] } (unanswered optional questions left out),
// or { error, field } where field is `answer:<question id>`, so the form can mark that question.
export function parseAnswers(questions, raw) {
  const given = raw && typeof raw === "object" ? raw : {};
  const answers = [];
  for (const question of Array.isArray(questions) ? questions : []) {
    const { id, type, label, required } = question;
    const options = Array.isArray(question.options) ? question.options : [];
    const name = `“${String(label).slice(0, 80)}”`;
    const fail = (error) => ({ error, field: `answer:${id}` });
    let value;
    if (type === "checkboxes") {
      const ticked = Array.isArray(given[id]) ? given[id] : [];
      value = options.filter((option) => ticked.includes(option));
      if (ticked.some((item) => !options.includes(item)))
        return fail(`Pick from the listed options for ${name}.`);
      if (!value.length) value = "";
    } else value = text(given[id]);
    if (!value) {
      if (required) return fail(`Please answer ${name}.`);
      continue;
    }
    if ((type === "choice" || type === "dropdown") && !options.includes(value))
      return fail(`Pick one of the listed options for ${name}.`);
    const limit = answerLimit(type);
    if (typeof value === "string" && value.length > limit)
      return fail(
        `This answer is too long: ${value.length} characters. Keep it to ${limit} or fewer.`,
      );
    // Checked after the length, on what the student pasted: cleaning can lengthen a link a little.
    if (type === "link") {
      value = cleanLink(value);
      if (!value)
        return fail(
          `The link for ${name} is not one we can open. Paste the full address, starting with https://`,
        );
    }
    answers.push({ id, label, type, value });
  }
  return { answers };
}

// Students who cannot use LinkedIn (account restricted), so the post link is optional for them.
// If they do paste one, it is still checked.
const LINKEDIN_OPTIONAL = new Set(["suhaymahnavid@gmail.com"]);
export function linkedInOptional(email) {
  return LINKEDIN_OPTIONAL.has(
    String(email || "")
      .trim()
      .toLowerCase(),
  );
}

// Returns { submission } ready to store, or { error, field } with a message for the student.
// `field` names the box the error is about, so the form can mark it: "body", "links", "link:<index>",
// "linkedin" or "answer:<question id>". Errors about the submission as a whole have none.
// `questions` are the assignment's own questions. One without any uses the general answer box and links.
// The LinkedIn post is about the week, so only Assignment 1 asks for it.
export function parseSubmission(data, questions = []) {
  const identity = parseIdentity(data);
  if (identity.error) return identity;
  const { week, assignment, email } = identity;
  const body = text(data.body);
  if (body.length > SUBMISSION_LIMITS.body)
    return {
      error: `Your answer is too long: ${body.length} characters. Keep it to ${SUBMISSION_LIMITS.body} or fewer, or put the rest in a document and add its link.`,
      field: "body",
    };
  // Kept with their place in the form, so an error can point at the right box.
  const typed = (Array.isArray(data.links) ? data.links : [])
    .map((link, index) => ({ link: text(link), index }))
    .filter(({ link }) => link);
  if (typed.length > SUBMISSION_LIMITS.links)
    return {
      error: `Add at most ${SUBMISSION_LIMITS.links} links.`,
      field: "links",
    };
  const links = [];
  for (const { link, index } of typed) {
    const clean = link.length <= SUBMISSION_LIMITS.link && cleanLink(link);
    if (!clean)
      return {
        error: `“${link.slice(0, 60)}” is not a link we can open. Paste the full address, starting with https://`,
        field: `link:${index}`,
      };
    if (!links.includes(clean)) links.push(clean);
  }
  const checked = parseAnswers(questions, data.answers);
  if (checked.error) return checked;
  if (!questions.length && !body && !links.length)
    return {
      error: "Write your answer or add at least one link.",
      field: "body",
    };
  const askLinkedIn =
    assignment === 1 && !(linkedInOptional(email) && !text(data.linkedin));
  if (askLinkedIn && !text(data.linkedin))
    return {
      error:
        "Add the link to your LinkedIn post about what you learned this week.",
      field: "linkedin",
    };
  const linkedin_url = askLinkedIn ? linkedInUrl(data.linkedin) : "";
  if (askLinkedIn && !linkedin_url)
    return {
      error:
        "That is not a LinkedIn link. Open your post on LinkedIn, choose “Copy link to post”, and paste it here.",
      field: "linkedin",
    };
  return {
    submission: {
      week,
      assignment,
      email,
      body,
      links,
      linkedin_url,
      answers: checked.answers,
    },
  };
}
