"use client";

import { useEffect, useState } from "react";
import {
  EMAIL_KEY,
  LOGIN_PATH,
  checkEmail,
  postJson,
} from "../lib/training-login.js";

// Emails a one-hour link for setting a new password.
export default function TrainingForgotForm() {
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [ready, setReady] = useState(false);

  // Until React is running the button stays disabled, so pressing Enter can't send the form
  // the browser's own way (which would put what was typed into the page address).
  // The login form also hands over the email the student already typed.
  useEffect(() => {
    setReady(true);
    try {
      const typed = window.sessionStorage.getItem(EMAIL_KEY);
      if (typed) setEmail(typed);
    } catch {}
  }, []);

  async function submit(event) {
    event.preventDefault();
    const checked = checkEmail(email);
    if (checked.error) return setError(checked.error);
    setError("");
    setPending(true);
    const { ok, result } = await postJson("/api/training/auth/forgot", {
      email: checked.email,
    });
    setPending(false);
    if (ok) setSentTo(checked.email);
    else setError(result.error || "Something went wrong. Please try again.");
  }

  if (sentTo) {
    return (
      <div className="tr-form tr-done" role="status">
        <span className="tr-check" aria-hidden="true">
          ✓
        </span>
        <h2>Check your email</h2>
        <p>
          We’ve sent a link to <strong>{sentTo}</strong>. Open it to set a new
          password. It works once and expires in 1 hour.
        </p>
        <p>
          Not there after a few minutes? Check your spam folder, or ask for
          another link.
        </p>
        <button
          type="button"
          className="tr-ghost"
          onClick={() => setSentTo("")}
        >
          Send another link
        </button>
      </div>
    );
  }

  return (
    <form className="tr-form tr-login" onSubmit={submit} noValidate>
      <h2>Forgot your password?</h2>
      <p className="tr-qhelp">
        Enter the email you registered with and we’ll send you a link to set a
        new one.
      </p>
      <label>
        Email address
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          maxLength={200}
          autoComplete="email"
          placeholder="you@example.com"
          autoFocus
          required
        />
      </label>
      <p className="tr-formerror" role="alert">
        {error}
      </p>
      <button
        className="button primary"
        type="submit"
        disabled={pending || !ready}
      >
        {pending ? "Sending…" : "Email me a reset link"}
        <span>→</span>
      </button>
      <a className="tr-forgot" href={LOGIN_PATH}>
        ← Back to login
      </a>
    </form>
  );
}
