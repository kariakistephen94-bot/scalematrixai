import { isApplicationOriginAllowed } from "../../../../../lib/application-origin.js";
import {
  UNREGISTERED,
  failure,
  findAccount,
  findStudent,
  json,
  readJson,
} from "../../../../../lib/training-auth.js";
import { checkEmail } from "../../../../../lib/training-login.js";

// First step of /training/login: is this a registered student, and have they set a password yet?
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
  try {
    const student = await findStudent(email);
    if (!student) return json({ error: UNREGISTERED, unregistered: true }, 404);
    return json({ hasPassword: Boolean(await findAccount(student.id)) });
  } catch (cause) {
    return failure(cause, "lookup");
  }
}
