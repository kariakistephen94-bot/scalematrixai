import { test } from "node:test";
import assert from "node:assert/strict";
import { POST } from "../app/api/training/registrations/route.js";

const data = {
  name: "Ada Okafor",
  email: "Ada@Example.com",
  phone: "+234 800 000 0000",
  country: "Nigeria",
  experience: "some",
  tools: "n8n",
  goal: "Automate my admin",
};
const request = (body, origin = "http://localhost:3000") =>
  new Request("http://localhost:3000/api/training/registrations", {
    method: "POST",
    headers: { origin },
    body: JSON.stringify(body),
  });

test("training registration is stored, then confirmed by email", async (t) => {
  const originalFetch = globalThis.fetch;
  const keys = [
    "REGISTRATION_OPEN",
    "RESEND_API_KEY",
    "RESEND_FROM_EMAIL",
    "TRAINING_FROM_EMAIL",
    "APPLICATION_TO_EMAIL",
    "SUPABASE_URL",
    "SUPABASE_SECRET_KEY",
  ];
  const previous = Object.fromEntries(
    keys.map((key) => [key, process.env[key]]),
  );
  t.after(() => {
    globalThis.fetch = originalFetch;
    for (const key of keys) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
  });
  for (const key of keys) delete process.env[key];
  globalThis.fetch = () => {
    throw new Error("Unexpected provider call");
  };

  assert.equal(
    (await POST(request(data, "https://other.example"))).status,
    403,
  );
  // The env override can close registration
  process.env.REGISTRATION_OPEN = "false";
  const closedRes = await POST(request(data));
  assert.equal(closedRes.status, 403);
  assert.deepEqual(await closedRes.json(), {
    error: "Registration for this cohort has closed.",
  });

  // Default: registration is open
  delete process.env.REGISTRATION_OPEN;

  assert.equal(
    (await POST(request({ ...data, email: "invalid" }))).status,
    400,
  );
  assert.equal(
    (await POST(request({ ...data, experience: "expert" }))).status,
    400,
  );
  assert.equal((await POST(request({ ...data, phone: "" }))).status, 400);
  assert.equal((await POST(request({ ...data, country: " " }))).status, 400);
  assert.equal((await POST(request(null))).status, 400);
  // Honeypot: looks successful, stores and sends nothing.
  assert.equal(
    (await POST(request({ ...data, website: "spam.example" }))).status,
    200,
  );
  assert.equal((await POST(request(data))).status, 503);

  process.env.SUPABASE_URL = "https://project.supabase.co/";
  process.env.SUPABASE_SECRET_KEY = "sb_secret_mock";
  process.env.RESEND_API_KEY = "mock-key";
  process.env.RESEND_FROM_EMAIL = "ScaleMatrix AI <forms@example.com>";
  const calls = [];
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options, body: JSON.parse(options.body) });
    if (url.startsWith("https://project.supabase.co/rest/v1/"))
      return new Response(null, { status: 201 });
    assert.equal(url, "https://api.resend.com/emails");
    return Response.json({ id: "mock-email" });
  };
  const ok = await POST(request(data));
  assert.deepEqual(await ok.json(), { success: true, emailSent: true });
  const [insert, email, stamp] = calls;
  assert.equal(
    insert.url,
    "https://project.supabase.co/rest/v1/sm_training_registrations?on_conflict=email",
  );
  assert.equal(insert.options.headers.apikey, "sb_secret_mock");
  assert.equal(insert.options.headers.Authorization, undefined);
  assert.match(insert.options.headers.Prefer, /merge-duplicates/);
  assert.equal(insert.body.email, "ada@example.com");
  assert.equal(insert.body.country, "Nigeria");
  assert.equal(insert.body.automation_experience, "some");
  assert.equal(insert.body.tools_used, "n8n");
  assert.deepEqual(email.body.to, ["ada@example.com"]);
  assert.equal(email.body.from, "ScaleMatrix AI <forms@example.com>");
  assert.ok(email.body.text.includes("successfully registered"));
  assert.ok(email.body.text.includes("Hi Ada,"));
  assert.ok(email.body.text.includes("If you have not already done so"));
  assert.equal(
    email.body.attachments[0].filename,
    "ScaleMatrix_AI_Student_Schedule.pdf",
  );
  assert.ok(
    Buffer.from(email.body.attachments[0].content, "base64")
      .subarray(0, 5)
      .equals(Buffer.from("%PDF-")),
  );
  assert.equal(stamp.options.method, "PATCH");
  assert.ok(stamp.url.endsWith("?email=eq.ada%40example.com"));
  assert.ok(stamp.body.confirmation_sent_at);

  // Tools are dropped for students with no experience.
  calls.length = 0;
  await POST(request({ ...data, experience: "none" }));
  assert.equal(calls[0].body.tools_used, "");

  // Email failure keeps the saved registration and reports it honestly.
  calls.length = 0;
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    if (url.includes("supabase.co")) return new Response(null, { status: 201 });
    return Response.json({ message: "provider diagnostic" }, { status: 403 });
  };
  const unsent = await POST(request(data));
  assert.deepEqual(await unsent.json(), { success: true, emailSent: false });
  assert.equal(calls.length, 2);

  // Storage failure: no email is sent, and provider details stay private.
  calls.length = 0;
  globalThis.fetch = async (url) => {
    calls.push(url);
    return Response.json({ message: "private db diagnostic" }, { status: 404 });
  };
  const failure = await POST(request(data));
  assert.equal(failure.status, 502);
  assert.ok(!(await failure.text()).includes("private db diagnostic"));
  assert.equal(calls.length, 1);
});
