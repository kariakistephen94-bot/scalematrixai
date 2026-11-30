import { isApplicationOriginAllowed } from "../../../../../lib/application-origin.js";
import {
  UNREGISTERED,
  createAccount,
  failure,
  findStudent,
  firstName,
  json,
  readJson,
  sessionCookie,
  startSession,
} from "../../../../../lib/training-auth.js";
import {
  checkEmail,
  passwordProblem,
} from "../../../../../lib/training-login.js";

// A registered student's first login: they choose their password and are logged in.
// Only works once per student; after that, the password is changed through a reset link.
export async function POST(request) {
  if (!isApplicationOriginAllowed(request))
    return json(
      { error: "Please log in from the ScaleMatrix AI website." },
      403,
    );
  const data = await readJson(request);
  if (!data) return json({ error: "Invalid request." }, 400);
  const { email, error } = checkEmail(data.email);
  if (error) return json({ error }, 400);
  const problem = passwordProblem(data.password, data.confirm);
  if (problem) return json({ error: problem }, 400);
  try {
    const student = await findStudent(email);
    if (!student) return json({ error: UNREGISTERED, unregistered: true }, 404);
    if (!(await createAccount(student.id, data.password)))
      return json(
        {
          error:
            "This email already has a password. Log in with it, or use “Forgot password” to set a new one.",
          hasPassword: true,
        },
        409,
      );
    const token = await startSession(student.id);
    return json(
      { success: true, name: firstName(student.name) },
      200,
      sessionCookie(request, token),
    );
  } catch (cause) {
    return failure(cause, "password setup");
  }
}
