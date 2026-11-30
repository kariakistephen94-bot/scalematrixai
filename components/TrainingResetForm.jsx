"use client";

import { useEffect, useState } from "react";
import {
  CLASSROOM_PATH,
  FORGOT_PATH,
  PASSWORD_MAX,
  PASSWORD_MIN,
  passwordProblem,
  postJson,
} from "../lib/training-login.js";

// Sets a new password from the emailed link, then opens the classroom.
export default function TrainingResetForm({ token }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [expired, setExpired] = useState(!token);
  const [ready, setReady] = useState(false);
  // Until React is running the button stays disabled, so pressing Enter can't send the form
  // the browser's own way (which would put what was typed into the page address).
  useEffect(() => setReady(true), []);

  async function submit(event) {
    event.preventDefault();
    const problem = passwordProblem(password, confirm);
    if (problem) return setError(problem);
    setError("");
    setPending(true);
    const { ok, result } = await postJson("/api/training/auth/reset", {
      token,
      password,
      confirm,
    });
    if (ok) return window.location.assign(CLASSROOM_PATH);
    setPending(false);
    if (result.expired) setExpired(true);
    else setError(result.error || "Something went wrong. Please try again.");
  }

  if (expired) {
    return (
      <div className="tr-form tr-done" role="status">
        <span className="tr-check tr-closed-icon" aria-hidden="true">
          !
        </span>
        <h2>This link has expired</h2>
        <p>
          Reset links work once and only for 1 hour. Ask for a new one and use
          the latest email we send.
        </p>
        <a href={FORGOT_PATH} className="button primary">
          Send me a new link
          <span>→</span>
        </a>
      </div>
    );
  }

  const field = (label, value, onChange) => (
    <label>
      {label}
      <input
        type={show ? "text" : "password"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        minLength={PASSWORD_MIN}
        maxLength={PASSWORD_MAX}
        autoComplete="new-password"
        required
      />
    </label>
  );

  return (
    <form className="tr-form tr-login" onSubmit={submit} noValidate>
      <h2>Set a new password</h2>
      <p className="tr-qhelp">
        Use at least {PASSWORD_MIN} characters. You’ll be logged out on any
        other device.
      </p>
      {field("New password", password, setPassword)}
      {field("Type it again", confirm, setConfirm)}
      <label className="tr-showpass">
        <input
          type="checkbox"
          checked={show}
          onChange={(e) => setShow(e.target.checked)}
        />
        Show password
      </label>
      <p className="tr-formerror" role="alert">
        {error}
      </p>
      <button
        className="button primary"
        type="submit"
        disabled={pending || !ready}
      >
        {pending ? "Saving…" : "Save password and log in"}
        <span>→</span>
      </button>
    </form>
  );
}
