import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { isApplicationOriginAllowed } from "../../../../lib/application-origin.js";
import { parseRegistration } from "../../../../lib/training-registration.js";
import {
  COMMUNITY_URL,
  REGISTRATION_OPEN,
  START_DATE,
  TRAINING_TITLE,
} from "../../../../lib/training.js";

export function isRegistrationOpen() {
  if (process.env.REGISTRATION_OPEN !== undefined) {
    return process.env.REGISTRATION_OPEN === "false";
  }
  return REGISTRATION_OPEN;
}

const TABLE = "sm_training_registrations";
const SCHEDULE_FILE = "ScaleMatrix_AI_Student_Schedule.pdf";

// The class schedule PDF attached to every confirmation email, as base64.
async function scheduleAttachment() {
  try {
    const file = await readFile(
      path.join(process.cwd(), "assets", "training", SCHEDULE_FILE),
    );
    return [{ filename: SCHEDULE_FILE, content: file.toString("base64") }];
  } catch {
    return [];
  }
}

function supabase(path, { method, body, prefer }) {
  const url = process.env.SUPABASE_URL?.trim().replace(/\/+$/, "");
  const key = process.env.SUPABASE_SECRET_KEY?.trim();
  if (!url || !key) return null;
  const headers = { apikey: key, "Content-Type": "application/json" };
  // New sb_secret_ keys authenticate through apikey. Legacy JWT keys also use Bearer.
  if (!key.startsWith("sb_secret_")) headers.Authorization = `Bearer ${key}`;
  if (prefer) headers.Prefer = prefer;
  return fetch(`${url}/rest/v1/${path}`, {
    method,
    headers,
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
}

const escapeHtml = (value) =>
  value.replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ],
  );

function confirmationEmail(name, hasSchedule) {
  const first = name.split(/\s+/)[0];
  const scheduleLine = hasSchedule
    ? "Your class schedule is attached to this email as a PDF."
    : "We will email your class schedule before then.";
  const text = [
    `Hi ${first},`,
    "",
    `You have successfully registered for the ${TRAINING_TITLE}.`,
    "",
    `Classes start on ${START_DATE}. ${scheduleLine} Joining details will be sent to this address, so keep an eye on your inbox (and your spam folder, just in case).`,
    "",
    "What to do next:",
    `1. If you have not already done so, join the WhatsApp community: ${COMMUNITY_URL}`,
    "2. Set aside 4–6 hours a day for lessons, live sessions and your weekly project.",
    "3. Reply to this email if you have any questions.",
    "",
    "See you in class,",
    "ScaleMatrix AI",
  ].join("\n");
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6;color:#15123a;max-width:560px">
<p>Hi ${escapeHtml(first)},</p>
<p><strong>You have successfully registered for the ${escapeHtml(TRAINING_TITLE)}.</strong></p>
<p>Classes start on <strong>${escapeHtml(START_DATE)}</strong>. ${scheduleLine} Joining details will be sent to this address, so keep an eye on your inbox (and your spam folder, just in case).</p>
<p>What to do next:</p>
<ol>
<li>If you have not already done so, <a href="${escapeHtml(COMMUNITY_URL)}" style="color:#5b4be6">join the WhatsApp community</a>.</li>
<li>Set aside 4–6 hours a day for lessons, live sessions and your weekly project.</li>
<li>Reply to this email if you have any questions.</li>
</ol>
<p>See you in class,<br>ScaleMatrix AI</p>
</div>`;
  return { text, html };
}

// Hosting dashboards keep quotes typed around a value; .env files strip them. Accept both.
const env = (name) =>
  process.env[name]
    ?.trim()
    .replace(/^(["'])(.*)\1$/, "$2")
    .trim() || "";

// Resolves true only when Resend accepts the confirmation email.
// Failures are logged for the site owner; the student never sees provider details.
async function sendConfirmation({ name, email }) {
  const key = env("RESEND_API_KEY");
  if (!key) {
    console.error("Training confirmation not sent: RESEND_API_KEY is not set.");
    return false;
  }
  const from =
    env("TRAINING_FROM_EMAIL") ||
    env("RESEND_FROM_EMAIL") ||
    "ScaleMatrix AI <applications@scalematrixai.com>";
  const replyTo = env("APPLICATION_TO_EMAIL") || "stephen@scalematrixai.com";
  const attachments = await scheduleAttachment();
  // A student who resubmits the same details within the hour gets one email, not several.
  const digest = createHash("sha256")
    .update(JSON.stringify([email, name, attachments.length]))
    .digest("hex");
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        "Idempotency-Key": `training-${digest}-${Math.floor(Date.now() / 3600000)}`,
      },
      body: JSON.stringify({
        from,
        to: [email],
        reply_to: replyTo,
        subject: `You’re registered: ${TRAINING_TITLE}`,
        ...confirmationEmail(name, attachments.length > 0),
        ...(attachments.length ? { attachments } : {}),
      }),
      signal: AbortSignal.timeout(30000),
    });
    if (!response.ok) {
      console.error(
        `Training confirmation not sent: Resend answered ${response.status}.`,
        (await response.text()).slice(0, 500),
      );
      return false;
    }
    return Boolean((await response.json()).id);
  } catch (error) {
    console.error(
      "Training confirmation not sent: could not reach Resend.",
      error?.name,
    );
    return false;
  }
}

export async function POST(request) {
  if (!isApplicationOriginAllowed(request)) {
    return Response.json(
      { error: "Please register from the ScaleMatrix AI website." },
      { status: 403 },
    );
  }
  if (!isRegistrationOpen()) {
    return Response.json(
      { error: "Registration for this cohort has closed." },
      { status: 403 },
    );
  }
  let data;
  try {
    const body = await request.text();
    if (body.length > 10000)
      return Response.json(
        { error: "Registration is too large." },
        { status: 413 },
      );
    data = JSON.parse(body);
  } catch {
    return Response.json({ error: "Invalid registration." }, { status: 400 });
  }
  // Hidden field real students never fill in. Bots get a quiet success and nothing is stored.
  if (data && typeof data.website === "string" && data.website.trim())
    return Response.json({ success: true, emailSent: true });

  const { registration, error } = parseRegistration(data);
  if (error) return Response.json({ error }, { status: 400 });

  const unavailable = Response.json(
    {
      error: "Registration is temporarily unavailable. Please try again later.",
    },
    { status: 503 },
  );
  const failed = Response.json(
    { error: "We couldn’t save your registration. Please try again." },
    { status: 502 },
  );
  try {
    // Registering again with the same email updates the existing row.
    const saved = supabase(`${TABLE}?on_conflict=email`, {
      method: "POST",
      body: { ...registration, updated_at: new Date().toISOString() },
      prefer: "resolution=merge-duplicates,return=minimal",
    });
    if (!saved) return unavailable;
    if (!(await saved).ok) return failed;
  } catch {
    return failed;
  }

  const emailSent = await sendConfirmation(registration);
  if (emailSent) {
    try {
      await supabase(
        `${TABLE}?email=eq.${encodeURIComponent(registration.email)}`,
        {
          method: "PATCH",
          body: { confirmation_sent_at: new Date().toISOString() },
          prefer: "return=minimal",
        },
      );
    } catch {
      // The registration and the email both went through; only the timestamp is missing.
    }
  }
  return Response.json({ success: true, emailSent });
}
