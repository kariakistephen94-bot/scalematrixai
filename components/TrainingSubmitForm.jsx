"use client";

import { useEffect, useRef, useState } from "react";
import { LOGIN_PATH } from "../lib/training-login.js";
import {
  SUBMISSION_LIMITS,
  answerLimit,
  clearDraft,
  draftStorageKey,
  hasDraftContent,
  linkedInOptional,
  parseSubmission,
  readDraft,
  weekPath,
  writeDraft,
} from "../lib/training-weeks.js";

// How much of a box's limit is used, shown under it. Turns red near the limit and past it.
function Counter({ value, limit }) {
  const used = String(value || "").length;
  const state = used > limit ? " over" : used > limit * 0.9 ? " near" : "";
  return (
    <span className={`tr-count${state}`}>
      {used.toLocaleString()} / {limit.toLocaleString()} characters
    </span>
  );
}

// The message under a box the last submit attempt found a problem with.
function FieldError({ id, message }) {
  return message ? (
    <span className="tr-fielderror" id={id}>
      {message}
    </span>
  ) : null;
}

// Props that mark a box as the one with the error, for screen readers too.
const invalidProps = (message, errorId) =>
  message
    ? {
        "aria-invalid": true,
        "aria-describedby": errorId,
        className: "tr-invalid",
      }
    : {};

// One question written on the dashboard: its wording, an optional picture, and the right kind of answer box.
// `error` is the message for this question from the last submit attempt, if any.
function Question({ question, value, onChange, error }) {
  const { id, type, label, help, image, required } = question;
  const field = `answer:${id}`;
  const errorId = `err-${id}`;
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
      <fieldset
        data-field={field}
        className={error ? "tr-invalid-group" : undefined}
        aria-describedby={error ? errorId : undefined}
      >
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
        <FieldError id={errorId} message={error} />
      </fieldset>
    );
  }
  const limit = answerLimit(type);
  const shared = {
    value: value || "",
    onChange: (e) => onChange(e.target.value),
    required,
    ...invalidProps(error, errorId),
  };
  return (
    <label data-field={field}>
      {heading}
      {extras}
      {type === "long" ? (
        <textarea {...shared} rows={5} maxLength={limit}></textarea>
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
          maxLength={limit}
          placeholder="https://"
        />
      ) : (
        <input {...shared} maxLength={limit} />
      )}
      <FieldError id={errorId} message={error} />
      {(type === "long" || type === "short") && (
        <Counter value={value} limit={limit} />
      )}
    </label>
  );
}

// `email` is the logged-in student's; the server takes it from the login, not from this form.
// `assignment` is which of the week's assignments this form is for; `several` is true when the week has more than one.
export default function TrainingSubmitForm({
  week,
  email,
  questions = [],
  assignment = 1,
  several = false,
}) {
  const [body, setBody] = useState("");
  const [links, setLinks] = useState([""]);
  const [linkedin, setLinkedin] = useState("");
  const [answers, setAnswers] = useState({});
  const [hydratedKey, setHydratedKey] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  // The box the error is about ("answer:<id>", "body", "link:<index>", "linkedin"), or "" for the whole form.
  const [errorField, setErrorField] = useState("");
  const formRef = useRef(null);
  const [loggedOut, setLoggedOut] = useState(false);
  const [done, setDone] = useState(null);
  const custom = questions.length > 0;
  const storageKey = draftStorageKey(week, email, assignment);
  const work = several
    ? `Week ${week} Assignment ${assignment}`
    : `Week ${week} work`;
  const hasDraft = hasDraftContent({ body, links, linkedin, answers });

  useEffect(() => {
    const saved = readDraft(storageKey);
    if (saved) {
      setBody(saved.body);
      setLinks(saved.links);
      setLinkedin(saved.linkedin);
      setAnswers(saved.answers);
    } else {
      setBody("");
      setLinks([""]);
      setLinkedin("");
      setAnswers({});
    }
    setHydratedKey(storageKey);
  }, [storageKey]);

  useEffect(() => {
    if (hydratedKey !== storageKey || done) return;
    writeDraft(storageKey, { body, links, linkedin, answers });
  }, [hydratedKey, storageKey, body, links, linkedin, answers, done]);

  // Takes the student to the box with the error, so they don't have to hunt for it among many questions.
  useEffect(() => {
    if (!errorField) return;
    const box = formRef.current?.querySelector(
      `[data-field="${CSS.escape(errorField)}"]`,
    );
    if (!box) return;
    box.scrollIntoView({ behavior: "smooth", block: "center" });
    box
      .querySelector("input, textarea, select")
      ?.focus({ preventScroll: true });
  }, [errorField, error]);

  function showError(message, field = "") {
    setError(message);
    setErrorField(field);
  }
  // Editing the marked box takes its mark away.
  function clearErrorFor(field) {
    if (errorField === field) showError("");
  }
  const errorFor = (field) => (errorField === field ? error : "");

  function discardDraft() {
    clearDraft(storageKey);
    setBody("");
    setLinks([""]);
    setLinkedin("");
    setAnswers({});
    showError("");
    setLoggedOut(false);
  }

  const setLink = (index, value) => {
    clearErrorFor(`link:${index}`);
    setLinks(links.map((link, i) => (i === index ? value : link)));
  };
  const removeLink = (index) => {
    if (errorField.startsWith("link")) showError("");
    setLinks(links.length > 1 ? links.filter((_, i) => i !== index) : [""]);
  };

  async function submit(event) {
    event.preventDefault();
    const data = {
      week,
      assignment,
      email,
      body: custom ? "" : body,
      links: custom ? [] : links,
      linkedin,
      answers,
      website: new FormData(event.currentTarget).get("website"),
    };
    const checked = parseSubmission(data, questions);
    setLoggedOut(false);
    if (checked.error) return showError(checked.error, checked.field);
    showError("");
    setPending(true);
    try {
      const response = await fetch("/api/training/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.success) {
        showError(
          result.error || "We couldn’t save your submission. Try again.",
          typeof result.field === "string" ? result.field : "",
        );
        setLoggedOut(Boolean(result.loggedOut));
      } else {
        clearDraft(storageKey);
        setBody("");
        setLinks([""]);
        setLinkedin("");
        setAnswers({});
        setDone(result);
      }
    } catch {
      showError("We couldn’t reach the server. Check your connection.");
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
          Your {work} is in.{" "}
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
    <form className="tr-form" onSubmit={submit} noValidate ref={formRef}>
      <p className="tr-loginas">
        Submitting as <strong>{email}</strong>
      </p>

      {questions.map((question) => (
        <Question
          key={question.id}
          question={question}
          value={answers[question.id]}
          error={errorFor(`answer:${question.id}`)}
          onChange={(value) => {
            clearErrorFor(`answer:${question.id}`);
            setAnswers({ ...answers, [question.id]: value });
          }}
        />
      ))}

      {!custom && (
        <>
          <label data-field="body">
            Your answer or notes <small>Optional if you add a link</small>
            <textarea
              value={body}
              onChange={(e) => {
                clearErrorFor("body");
                setBody(e.target.value);
              }}
              rows={6}
              maxLength={SUBMISSION_LIMITS.body}
              placeholder="Write your answer, or tell us what you built and how it works."
              {...invalidProps(errorFor("body"), "err-body")}
            ></textarea>
            <FieldError id="err-body" message={errorFor("body")} />
            <Counter value={body} limit={SUBMISSION_LIMITS.body} />
          </label>
          <fieldset data-field="links">
            <legend>
              Links <small>Screen recording, project, document or repo</small>
            </legend>
            {links.map((link, index) => (
              <div key={index} data-field={`link:${index}`}>
                <div className="tr-linkrow">
                  <input
                    type="url"
                    inputMode="url"
                    value={link}
                    onChange={(e) => setLink(index, e.target.value)}
                    maxLength={SUBMISSION_LIMITS.link}
                    aria-label={`Link ${index + 1}`}
                    placeholder="https://www.loom.com/share/…"
                    {...invalidProps(
                      errorFor(`link:${index}`),
                      `err-link-${index}`,
                    )}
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
                <FieldError
                  id={`err-link-${index}`}
                  message={errorFor(`link:${index}`)}
                />
              </div>
            ))}
            <FieldError id="err-links" message={errorFor("links")} />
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

      {assignment === 1 && (
        <label data-field="linkedin">
          Link to your LinkedIn post{" "}
          {linkedInOptional(email) && <small>Optional</small>}
          <span className="tr-qhelp">
            Every week comes with a LinkedIn post about what you learned.
            Publish it, choose “Copy link to post”, and paste it here.
          </span>
          <input
            type="url"
            inputMode="url"
            value={linkedin}
            onChange={(e) => {
              clearErrorFor("linkedin");
              setLinkedin(e.target.value);
            }}
            maxLength={SUBMISSION_LIMITS.link}
            placeholder="https://www.linkedin.com/posts/…"
            required={!linkedInOptional(email)}
            {...invalidProps(errorFor("linkedin"), "err-linkedin")}
          />
          <FieldError id="err-linkedin" message={errorFor("linkedin")} />
        </label>
      )}

      <label className="tr-trap" aria-hidden="true">
        Website
        <input name="website" tabIndex={-1} autoComplete="off" />
      </label>
      <p className="tr-formerror" role="alert">
        {/* An error about one box is shown under that box; this says where to look. */}
        {errorField
          ? error &&
            "Your submission wasn’t sent. Fix the answer marked in red above."
          : error}{" "}
        {loggedOut && (
          <>
            {/* A new tab keeps the answers typed here; submit again once logged in. */}
            <a
              href={`${LOGIN_PATH}?next=${encodeURIComponent(weekPath(week))}`}
              target="_blank"
              rel="noopener"
            >
              Log in again in a new tab
            </a>
            , then come back and submit.
          </>
        )}
      </p>
      <button className="button primary" type="submit" disabled={pending}>
        {pending ? "Submitting…" : `Submit ${work}`}
        <span>→</span>
      </button>
      <small className="tr-formnote">
        {hasDraft ? (
          <>
            Your progress is saved on this device until you submit.{" "}
            <button type="button" className="tr-inline" onClick={discardDraft}>
              Clear draft
            </button>
          </>
        ) : (
          "Your progress is saved on this device as you type, so reloading won’t lose your work."
        )}
      </small>
    </form>
  );
}
