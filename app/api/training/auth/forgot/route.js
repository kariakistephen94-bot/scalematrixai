import { isApplicationOriginAllowed } from "../../../../../lib/application-origin.js";
import {
  UNREGISTERED,
  createReset,
  failure,
  findStudent,
  json,
  readJson,
  siteOrigin,
} from "../../../../../lib/training-auth.js";
import { sendPasswordReset } from "../../../../../lib/training-email.js";
import { RESET_PATH, checkEmail } from "../../../../../lib/training-login.js";

// "Forgot password": emails a one-hour link to /training/reset to the registered address.
export async function POST(request) {
  if (!isApplicationOriginAllowed(request))
    return json({ error: "Please use the ScaleMatrix AI website." }, 403);
  const data = await readJson(request);
  if (!data) return json({ error: "Invalid request." }, 400);
  const { email, error } = checkEmail(data.email);
  if (error) return json({ error }, 400);
  try {
    const student = await findStudent(email);
    if (!student) return json({ error: UNREGISTERED, unregistered: true }, 404);
    const token = await createReset(student.id);
    if (!token)
      return json(
        {
          error:
            "We’ve already sent you several reset links in the last hour. Check your inbox and spam folder, or try again later.",
        },
        429,
      );
    const link = `${siteOrigin(request)}${RESET_PATH}?token=${token}`;
    if (!(await sendPasswordReset({ ...student, link })))
      return json(
        {
          error:
            "We couldn’t send the email just now. Please try again in a few minutes.",
        },
        502,
      );
    return json({ success: true });
  } catch (cause) {
    return failure(cause, "password reset request");
  }
}
