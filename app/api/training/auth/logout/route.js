import { isApplicationOriginAllowed } from "../../../../../lib/application-origin.js";
import {
  endSession,
  json,
  readSessionToken,
  sessionCookie,
} from "../../../../../lib/training-auth.js";

// Ends this browser's session. The cookie is cleared even if the database can't be reached.
export async function POST(request) {
  if (!isApplicationOriginAllowed(request))
    return json(
      { error: "Please log out from the ScaleMatrix AI website." },
      403,
    );
  try {
    await endSession(readSessionToken(request.headers.get("cookie")));
  } catch (cause) {
    console.error("Student login: logout failed:", cause?.message);
  }
  return json({ success: true }, 200, sessionCookie(request, null));
}
