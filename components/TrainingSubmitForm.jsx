"use client";

import { useEffect, useState } from "react";
import { REGISTER_PATH, REGISTRATION_OPEN } from "../lib/training.js";
import {
  SUBMISSION_LIMITS,
  parseIdentity,
  parseSubmission,
} from "../lib/training-weeks.js";

const EMAIL_KEY = "sm-training-email";

function remember(email) {
  try {
    window.localStorage.setItem(EMAIL_KEY, email);
  } catch {}
}

// One question written on the dashboard: its wording, an optional picture, and the right kind of answer box.
function Question({ question, value, onChange }) {
  const { id, type, label, help, image, required } = question;
  const options = Array.isArray(question.options) ? question.options : [];
  const heading = (
    <>
      {label} {!required && <small>Optional</small>}
    </>
  );
  const extras = (
    <>
      {help && <span className="tr-qhelp">{help}</span>}
      {image && (
        <a href={image} target="_blank" rel="noopener noreferrer">
          <img className="tr-qimage" src={image} alt="" loading="lazy" />
        </a>
      )}
    </>
  );

  if (type === "choice" || type === "checkboxes") {
    const many = type === "checkboxes";
    const ticked = many ? (Array.isArray(value) ? value : []) : value;
    return (
      <fieldset>
        <legend>{heading}</legend>
        {extras}
        {options.map((option) => (
          <label key={option} className="tr-choice">
            <input
              type={many ? "checkbox" : "radio"}
              name={`q-${id}`}
              value={option}
              checked={many ? ticked.includes(option) : ticked === option}
              onChange={(e) =>
                onChange(
                  many
                    ? e.target.checked
                      ? [...ticked, option]
                      : ticked.filter((item) => item !== option)
                    : option,
                )
              }
            />
            <span>{option}</span>
          </label>
        ))}
      </fieldset>
    );
  }
  const shared = {
    value: value || "",
    onChange: (e) => onChange(e.target.value),
    required,
  };
  return (
    <label>
      {heading}
      {extras}
      {type === "long" ? (
        <textarea {...shared} rows={5} maxLength={5000}></textarea>
      ) : type === "dropdown" ? (
        <select {...shared}>
          <option value="">Choose…</option>
          {options.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
      ) : type === "link" ? (
        <input
          {...shared}
          type="url"
          inputMode="url"
          maxLength={SUBMISSION_LIMITS.link}
          placeholder="https://"
        />
      ) : (
        <input {...shared} maxLength={300} />
      )}
    </label>
  );
}

export default function TrainingSubmitForm({ week, questions = [] }) {
  const [email, setEmail] = useState("");
  const [saved, setSaved] = useState(false);
  const [body, setBody] = useState("");
  const [links, setLinks] = useState([""]);
  const [linkedin, setLinkedin] = useState("");
  const [answers, setAnswers] = useState({});
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [unregistered, setUnregistered] = useState(false);
  const [done, setDone] = useState(null);
  const custom = questions.length > 0;

  // The email is kept on this device only, so a student types it once across the weeks.
  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(EMAIL_KEY) || "";
      setEmail(stored);
      setSaved(Boolean(stored));
    } catch {}
  }, []);

  function keepEmail() {
    const checked = parseIdentity({ week, email });
    if (checked.error) return;
    remember(checked.email);
    setSaved(true);
  }
  function forgetEmail() {
    try {
      window.localStorage.removeItem(EMAIL_KEY);
    } catch {}
    setEmail("");
    setSaved(false);
  }

  const setLink = (index, value) =>
    setLinks(links.map((link, i) => (i === index ? value : link)));
  const removeLink = (index) =>
    setLinks(links.length > 1 ? links.filter((_, i) => i !== index) : [""]);

  async function submit(event) {
    event.preventDefault();
    const data = {
      week,
      email,
      body: custom ? "" : body,
      links: custom ? [] : links,
      linkedin,
      answers,
      website: new FormData(event.currentTarget).get("website"),
    };
    const checked = parseSubmission(data, questions);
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
        remember(checked.submission.email);
        setSaved(true);
        setDone(result);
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
          Your Week {week} work is in.{" "}
          {done.resubmission
            ? "It was added to what you sent earlier; we mark your latest one."
            : "You can send an updated version from this page if you improve it."}
        </p>
        <p>
          Your score will be emailed to you once it has been marked. Check that
          anyone with your links can open them: a private Google Drive or Loom
          link can’t be marked.
        </p>
        <button
          type="button"
          className="tr-ghost"
          onClick={() => {
            setDone(null);
            setBody("");
            setLinks([""]);
            setLinkedin("");
            setAnswers({});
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
          onChange={(e) => {
            setEmail(e.target.value);
            setSaved(false);
          }}
          onBlur={keepEmail}
          maxLength={SUBMISSION_LIMITS.email}
          autoComplete="email"
          placeholder="you@example.com"
          required
        />
        {saved && (
          <span className="tr-qhelp">
            Saved on this device for next time.{" "}
            <button type="button" className="tr-inline" onClick={forgetEmail}>
              Use a different email
            </button>
          </span>
        )}
      </label>

      {questions.map((question) => (
        <Question
          key={question.id}
          question={question}
          value={answers[question.id]}
          onChange={(value) => setAnswers({ ...answers, [question.id]: value })}
        />
      ))}

      {!custom && (
        <>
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
              <div className="tr-linkrow" key={index}>
                <input
                  type="url"
                  inputMode="url"
                  value={link}
                  onChange={(e) => setLink(index, e.target.value)}
                  maxLength={SUBMISSION_LIMITS.link}
                  aria-label={`Link ${index + 1}`}
                  placeholder="https://www.loom.com/share/…"
                />
                {(links.length > 1 || link) && (
                  <button
                    type="button"
                    className="tr-remove"
                    onClick={() => removeLink(index)}
                    aria-label={`Delete link ${index + 1}`}
                    title="Delete this link"
                  >
                    ×
                  </button>
                )}
              </div>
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
              (unlisted) and paste the link. Set sharing to “anyone with the
              link”.
            </small>
          </fieldset>
        </>
      )}

      <label>
        Link to your LinkedIn post
        <span className="tr-qhelp">
          Every assignment comes with a LinkedIn post about what you learned
          this week. Publish it, choose “Copy link to post”, and paste it here.
        </span>
        <input
          type="url"
          inputMode="url"
          value={linkedin}
          onChange={(e) => setLinkedin(e.target.value)}
          maxLength={SUBMISSION_LIMITS.link}
          placeholder="https://www.linkedin.com/posts/…"
          required
        />
      </label>

      <label className="tr-trap" aria-hidden="true">
        Website
        <input name="website" tabIndex={-1} autoComplete="off" />
      </label>
      <p className="tr-formerror" role="alert">
        {error}{" "}
        {unregistered &&
          (REGISTRATION_OPEN ? (
            <a href={REGISTER_PATH}>Register for the class →</a>
          ) : (
            <span>(Registration for this class has closed)</span>
          ))}
      </p>
      <button className="button primary" type="submit" disabled={pending}>
        {pending ? "Submitting…" : `Submit Week ${week} work`}
        <span>→</span>
      </button>
    </form>
  );
}
