"use client";

import { useEffect, useState } from "react";
import { REGISTER_PATH } from "../lib/training.js";
import { SUBMISSION_LIMITS, parseSubmission } from "../lib/training-weeks.js";

const EMAIL_KEY = "sm-training-email";

export default function TrainingSubmitForm({ week }) {
  const [email, setEmail] = useState("");
  const [body, setBody] = useState("");
  const [links, setLinks] = useState([""]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [unregistered, setUnregistered] = useState(false);
  const [done, setDone] = useState(null);

  // Remembered on this device only, so a student types it once across the weeks.
  useEffect(() => {
    try {
      setEmail(window.localStorage.getItem(EMAIL_KEY) || "");
    } catch {}
  }, []);

  const setLink = (index, value) =>
    setLinks(links.map((link, i) => (i === index ? value : link)));

  async function submit(event) {
    event.preventDefault();
    const data = {
      week,
      email,
      body,
      links,
      website: new FormData(event.currentTarget).get("website"),
    };
    const checked = parseSubmission(data);
    setUnregistered(false);
    if (checked.error) return setError(checked.error);
    setError("");
    setPending(true);
    try {
      const response = await fetch("/api/training/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.success) {
        setError(
          result.error || "We couldn’t save your submission. Try again.",
        );
        setUnregistered(Boolean(result.unregistered));
      } else {
        try {
          window.localStorage.setItem(EMAIL_KEY, checked.submission.email);
        } catch {}
        setDone({ ...result, links: checked.submission.links.length });
      }
    } catch {
      setError("We couldn’t reach the server. Check your connection.");
    } finally {
      setPending(false);
    }
  }

  if (done) {
    return (
      <div className="tr-form tr-done" role="status">
        <span className="tr-check" aria-hidden="true">
          ✓
        </span>
        <h2>{done.name ? `Submitted, ${done.name}.` : "Submitted."}</h2>
        <p>
          Your Week {week} work is in
          {done.links > 0 &&
            ` with ${done.links} link${done.links === 1 ? "" : "s"}`}
          .{" "}
          {done.resubmission
            ? "It was added to what you sent earlier; we review your latest one."
            : "You can send an updated version from this page if you improve it."}
        </p>
        <p>
          Check that anyone with your links can open them. A private Google
          Drive or Loom link can’t be reviewed.
        </p>
        <button
          type="button"
          className="tr-ghost"
          onClick={() => {
            setDone(null);
            setBody("");
            setLinks([""]);
          }}
        >
          Submit an updated version
        </button>
      </div>
    );
  }

  return (
    <form className="tr-form" onSubmit={submit} noValidate>
      <label>
        Email you registered with
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          maxLength={SUBMISSION_LIMITS.email}
          autoComplete="email"
          placeholder="you@example.com"
          required
        />
      </label>
      <label>
        Your answer or notes <small>Optional if you add a link</small>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={6}
          maxLength={SUBMISSION_LIMITS.body}
          placeholder="Write your answer, or tell us what you built and how it works."
        ></textarea>
      </label>
      <fieldset>
        <legend>
          Links <small>Screen recording, project, document or repo</small>
        </legend>
        {links.map((link, index) => (
          <input
            key={index}
            type="url"
            inputMode="url"
            value={link}
            onChange={(e) => setLink(index, e.target.value)}
            maxLength={SUBMISSION_LIMITS.link}
            aria-label={`Link ${index + 1}`}
            placeholder="https://www.loom.com/share/…"
          />
        ))}
        {links.length < SUBMISSION_LIMITS.links && (
          <button
            type="button"
            className="tr-addlink"
            onClick={() => setLinks([...links, ""])}
          >
            + Add another link
          </button>
        )}
        <small className="tr-fieldnote">
          For a screen recording, upload it to Loom, Google Drive or YouTube
          (unlisted) and paste the link. Set sharing to “anyone with the link”.
        </small>
      </fieldset>
      <label className="tr-trap" aria-hidden="true">
        Website
        <input name="website" tabIndex={-1} autoComplete="off" />
      </label>
      <p className="tr-formerror" role="alert">
        {error}{" "}
        {unregistered && <a href={REGISTER_PATH}>Register for the class →</a>}
      </p>
      <button className="button primary" type="submit" disabled={pending}>
        {pending ? "Submitting…" : `Submit Week ${week} work`}
        <span>→</span>
      </button>
    </form>
  );
}
