"use client";

import { useState } from "react";
import { LOGIN_PATH, postJson } from "../lib/training-login.js";

export default function LogoutButton({ className = "" }) {
  const [pending, setPending] = useState(false);
  async function logout() {
    setPending(true);
    await postJson("/api/training/auth/logout", {});
    window.location.assign(LOGIN_PATH);
  }
  return (
    <button
      type="button"
      className={className}
      onClick={logout}
      disabled={pending}
    >
      {pending ? "Logging out…" : "Log out"}
    </button>
  );
}
