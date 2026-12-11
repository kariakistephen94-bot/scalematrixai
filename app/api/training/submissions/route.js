import { isApplicationOriginAllowed } from "../../../../lib/application-origin.js";
import {
  readSessionToken,
  sessionStudent,
} from "../../../../lib/training-auth.js";
import { trainingDb } from "../../../../lib/training-db.js";
import {
  MAX_SUBMISSIONS_PER_WEEK,
  SUBMISSION_LIMITS,
  parseIdentity,
  parseSubmission,
  weekAssignments,
} from "../../../../lib/training-weeks.js";

const json = (body, status = 200) => Response.json(body, { status });

// Rows of a GET. Throws when the database is not configured, unreachable or refuses the query.
async function rows(path) {
  const response = await trainingDb(path);
  if (!response) throw new Error("not configured");
  if (!response.ok) throw new Error(`database answered ${response.status}`);
  return response.json();
}

const loggedOut = () =>
  json(
    {
      error: "Your login has expired. Log in again to submit your work.",
      loggedOut: true,
    },
    401,
  );

// Assignment and project submissions from /training/week-N.
// Only logged-in students can submit; the work is saved against the student the session belongs to.
export async function POST(request) {
  if (!isApplicationOriginAllowed(request))
    return json(
      { error: "Please submit from the ScaleMatrix AI website." },
      403,
    );
  let data;
  try {
    const body = await request.text();
    if (body.length > SUBMISSION_LIMITS.request)
      return json(
        {
          error:
            "Your submission is too large to send. Shorten your longest answers, or put them in a document and add its link.",
        },
        413,
      );
    data = JSON.parse(body);
  } catch {
    return json({ error: "Invalid submission." }, 400);
  }
  // Hidden field real students never fill in. Bots get a quiet success and nothing is stored.
  if (data && typeof data.website === "string" && data.website.trim())
    return json({ success: true });

  const token = readSessionToken(request.headers.get("cookie"));
  if (!token) return loggedOut();

  try {
    const student = await sessionStudent(token);
    if (!student) return loggedOut();
    // The email always comes from the login, never from what the page sent.
    data =
      data && typeof data === "object"
        ? { ...data, email: student.email }
        : data;
    const identity = parseIdentity(data);
    if (identity.error) return json({ error: identity.error }, 400);
    const { week, assignment } = identity;
    const weekQuery = `sm_training_weeks?week=eq.${week}&published=is.true&select=week,questions`;
    // Weeks carry several assignments once migration 005 has been run. Before that there is only Assignment 1.
    let weeks = await rows(`${weekQuery},extra_assignments`).catch(() => null);
    const several = Boolean(weeks);
    if (!weeks) weeks = await rows(weekQuery);
    if (!weeks.length)
      return json(
        { error: `Week ${week} is not open for submissions yet.` },
        404,
      );
    const chosen = weekAssignments(weeks[0])[assignment - 1];
    if (!chosen)
      return json(
        {
          error: `Week ${week} has no Assignment ${assignment}. Reload the page and try again.`,
        },
        404,
      );
    // Answers are checked against the questions as they are now, not as the page had them when it loaded.
    const { submission, error, field } = parseSubmission(
      data,
      chosen.questions,
    );
    if (error) return json({ error, field }, 400);
    const { body, links, linkedin_url, answers } = submission;
    const earlier = await rows(
      `sm_training_submissions?week=eq.${week}&registration_id=eq.${student.id}&select=id${several ? `&assignment_no=eq.${assignment}` : ""}`,
    );
    if (earlier.length >= MAX_SUBMISSIONS_PER_WEEK)
      return json(
        {
          error:
            "You have already submitted several times for this assignment. Message us in the community if you need to send something else.",
        },
        429,
      );
    const saved = await trainingDb("sm_training_submissions", {
      method: "POST",
      body: {
        week,
        registration_id: student.id,
        body,
        links,
        linkedin_url,
        answers,
        ...(several ? { assignment_no: assignment } : {}),
      },
      prefer: "return=minimal",
    });
    if (!saved.ok) throw new Error(`database answered ${saved.status}`);
    return json({
      success: true,
      name: String(student.name || "").split(/\s+/)[0],
      resubmission: earlier.length > 0,
    });
  } catch (cause) {
    console.error("Training submission not saved:", cause?.message);
    return json(
      { error: "We couldn’t save your submission. Please try again." },
      cause?.message === "not configured" ? 503 : 502,
    );
  }
}
