"use client";

import { useEffect, useState } from "react";
import { REGISTER_PATH, REGISTRATION_OPEN } from "../lib/training.js";
import {
  EMAIL_KEY,
  FORGOT_PATH,
  PASSWORD_MAX,
  PASSWORD_MIN,
  checkEmail,
  passwordProblem,
  postJson,
} from "../lib/training-login.js";

// Email first. A student who has never logged in then creates a password; everyone else enters theirs.
// `next` is the class page to open afterwards (already checked by the server).
export default function TrainingLoginForm({ next }) {
  const [step, setStep] = useState("email"); // email | password | create
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [unregistered, setUnregistered] = useState(false);
  const [ready, setReady] = useState(false);
  // Until React is running the button stays disabled, so pressing Enter can't send the form
  // the browser's own way (which would put what was typed into the page address).
  useEffect(() => setReady(true), []);

  function goTo(nextStep, message = "") {
    setStep(nextStep);
    setPassword("");
    setConfirm("");
    setError(message);
    setUnregistered(false);
  }

  async function run(url, body, onSuccess) {
    setError("");
    setUnregistered(false);
    setPending(true);
    const { ok, result } = await postJson(url, body);
    if (ok) {
      await onSuccess(result);
      return; // Keep the button disabled while the next page loads.
    }
    setPending(false);
    if (result.unregistered) {
      setUnregistered(true);
      setStep("email");
    }
    if (result.needsPassword) return goTo("create", result.error);
    if (result.hasPassword) return goTo("password", result.error);
    setError(result.error || "Something went wrong. Please try again.");
  }

  // A full page load, so the class pages see the new login cookie.
  const enter = () => window.location.assign(next);

  function submit(event) {
    event.preventDefault();
    if (step === "email") {
      const checked = checkEmail(email);
      if (checked.error) return setError(checked.error);
      setEmail(checked.email);
      return run(
        "/api/training/auth/lookup",
        { email: checked.email },
        (result) => {
          setPending(false);
          goTo(result.hasPassword ? "password" : "create");
        },
      );
    }
    if (step === "password") {
      if (!password) return setError("Enter your password.");
      return run("/api/training/auth/login", { email, password }, enter);
    }
    const problem = passwordProblem(password, confirm);
    if (problem) return setError(problem);
    return run("/api/training/auth/setup", { email, password, confirm }, enter);
  }

  const passwordInput = (props) => (
    <input
      type={show ? "text" : "password"}
      maxLength={PASSWORD_MAX}
      required
      {...props}
    />
  );

  return (
    <form className="tr-form tr-login" onSubmit={submit} noValidate>
      {step === "email" ? (
        <>
          <h2>Student login</h2>
          <p className="tr-qhelp">
            Use the email address you registered for the class with.
          </p>
          <label>
            Email address
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              maxLength={200}
              autoComplete="username"
              placeholder="you@example.com"
              autoFocus
              required
            />
          </label>
        </>
      ) : (
        <>
          <h2>
            {step === "create" ? "Create your password" : "Enter your password"}
          </h2>
          <p className="tr-loginas">
            <span>{email}</span>
            <button
              type="button"
              className="tr-inline"
              onClick={() => goTo("email")}
            >
              Change
            </button>
          </p>
          {/* Lets password managers save the email with the password. */}
          <input
            type="email"
            value={email}
            autoComplete="username"
            readOnly
            hidden
          />
          {step === "create" && (
            <p className="tr-qhelp">
              This is your first time logging in. Choose a password of at least{" "}
              {PASSWORD_MIN} characters. You’ll use it with this email every
              time you log in.
            </p>
          )}
          <label>
            {step === "create" ? "New password" : "Password"}
            {passwordInput({
              value: password,
              onChange: (e) => setPassword(e.target.value),
              autoComplete:
                step === "create" ? "new-password" : "current-password",
              minLength: step === "create" ? PASSWORD_MIN : undefined,
              autoFocus: true,
            })}
          </label>
          {step === "create" && (
            <label>
              Type it again
              {passwordInput({
                value: confirm,
                onChange: (e) => setConfirm(e.target.value),
                autoComplete: "new-password",
              })}
            </label>
          )}
          <label className="tr-showpass">
            <input
              type="checkbox"
              checked={show}
              onChange={(e) => setShow(e.target.checked)}
            />
            Show password
          </label>
        </>
      )}

      <p className="tr-formerror" role="alert">
        {error}{" "}
        {unregistered && REGISTRATION_OPEN && (
          <a href={REGISTER_PATH}>Register for the class →</a>
        )}
      </p>
      <button
        className="button primary"
        type="submit"
        disabled={pending || !ready}
      >
        {pending
          ? "Please wait…"
          : step === "email"
            ? "Continue"
            : step === "create"
              ? "Save password and log in"
              : "Log in"}
        <span>→</span>
      </button>
      {step === "password" && (
        <a
          className="tr-forgot"
          href={FORGOT_PATH}
          onClick={() => {
            try {
              window.sessionStorage.setItem(EMAIL_KEY, email);
            } catch {}
          }}
        >
          Forgot password?
        </a>
      )}
    </form>
  );
}
