import { isApplicationOriginAllowed } from "../../../../../lib/application-origin.js";
import {
  UNREGISTERED,
  failure,
  findAccount,
  findStudent,
  firstName,
  json,
  lockedMinutes,
  readJson,
  recordFailedLogin,
  recordLogin,
  sessionCookie,
  startSession,
  verifyPassword,
} from "../../../../../lib/training-auth.js";
import { PASSWORD_MAX, checkEmail } from "../../../../../lib/training-login.js";

const locked = (minutes) =>
  json(
    {
      error: `Too many wrong passwords. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}, or use “Forgot password” to set a new one.`,
      locked: true,
    },
    429,
  );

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
  const { password } = data;
  if (typeof password !== "string" || !password)
    return json({ error: "Enter your password." }, 400);
  if (password.length > PASSWORD_MAX)
    return json({ error: "That password isn’t right." }, 401);
  try {
    const student = await findStudent(email);
    if (!student) return json({ error: UNREGISTERED, unregistered: true }, 404);
    const account = await findAccount(student.id);
    if (!account)
      return json(
        {
          error: "You haven’t set a password yet. Create one to log in.",
          needsPassword: true,
        },
        409,
      );
    const wait = lockedMinutes(account);
    if (wait) return locked(wait);
    if (!(await verifyPassword(password, account.password_hash))) {
      const lockedFor = await recordFailedLogin(account);
      if (lockedFor) return locked(lockedFor);
      return json(
        {
          error:
            "That password isn’t right. Try again, or use “Forgot password” to set a new one.",
        },
        401,
      );
    }
    await recordLogin(student.id);
    const token = await startSession(student.id);
    return json(
      { success: true, name: firstName(student.name) },
      200,
      sessionCookie(request, token),
    );
  } catch (cause) {
    return failure(cause, "login");
  }
}
