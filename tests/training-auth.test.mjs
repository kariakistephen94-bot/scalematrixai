import { test } from "node:test";
import assert from "node:assert/strict";
import { POST as lookup } from "../app/api/training/auth/lookup/route.js";
import { POST as setup } from "../app/api/training/auth/setup/route.js";
import { POST as login } from "../app/api/training/auth/login/route.js";
import { POST as logout } from "../app/api/training/auth/logout/route.js";
import { POST as forgot } from "../app/api/training/auth/forgot/route.js";
import { POST as reset } from "../app/api/training/auth/reset/route.js";
import {
  MAX_FAILED_LOGINS,
  hashPassword,
  readSessionToken,
  sessionStudent,
  verifyPassword,
} from "../lib/training-auth.js";
import { passwordProblem, safeNext } from "../lib/training-login.js";

const ada = { id: "reg-1", email: "ada@example.com", name: "Ada Okafor" };
const KEY = { accounts: "registration_id", sessions: "token_hash" };
const TABLES = {
  sm_training_registrations: "registrations",
  sm_training_accounts: "accounts",
  sm_training_sessions: "sessions",
  sm_training_password_resets: "resets",
};

// A small stand-in for the Supabase REST API and Resend, holding its tables in `state`.
function services(t) {
  const keys = ["SUPABASE_URL", "SUPABASE_SECRET_KEY", "RESEND_API_KEY"];
  const previous = Object.fromEntries(keys.map((k) => [k, process.env[k]]));
  const originalFetch = globalThis.fetch;
  const originalError = console.error;
  console.error = () => {};
  t.after(() => {
    globalThis.fetch = originalFetch;
    console.error = originalError;
    for (const key of keys) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
  });
  process.env.SUPABASE_URL = "https://db.test";
  process.env.SUPABASE_SECRET_KEY = "sb_secret_x";
  process.env.RESEND_API_KEY = "re_test";

  const state = {
    registrations: [ada],
    accounts: [],
    sessions: [],
    resets: [],
    emails: [],
  };
  globalThis.fetch = async (url, init = {}) => {
    if (String(url).startsWith("https://api.resend.com/")) {
      state.emails.push(JSON.parse(init.body));
      return Response.json({ id: `email-${state.emails.length}` });
    }
    const { pathname, searchParams } = new URL(url);
    const name = TABLES[pathname.split("/").pop()];
    const filters = [...searchParams].filter(
      ([key]) => !["select", "on_conflict"].includes(key),
    );
    const matches = (row) =>
      filters.every(([key, rule]) => {
        const [op, ...rest] = rule.split(".");
        const value = rest.join(".");
        if (op === "eq") return String(row[key]) === value;
        if (op === "gt") return row[key] > value;
        if (op === "is") return row[key] == null;
        throw new Error(`unsupported filter ${rule}`);
      });
    const table = state[name];
    const method = init.method || "GET";
    if (method === "GET") {
      const found = table.filter(matches);
      if (searchParams.get("select")?.startsWith("registration:"))
        return Response.json(
          found.map((row) => ({
            registration:
              state.registrations.find((r) => r.id === row.registration_id) ||
              null,
          })),
        );
      return Response.json(found);
    }
    if (method === "POST") {
      const row = {
        created_at: new Date().toISOString(),
        ...JSON.parse(init.body),
      };
      const existing = table.find(
        (other) => KEY[name] && other[KEY[name]] === row[KEY[name]],
      );
      if (existing && searchParams.has("on_conflict"))
        Object.assign(existing, row);
      else if (existing) return new Response("{}", { status: 409 });
      else table.push(row);
      return new Response(null, { status: 201 });
    }
    if (method === "PATCH") {
      const updated = table.filter(matches);
      for (const row of updated) Object.assign(row, JSON.parse(init.body));
      return init.headers.Prefer?.includes("return=representation")
        ? Response.json(updated)
        : new Response(null, { status: 204 });
    }
    if (method === "DELETE") {
      state[name] = table.filter((row) => !matches(row));
      return new Response(null, { status: 204 });
    }
    throw new Error(`unexpected ${method}`);
  };
  return state;
}

const request = (body, { cookie, origin = "http://localhost:3000" } = {}) =>
  new Request("http://localhost:3000/api/training/auth", {
    method: "POST",
    headers: { origin, ...(cookie ? { cookie } : {}) },
    body: JSON.stringify(body),
  });

const tokenFrom = (response) =>
  readSessionToken(response.headers.get("set-cookie"));

test("passwords are hashed with a salt and checked in constant time", async () => {
  const stored = await hashPassword("correct horse");
  assert.match(stored, /^scrypt\$16384\$8\$1\$[\w-]+\$[\w-]+$/);
  assert.ok(!stored.includes("correct horse"));
  assert.notEqual(stored, await hashPassword("correct horse"));
  assert.equal(await verifyPassword("correct horse", stored), true);
  assert.equal(await verifyPassword("correct horse ", stored), false);
  assert.equal(await verifyPassword("x", "not a hash"), false);
  assert.equal(await verifyPassword("x", ""), false);
});

test("password rules and where to go after logging in", () => {
  assert.match(passwordProblem("short"), /at least 8/);
  assert.match(passwordProblem("        "), /only spaces/);
  assert.match(passwordProblem("long enough", "long enougj"), /don’t match/);
  assert.equal(passwordProblem("long enough", "long enough"), "");
  assert.equal(safeNext("/training/week-2"), "/training/week-2");
  assert.equal(safeNext("/training/classroom"), "/training/classroom");
  for (const unsafe of [
    "https://evil.example",
    "//evil.example",
    "/training//evil.example",
    "/training/login?next=/x",
    "/",
    undefined,
  ])
    assert.equal(safeNext(unsafe), "/training/classroom");
});

test("a registered student sets a password, logs in and out", async (t) => {
  const state = services(t);

  assert.equal(
    (await lookup(request({ email: ada.email }, { origin: "https://x.test" })))
      .status,
    403,
  );
  const stranger = await lookup(request({ email: "who@example.com" }));
  assert.equal(stranger.status, 404);
  assert.equal((await stranger.json()).unregistered, true);
  assert.deepEqual(
    await (await lookup(request({ email: " Ada@Example.com " }))).json(),
    { hasPassword: false },
  );

  const early = await login(
    request({ email: ada.email, password: "whatever1" }),
  );
  assert.equal(early.status, 409);
  assert.equal((await early.json()).needsPassword, true);

  const password = "first password";
  assert.equal(
    (await setup(request({ email: ada.email, password: "short" }))).status,
    400,
  );
  assert.equal(
    (
      await setup(
        request({ email: ada.email, password, confirm: "other password" }),
      )
    ).status,
    400,
  );
  const created = await setup(
    request({ email: ada.email, password, confirm: password }),
  );
  assert.equal(created.status, 200);
  assert.deepEqual(await created.json(), { success: true, name: "Ada" });
  const cookie = created.headers.get("set-cookie");
  assert.match(
    cookie,
    /^sm_student=[\w-]{43}; Path=\/; Max-Age=2592000; HttpOnly; SameSite=Lax$/,
  );
  assert.equal(state.accounts.length, 1);
  assert.ok(!state.accounts[0].password_hash.includes(password));
  // Only the hash of the session token is stored.
  assert.equal(state.sessions.length, 1);
  assert.notEqual(state.sessions[0].token_hash, tokenFrom(created));
  assert.deepEqual(await sessionStudent(tokenFrom(created)), ada);

  // A second "first password" can't take over the account.
  const again = await setup(
    request({
      email: ada.email,
      password: "attacker pass",
      confirm: "attacker pass",
    }),
  );
  assert.equal(again.status, 409);
  assert.equal((await again.json()).hasPassword, true);
  assert.deepEqual(await (await lookup(request({ email: ada.email }))).json(), {
    hasPassword: true,
  });

  const wrong = await login(
    request({ email: ada.email, password: "nope nope" }),
  );
  assert.equal(wrong.status, 401);
  assert.equal(wrong.headers.get("set-cookie"), null);
  assert.equal(state.accounts[0].failed_attempts, 1);

  const right = await login(request({ email: ada.email, password }));
  assert.equal(right.status, 200);
  assert.equal(state.accounts[0].failed_attempts, 0);
  assert.ok(state.accounts[0].last_login_at);
  assert.equal(state.sessions.length, 2);

  const out = await logout(
    request({}, { cookie: `other=1; ${right.headers.get("set-cookie")}` }),
  );
  assert.equal(out.status, 200);
  assert.match(out.headers.get("set-cookie"), /^sm_student=; .*Max-Age=0/);
  assert.equal(state.sessions.length, 1);
  assert.equal(await sessionStudent(tokenFrom(right)), null);
  assert.deepEqual(await sessionStudent(tokenFrom(created)), ada);
  assert.equal(await sessionStudent("not-a-token"), null);
});

test("too many wrong passwords lock the login for a while", async (t) => {
  const state = services(t);
  const password = "first password";
  await setup(request({ email: ada.email, password, confirm: password }));
  for (let i = 1; i < MAX_FAILED_LOGINS; i++)
    assert.equal(
      (await login(request({ email: ada.email, password: `wrong ${i}xx` })))
        .status,
      401,
    );
  const locked = await login(
    request({ email: ada.email, password: "wrong again" }),
  );
  assert.equal(locked.status, 429);
  assert.match((await locked.json()).error, /Try again in 15 minutes/);
  // Even the right password waits until the lock ends.
  assert.equal(
    (await login(request({ email: ada.email, password }))).status,
    429,
  );
  state.accounts[0].locked_until = new Date(Date.now() - 1000).toISOString();
  assert.equal(
    (await login(request({ email: ada.email, password }))).status,
    200,
  );
});

test("a forgotten password is reset through a one-time emailed link", async (t) => {
  const state = services(t);
  const old = "first password";
  const first = await setup(
    request({ email: ada.email, password: old, confirm: old }),
  );

  assert.equal(
    (await forgot(request({ email: "who@example.com" }))).status,
    404,
  );
  assert.equal(state.emails.length, 0);
  const asked = await forgot(request({ email: "ADA@example.com" }));
  assert.equal(asked.status, 200);
  assert.equal(state.emails.length, 1);
  const email = state.emails[0];
  assert.deepEqual(email.to, [ada.email]);
  const link =
    /http:\/\/localhost:3000\/training\/reset\?token=([\w-]{43})/.exec(
      email.text,
    );
  assert.ok(link, "the email has a reset link");
  assert.ok(email.html.includes(link[0]));
  assert.notEqual(state.resets[0].token_hash, link[1]);

  assert.equal(
    (
      await reset(
        request({
          token: "x".repeat(43),
          password: "new password",
          confirm: "new password",
        }),
      )
    ).status,
    400,
  );
  assert.equal(
    (await reset(request({ token: link[1], password: "new", confirm: "new" })))
      .status,
    400,
  );
  const changed = await reset(
    request({
      token: link[1],
      password: "new password",
      confirm: "new password",
    }),
  );
  assert.equal(changed.status, 200);
  // Every other browser is logged out; this one is logged in.
  assert.equal(await sessionStudent(tokenFrom(first)), null);
  assert.deepEqual(await sessionStudent(tokenFrom(changed)), ada);
  assert.equal(state.sessions.length, 1);

  const reused = await reset(
    request({
      token: link[1],
      password: "third password",
      confirm: "third password",
    }),
  );
  assert.equal(reused.status, 400);
  assert.equal((await reused.json()).expired, true);
  assert.equal(
    (await login(request({ email: ada.email, password: old }))).status,
    401,
  );
  assert.equal(
    (await login(request({ email: ada.email, password: "new password" })))
      .status,
    200,
  );

  // An expired link no longer works.
  await forgot(request({ email: ada.email }));
  const latest = /token=([\w-]{43})/.exec(state.emails.at(-1).text)[1];
  state.resets.at(-1).expires_at = new Date(Date.now() - 1000).toISOString();
  assert.equal(
    (
      await reset(
        request({
          token: latest,
          password: "late password",
          confirm: "late password",
        }),
      )
    ).status,
    400,
  );

  // Three links an hour at most.
  await forgot(request({ email: ada.email }));
  assert.equal((await forgot(request({ email: ada.email }))).status, 429);
  assert.equal(state.emails.length, 3);
});

test("a student who never set a password can still use a reset link", async (t) => {
  const state = services(t);
  await forgot(request({ email: ada.email }));
  const token = /token=([\w-]{43})/.exec(state.emails[0].text)[1];
  const done = await reset(
    request({ token, password: "brand new pw", confirm: "brand new pw" }),
  );
  assert.equal(done.status, 200);
  assert.equal(state.accounts.length, 1);
  assert.equal(
    (await login(request({ email: ada.email, password: "brand new pw" })))
      .status,
    200,
  );
});

test("logins are refused cleanly when the database is not configured", async (t) => {
  services(t);
  delete process.env.SUPABASE_URL;
  globalThis.fetch = () => {
    throw new Error("Unexpected provider call");
  };
  assert.equal((await lookup(request({ email: ada.email }))).status, 503);
  assert.equal(
    (await login(request({ email: ada.email, password: "first password" })))
      .status,
    503,
  );
  // Logging out still clears the cookie.
  const out = await logout(
    request({}, { cookie: `sm_student=${"a".repeat(43)}` }),
  );
  assert.equal(out.status, 200);
  assert.match(out.headers.get("set-cookie"), /Max-Age=0/);
});
