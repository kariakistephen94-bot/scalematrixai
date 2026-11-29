"use client";

import { useState } from "react";
import {
  COMMUNITY_URL,
  REGISTRATION_OPEN,
  START_DATE,
} from "../lib/training.js";
import {
  EXPERIENCE_OPTIONS,
  LIMITS,
  parseRegistration,
} from "../lib/training-registration.js";

export default function TrainingRegisterForm() {
  const [experience, setExperience] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(null);

  if (!REGISTRATION_OPEN) {
    return (
      <div className="tr-form tr-done tr-closed" role="status">
        <span className="tr-check tr-closed-icon" aria-hidden="true">
          ⏳
        </span>
        <h2>Registration is closed</h2>
        <p>
          Registration for the free 5-week class starting{" "}
          <strong>{START_DATE}</strong> has now closed.
        </p>
        <p>
          If you have already registered, your confirmation and class schedule
          have been sent to your email. Please check your inbox and spam folder.
        </p>
        <p>
          You can still join our WhatsApp community to connect with other learners
          and get notified when the next cohort opens.
        </p>
        <a
          href={COMMUNITY_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="button primary"
        >
          Join The WhatsApp Community
          <span>↗</span>
        </a>
      </div>
    );
  }

  async function submit(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    const checked = parseRegistration(data);
    if (checked.error) return setError(checked.error);
    setError("");
    setPending(true);
    try {
      const response = await fetch("/api/training/registrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.success)
        setError(
          result.error || "We couldn’t save your registration. Try again.",
        );
      else setDone({ email: checked.registration.email, ...result });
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
        <h2>You’re registered.</h2>
        {done.emailSent ? (
          <p>
            We’ve sent a confirmation to <strong>{done.email}</strong>. If you
            don’t see it in a few minutes, check your spam folder.
          </p>
        ) : (
          <p>
            Your place is saved for <strong>{done.email}</strong>, but we
            couldn’t send the confirmation email just now. You don’t need to
            register again.
          </p>
        )}
        <p>
          Classes start on {START_DATE}. Your class schedule is attached to the
          confirmation email, and joining details will be sent to your inbox.
        </p>
        <p>If you have not already done so, join the WhatsApp community.</p>
        <a
          href={COMMUNITY_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="button primary"
        >
          Join The WhatsApp Community
          <span>↗</span>
        </a>
      </div>
    );
  }

  return (
    <form className="tr-form" onSubmit={submit} noValidate>
      <label>
        Full name
        <input
          name="name"
          maxLength={LIMITS.name}
          autoComplete="name"
          placeholder="Ada Okafor"
          required
        />
      </label>
      <label>
        Email address
        <input
          name="email"
          type="email"
          maxLength={LIMITS.email}
          autoComplete="email"
          placeholder="you@example.com"
          required
        />
      </label>
      <label>
        WhatsApp number
        <input
          name="phone"
          type="tel"
          inputMode="tel"
          maxLength={40}
          autoComplete="tel"
          placeholder="+234 800 000 0000"
          required
        />
      </label>
      <label>
        Country
        <input
          name="country"
          maxLength={LIMITS.country}
          autoComplete="country-name"
          placeholder="Nigeria"
          required
        />
      </label>
      <fieldset>
        <legend>Have you learned automation before?</legend>
        {EXPERIENCE_OPTIONS.map(({ value, label }) => (
          <label key={value} className="tr-choice">
            <input
              type="radio"
              name="experience"
              value={value}
              checked={experience === value}
              onChange={() => setExperience(value)}
              required
            />
            <span>{label}</span>
          </label>
        ))}
      </fieldset>
      {(experience === "some" || experience === "experienced") && (
        <label>
          Which tools have you used? <small>Optional</small>
          <input
            name="tools"
            maxLength={LIMITS.tools}
            placeholder="n8n, Zapier, Make, Python…"
          />
        </label>
      )}
      <label>
        What do you want to get out of this class? <small>Optional</small>
        <textarea name="goal" rows={3} maxLength={LIMITS.goal}></textarea>
      </label>
      <label className="tr-trap" aria-hidden="true">
        Website
        <input name="website" tabIndex={-1} autoComplete="off" />
      </label>
      <p className="tr-formerror" role="alert">
        {error}
      </p>
      <button className="button primary" type="submit" disabled={pending}>
        {pending ? "Registering…" : "Register for the free course"}
        <span>→</span>
      </button>
      <small className="tr-formnote">
        We’ll email your confirmation, the class schedule and joining details.
        No spam.
      </small>
    </form>
  );
}
