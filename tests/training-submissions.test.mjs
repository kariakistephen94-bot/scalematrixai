import { test } from "node:test";
import assert from "node:assert/strict";
import { POST } from "../app/api/training/submissions/route.js";
import {
  parseSubmission,
  weekFromSlug,
  youtubeId,
} from "../lib/training-weeks.js";

const data = {
  week: 1,
  email: "Ada@Example.com",
  body: "My research assistant prompt.",
  links: ["https://www.loom.com/share/abc", " "],
};
const request = (body, origin = "http://localhost:3000") =>
  new Request("http://localhost:3000/api/training/submissions", {
    method: "POST",
    headers: { origin },
    body: JSON.stringify(body),
  });

function useEnv(t, values) {
  const keys = ["SUPABASE_URL", "SUPABASE_SECRET_KEY"];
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
  for (const key of keys) {
    if (values[key]) process.env[key] = values[key];
    else delete process.env[key];
  }
}

// A stand-in for the Supabase REST API. `state` holds what the tables contain.
function database(state) {
  const calls = [];
  globalThis.fetch = async (url, init) => {
    const { pathname, searchParams } = new URL(url);
    const table = pathname.split("/").pop();
    calls.push({ table, method: init.method, searchParams, init });
    if (init.method === "POST") {
      if (state.failInsert) return new Response("{}", { status: 500 });
      state.saved.push(JSON.parse(init.body));
      return new Response(null, { status: 201 });
    }
    if (table === "sm_training_weeks")
      return Response.json(state.published ? [{ week: 1 }] : []);
    if (table === "sm_training_registrations")
      return Response.json(
        searchParams.get("email") === "eq.ada@example.com"
          ? [{ id: "reg-1", name: "Ada Okafor" }]
          : [],
      );
    return Response.json(Array.from({ length: state.earlier }, () => ({})));
  };
  return calls;
}

test("week links and YouTube links are recognised", () => {
  assert.equal(weekFromSlug("week-1"), 1);
  assert.equal(weekFromSlug("week-24"), 24);
  for (const slug of [
    "week-0",
    "week-25",
    "week-01",
    "week-1a",
    "register",
    "",
  ])
    assert.equal(weekFromSlug(slug), null);
  for (const url of [
    "https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10s",
    "https://youtu.be/dQw4w9WgXcQ?si=x",
    "https://youtube.com/live/dQw4w9WgXcQ",
    "https://m.youtube.com/shorts/dQw4w9WgXcQ",
    "https://www.youtube.com/embed/dQw4w9WgXcQ",
  ])
    assert.equal(youtubeId(url), "dQw4w9WgXcQ");
  for (const url of [
    "https://vimeo.com/123",
    "https://notyoutube.com/watch?v=dQw4w9WgXcQ",
    "javascript:alert(1)",
    "",
  ])
    assert.equal(youtubeId(url), null);
});

test("a submission needs text or a link, and only real links", () => {
  assert.deepEqual(parseSubmission(data).submission, {
    week: 1,
    email: "ada@example.com",
    body: "My research assistant prompt.",
    links: ["https://www.loom.com/share/abc"],
  });
  assert.ok(parseSubmission({ ...data, body: "", links: [] }).error);
  assert.ok(parseSubmission({ ...data, links: ["loom.com/share"] }).error);
  assert.ok(parseSubmission({ ...data, links: ["javascript:alert(1)"] }).error);
  assert.ok(parseSubmission({ ...data, email: "ada" }).error);
  assert.ok(parseSubmission({ ...data, week: 99 }).error);
  assert.ok(
    parseSubmission({ ...data, links: Array(6).fill("https://a.co/x") }).error,
  );
  assert.ok(parseSubmission({ ...data, body: "x".repeat(5001) }).error);
  assert.ok(
    parseSubmission({ ...data, body: "", links: ["https://a.co"] }).submission,
  );
});

test("only registered students can submit to a published week", async (t) => {
  useEnv(t, {
    SUPABASE_URL: "https://db.test/",
    SUPABASE_SECRET_KEY: "sb_secret_x",
  });
  const state = { published: true, earlier: 0, saved: [] };
  const calls = database(state);

  assert.equal(
    (await POST(request(data, "https://other.example"))).status,
    403,
  );
  assert.equal(
    (await POST(request({ ...data, body: "", links: [] }))).status,
    400,
  );
  assert.equal((await POST(request(null))).status, 400);
  const bot = await POST(request({ ...data, website: "spam" }));
  assert.deepEqual(await bot.json(), { success: true });
  assert.equal(calls.length, 0);

  const stranger = await POST(request({ ...data, email: "who@example.com" }));
  assert.equal(stranger.status, 404);
  assert.equal((await stranger.json()).unregistered, true);
  assert.equal(state.saved.length, 0);

  const first = await POST(request(data));
  assert.deepEqual(await first.json(), {
    success: true,
    name: "Ada",
    resubmission: false,
  });
  assert.deepEqual(state.saved, [
    {
      week: 1,
      registration_id: "reg-1",
      body: "My research assistant prompt.",
      links: ["https://www.loom.com/share/abc"],
    },
  ]);
  const insert = calls.at(-1);
  assert.equal(insert.init.headers.apikey, "sb_secret_x");
  assert.equal(insert.init.headers.Authorization, undefined);

  state.earlier = 1;
  assert.equal((await (await POST(request(data))).json()).resubmission, true);
  state.earlier = 10;
  assert.equal((await POST(request(data))).status, 429);
  assert.equal(state.saved.length, 2);

  state.earlier = 0;
  state.published = false;
  assert.equal((await POST(request(data))).status, 404);
  state.published = true;
  state.failInsert = true;
  assert.equal((await POST(request(data))).status, 502);
  assert.equal(state.saved.length, 2);
});

test("submissions are refused cleanly when the database is not configured", async (t) => {
  useEnv(t, {});
  globalThis.fetch = () => {
    throw new Error("Unexpected provider call");
  };
  assert.equal((await POST(request(data))).status, 503);
});
