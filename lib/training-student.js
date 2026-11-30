// Server components only: who is logged in on this request.
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, sessionStudent } from "./training-auth.js";
import { LOGIN_PATH } from "./training-login.js";
import { trainingDb } from "./training-db.js";

// { id, email, name } of the logged-in student, or null. Looked up once per request.
export const currentStudent = cache(async () => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    return await sessionStudent(token);
  } catch (cause) {
    console.error("Student login: session check failed:", cause?.message);
    return null;
  }
});

// The logged-in student, or a redirect to the login page that comes back to `next` afterwards.
export async function requireStudent(next) {
  const student = await currentStudent();
  if (!student) redirect(`${LOGIN_PATH}?next=${encodeURIComponent(next)}`);
  return student;
}

// Week numbers this student has submitted work for. Empty when unknown.
export async function submittedWeeks(registrationId) {
  try {
    const response = await trainingDb(
      `sm_training_submissions?registration_id=eq.${registrationId}&select=week`,
    );
    if (!response?.ok) return new Set();
    return new Set((await response.json()).map((row) => row.week));
  } catch {
    return new Set();
  }
}
