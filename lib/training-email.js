// Server-only: emails to class students through Resend. The registration confirmation has its
// own sender in app/api/training/registrations/route.js; this one sends password reset links.
import { TRAINING_TITLE } from "./training.js";

// Hosting dashboards keep quotes typed around a value; .env files strip them. Accept both.
const env = (name) =>
  process.env[name]
    ?.trim()
    .replace(/^(["'])(.*)\1$/, "$2")
    .trim() || "";

export const escapeHtml = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ],
  );

// Resolves true only when Resend accepts the email. Failures are logged for the site owner.
async function send({ to, subject, text, html, what }) {
  const key = env("RESEND_API_KEY");
  if (!key) {
    console.error(`${what} not sent: RESEND_API_KEY is not set.`);
    return false;
  }
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from:
          env("TRAINING_FROM_EMAIL") ||
          env("RESEND_FROM_EMAIL") ||
          "ScaleMatrix AI <applications@scalematrixai.com>",
        to: [to],
        reply_to: env("APPLICATION_TO_EMAIL") || "stephen@scalematrixai.com",
        subject,
        text,
        html,
      }),
      signal: AbortSignal.timeout(30000),
    });
    if (!response.ok) {
      console.error(
        `${what} not sent: Resend answered ${response.status}.`,
        (await response.text()).slice(0, 500),
      );
      return false;
    }
    return Boolean((await response.json()).id);
  } catch (error) {
    console.error(`${what} not sent: could not reach Resend.`, error?.name);
    return false;
  }
}

export function sendPasswordReset({ name, email, link }) {
  const first = String(name || "").split(/\s+/)[0] || "there";
  const text = [
    `Hi ${first},`,
    "",
    `Someone (hopefully you) asked to reset the password for your ${TRAINING_TITLE} login.`,
    "",
    `Set a new password here: ${link}`,
    "",
    "The link works once and expires in 1 hour.",
    "If you didn’t ask for this, ignore this email. Your password stays the same.",
    "",
    "ScaleMatrix AI",
  ].join("\n");
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6;color:#15123a;max-width:560px">
<p>Hi ${escapeHtml(first)},</p>
<p>Someone (hopefully you) asked to reset the password for your ${escapeHtml(TRAINING_TITLE)} login.</p>
<p><a href="${escapeHtml(link)}" style="display:inline-block;padding:12px 22px;border-radius:99px;background:#5b4be6;color:#fff;text-decoration:none;font-weight:600">Set a new password</a></p>
<p style="font-size:14px;color:#55526e">Or paste this link into your browser:<br>${escapeHtml(link)}</p>
<p>The link works once and expires in 1 hour. If you didn’t ask for this, ignore this email. Your password stays the same.</p>
<p>ScaleMatrix AI</p>
</div>`;
  return send({
    to: email,
    subject: "Reset your class password",
    text,
    html,
    what: "Password reset email",
  });
}
