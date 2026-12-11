import { test } from "node:test";
import assert from "node:assert/strict";
import { POST } from "../app/api/training/submissions/route.js";
import {
  clearDraft,
  draftStorageKey,
  hasDraftContent,
  linkedInUrl,
  parseSubmission,
  readDraft,
  weekFromSlug,
  writeDraft,
  youtubeId,
} from "../lib/training-weeks.js";

const data = {
  week: 1,
  email: "Ada@Example.com",
  body: "My research assistant prompt.",
  links: ["https://www.loom.com/share/abc", " "],
  linkedin: "https://www.linkedin.com/posts/ada_activity-123",
};
const questions = [
  { id: "q1", type: "short", label: "What did you build?", required: true },
  {
    id: "q2",
    type: "choice",
    label: "Which model?",
    required: true,
    options: ["Claude", "Gemini"],
  },
  {
    id: "q3",
    type: "checkboxes",
    label: "Tools used",
    required: false,
    options: ["n8n", "Zapier", "Make"],
  },
  { id: "q4", type: "link", label: "Screen recording", required: false },
];
// The login cookie of a logged-in student.
const TOKEN = "t".repeat(43);
const request = (
  body,
  origin = "http://localhost:3000",
  cookie = `sm_student=${TOKEN}`,
) =>
  new Request("http://localhost:3000/api/training/submissions", {
    method: "POST",
    headers: { origin, ...(cookie ? { cookie } : {}) },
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
    if (table === "sm_training_weeks") {
      // `legacy` is a database that has not had migration 005 yet.
      const wantsExtras = searchParams
        .get("select")
        .includes("extra_assignments");
      if (state.legacy && wantsExtras)
        return Response.json({ code: "42703" }, { status: 400 });
      const week = { week: 1, questions: state.questions || [] };
      if (wantsExtras) week.extra_assignments = state.extras || [];
      return Response.json(state.published ? [week] : []);
    }
    if (table === "sm_training_sessions")
      return Response.json(
        state.loggedOut
          ? []
          : [
              {
                registration: {
                  id: "reg-1",
                  email: "ada@example.com",
                  name: "Ada Okafor",
                },
              },
            ],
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
    assignment: 1,
    email: "ada@example.com",
    body: "My research assistant prompt.",
    links: ["https://www.loom.com/share/abc"],
    linkedin_url: "https://www.linkedin.com/posts/ada_activity-123",
    answers: [],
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

test("only logged-in students can submit to a published week", async (t) => {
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
  const before = calls.length;
  const bot = await POST(request({ ...data, website: "spam" }));
  assert.deepEqual(await bot.json(), { success: true });
  assert.equal(calls.length, before);
  assert.equal(state.saved.length, 0);

  const anonymous = await POST(request(data, undefined, null));
  assert.equal(anonymous.status, 401);
  assert.equal((await anonymous.json()).loggedOut, true);
  state.loggedOut = true;
  assert.equal((await POST(request(data))).status, 401);
  state.loggedOut = false;
  assert.equal(state.saved.length, 0);

  // The work is saved against the login, whatever email the page sends.
  const first = await POST(request({ ...data, email: "who@example.com" }));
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
      linkedin_url: "https://www.linkedin.com/posts/ada_activity-123",
      answers: [],
      assignment_no: 1,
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

test("every submission needs a LinkedIn post link", () => {
  assert.match(
    parseSubmission({ ...data, linkedin: "" }).error,
    /LinkedIn post/,
  );
  assert.match(
    parseSubmission({ ...data, linkedin: "https://x.com/ada/status/1" }).error,
    /not a LinkedIn link/,
  );
  assert.ok(linkedInUrl("https://lnkd.in/abc123"));
  assert.ok(linkedInUrl("https://ng.linkedin.com/posts/x"));
  assert.equal(linkedInUrl("https://notlinkedin.com/posts/x"), null);
  assert.equal(linkedInUrl("https://linkedin.com.evil.example/x"), null);
});

test("a student with a restricted LinkedIn can submit without the post link", () => {
  const exempt = { ...data, email: "Suhaymahnavid@gmail.com", linkedin: "" };
  const { submission, error } = parseSubmission(exempt);
  assert.equal(error, undefined);
  assert.equal(submission.linkedin_url, "");
  // A link they do paste is still checked.
  assert.match(
    parseSubmission({ ...exempt, linkedin: "https://x.com/a/status/1" }).error,
    /not a LinkedIn link/,
  );
});

test("a pasted link is found among invisible characters and text around it", () => {
  const post =
    "https://www.linkedin.com/posts/ada_ai-activity-7401234567890123456-AbCd?utm_source=share";
  const pick = (link) =>
    parseSubmission({ ...data, body: "", links: [], answers: { q4: link } }, [
      { ...questions[3], required: true },
    ]);
  for (const pasted of [
    `\u200B${post}`,
    `\u200E${post}`,
    `\u2068${post}\u2069`,
    `Check out my post ${post}`,
    `${post}.`,
    `(${post})`,
  ])
    assert.equal(pick(pasted).submission?.answers[0].value, post, pasted);
  assert.equal(linkedInUrl(`\u200B${post}`), post);
  assert.match(pick("my linkedin post").error, /not one we can open/);
  assert.match(pick("javascript:alert(1)").error, /not one we can open/);
});

test("answers are checked against the week's questions", () => {
  const answers = { q1: " A research bot ", q2: "Claude", q3: ["Make", "n8n"] };
  const sent = { ...data, body: "", links: [], answers };
  assert.deepEqual(parseSubmission(sent, questions).submission.answers, [
    {
      id: "q1",
      label: "What did you build?",
      type: "short",
      value: "A research bot",
    },
    { id: "q2", label: "Which model?", type: "choice", value: "Claude" },
    {
      id: "q3",
      label: "Tools used",
      type: "checkboxes",
      value: ["n8n", "Make"],
    },
  ]);
  const bad = (patch) =>
    parseSubmission({ ...sent, answers: { ...answers, ...patch } }, questions)
      .error;
  assert.match(bad({ q1: " " }), /What did you build/);
  assert.match(bad({ q2: "GPT" }), /listed options/);
  assert.match(bad({ q3: ["n8n", "Other"] }), /listed options/);
  assert.match(bad({ q4: "loom.com/x" }), /Screen recording/);
  assert.equal(bad({ q4: "https://loom.com/share/x", q3: [] }), undefined);
  assert.match(bad({ q1: "x".repeat(301) }), /too long/);
});

test("an error names the box it is about, so the form can mark it in red", () => {
  const answers = { q1: "Bot", q2: "Claude" };
  const sent = { ...data, body: "", links: [], answers };
  const fieldOf = (patch, qs = questions) =>
    parseSubmission({ ...sent, ...patch }, qs).field;
  assert.equal(fieldOf({ answers: { ...answers, q1: "" } }), "answer:q1");
  assert.equal(
    fieldOf({ answers: { ...answers, q1: "x".repeat(301) } }),
    "answer:q1",
  );
  assert.equal(fieldOf({ answers: { ...answers, q2: "GPT" } }), "answer:q2");
  assert.equal(fieldOf({ body: "x".repeat(5001) }, []), "body");
  // The index is the link's place in the form, blank boxes included.
  assert.equal(fieldOf({ links: ["", "not a link"] }, []), "link:1");
  assert.equal(fieldOf({ linkedin: "" }, questions), "linkedin");
  assert.equal(fieldOf({ week: 99 }), undefined);
});

test("a link just under the limit is not refused once it is cleaned", () => {
  // Cleaning percent-encodes accented letters, which makes the link longer than what was pasted.
  const pasted = `https://docs.google.com/d/caf${"é".repeat(400)}`;
  assert.ok(pasted.length <= 500);
  const { submission, error } = parseSubmission(
    { ...data, body: "", links: [], answers: { q4: pasted } },
    [{ ...questions[3], required: true }],
  );
  assert.equal(error, undefined);
  assert.ok(submission.answers[0].value.length > 500);
});

test("a long assignment of many full answers is not refused as too large", async (t) => {
  useEnv(t, {
    SUPABASE_URL: "https://db.test",
    SUPABASE_SECRET_KEY: "sb_secret_x",
  });
  // Like Week 2: 20 long questions. Each answer has line breaks and quotes, which JSON escapes.
  const many = Array.from({ length: 20 }, (_, i) => ({
    id: `l${i}`,
    type: "long",
    label: `Question ${i + 1}`,
    required: true,
  }));
  const extras = [
    { title: "Written questions", questions: many, max_score: 20 },
  ];
  const state = { published: true, earlier: 0, saved: [], extras };
  database(state);
  const answer = 'A "quoted" line.\n'.repeat(250).slice(0, 4000);
  const answers = Object.fromEntries(many.map(({ id }) => [id, answer]));
  const response = await POST(request({ week: 1, assignment: 2, answers }));
  assert.equal(response.status, 200, (await response.clone().json()).error);
  assert.equal(state.saved[0].answers.length, 20);
});

test("a week can have more than one assignment", async (t) => {
  useEnv(t, {
    SUPABASE_URL: "https://db.test",
    SUPABASE_SECRET_KEY: "sb_secret_x",
  });
  const extras = [{ title: "Build a bot", questions, max_score: 20 }];
  const state = { published: true, earlier: 0, saved: [], extras };
  const calls = database(state);
  // Assignment 2 has its own questions and does not ask for the LinkedIn post again.
  const second = {
    week: 1,
    assignment: 2,
    answers: { q1: "Bot", q2: "Claude" },
  };
  assert.equal(
    (await POST(request({ ...second, answers: { q1: "Bot" } }))).status,
    400,
  );
  assert.equal((await POST(request(second))).status, 200);
  assert.equal(state.saved[0].assignment_no, 2);
  assert.equal(state.saved[0].linkedin_url, "");
  assert.deepEqual(
    state.saved[0].answers.map((answer) => answer.value),
    ["Bot", "Claude"],
  );
  // Earlier submissions are counted for this assignment only.
  const counted = calls.findLast(
    (call) =>
      call.table === "sm_training_submissions" && call.method !== "POST",
  );
  assert.equal(counted.searchParams.get("assignment_no"), "eq.2");
  assert.equal((await POST(request({ ...second, assignment: 3 }))).status, 404);
  assert.equal((await POST(request({ ...second, assignment: 0 }))).status, 400);
  // Assignment 1 still needs the LinkedIn post.
  assert.equal((await POST(request({ ...data, linkedin: "" }))).status, 400);
  assert.equal(draftStorageKey(1, "A@x.com"), "sm-training-draft:w1:a@x.com");
  assert.equal(
    draftStorageKey(1, "A@x.com", 2),
    "sm-training-draft:w1a2:a@x.com",
  );

  // Before migration 005 the week has its one assignment and nothing new is written.
  state.legacy = true;
  assert.equal((await POST(request(data))).status, 200);
  assert.equal("assignment_no" in state.saved.at(-1), false);
  assert.equal((await POST(request(second))).status, 404);
});

test("the server checks answers against the stored questions", async (t) => {
  useEnv(t, {
    SUPABASE_URL: "https://db.test",
    SUPABASE_SECRET_KEY: "sb_secret_x",
  });
  const state = { published: true, earlier: 0, saved: [], questions };
  database(state);
  const sent = { ...data, body: "", links: [] };
  assert.equal(
    (await POST(request({ ...sent, answers: { q1: "Bot" } }))).status,
    400,
  );
  assert.equal(state.saved.length, 0);
  const ok = await POST(
    request({ ...sent, answers: { q1: "Bot", q2: "Gemini" } }),
  );
  assert.equal(ok.status, 200);
  assert.deepEqual(
    state.saved[0].answers.map((answer) => answer.value),
    ["Bot", "Gemini"],
  );
});

test("assignment drafts persist per week and student until cleared", () => {
  const store = new Map();
  const storage = {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key),
  };

  const w1Ada = draftStorageKey(1, "Ada@Example.com");
  const w2Ada = draftStorageKey(2, "ada@example.com");
  const w1Bob = draftStorageKey(1, "bob@example.com");
  assert.equal(w1Ada, "sm-training-draft:w1:ada@example.com");
  assert.notEqual(w1Ada, w2Ada);
  assert.notEqual(w1Ada, w1Bob);

  // Blank or whitespace-only drafts are not persisted.
  writeDraft(
    w1Ada,
    { body: "   ", links: [" "], linkedin: "", answers: { q1: "  " } },
    storage,
  );
  assert.equal(store.has(w1Ada), false);
  assert.equal(readDraft(w1Ada, storage), null);

  // Real progress is saved and restored cleanly.
  writeDraft(
    w1Ada,
    {
      body: "Built an AI research assistant",
      links: ["https://www.loom.com/share/123", ""],
      linkedin: "https://www.linkedin.com/posts/ada-123",
      answers: { q1: "Bot", q3: ["n8n", "Make"] },
    },
    storage,
  );
  assert.equal(hasDraftContent(readDraft(w1Ada, storage)), true);
  assert.deepEqual(readDraft(w1Ada, storage), {
    body: "Built an AI research assistant",
    links: ["https://www.loom.com/share/123", ""],
    linkedin: "https://www.linkedin.com/posts/ada-123",
    answers: { q1: "Bot", q3: ["n8n", "Make"] },
  });
  assert.equal(readDraft(w2Ada, storage), null);
  assert.equal(readDraft(w1Bob, storage), null);

  // Corrupted JSON in storage does not crash reads.
  store.set(w1Ada, "{bad json");
  assert.equal(readDraft(w1Ada, storage), null);

  // Clearing on successful submission removes the saved draft.
  writeDraft(
    w1Ada,
    { linkedin: "https://www.linkedin.com/posts/ada-123" },
    storage,
  );
  assert.ok(readDraft(w1Ada, storage));
  clearDraft(w1Ada, storage);
  assert.equal(readDraft(w1Ada, storage), null);
});
