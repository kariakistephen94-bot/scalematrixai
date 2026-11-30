import { isApplicationOriginAllowed } from "../../../../../lib/application-origin.js";
import {
  endAllSessions,
  failure,
  isToken,
  json,
  readJson,
  redeemReset,
  sessionCookie,
  setPassword,
  startSession,
} from "../../../../../lib/training-auth.js";
import { passwordProblem } from "../../../../../lib/training-login.js";

const expired = () =>
  json(
    {
      error:
        "This reset link has expired or was already used. Ask for a new one.",
      expired: true,
    },
    400,
  );

// Sets a new password from an emailed reset link, logs out every other browser, and logs this one in.
export async function POST(request) {
  if (!isApplicationOriginAllowed(request))
    return json({ error: "Please use the ScaleMatrix AI website." }, 403);
  const data = await readJson(request);
  if (!data) return json({ error: "Invalid request." }, 400);
  if (!isToken(data.token)) return expired();
  const problem = passwordProblem(data.password, data.confirm);
  if (problem) return json({ error: problem }, 400);
  try {
    const registrationId = await redeemReset(data.token);
    if (!registrationId) return expired();
    await setPassword(registrationId, data.password);
    await endAllSessions(registrationId);
    const token = await startSession(registrationId);
    return json({ success: true }, 200, sessionCookie(request, token));
  } catch (cause) {
    return failure(cause, "password reset");
  }
}
