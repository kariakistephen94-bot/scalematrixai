import { redirect } from "next/navigation";
import TrainingShell from "../../../components/TrainingShell";
import TrainingLoginForm from "../../../components/TrainingLoginForm";
import { COMMUNITY_URL, TRAINING_TITLE } from "../../../lib/training.js";
import { safeNext } from "../../../lib/training-login.js";
import { currentStudent } from "../../../lib/training-student.js";
import "../training.css";

export const metadata = {
  title: `Student Login: ${TRAINING_TITLE}`,
  description:
    "Log in with the email you registered with to see your class notes, recordings and assignments.",
  alternates: { canonical: "/training/login" },
  robots: { index: false, follow: false },
};

export const viewport = { themeColor: "#f5f3ff" };

export default async function TrainingLogin({ searchParams }) {
  const next = safeNext((await searchParams).next);
  if (await currentStudent()) redirect(next);
  return (
    <TrainingShell skip="Skip to login">
      <section className="wrap tr-register">
        <div className="tr-registercopy">
          <div className="eyebrow">
            <span>⚡</span>
            STUDENT CLASSROOM
          </div>
          <h1>
            Log in to <em>your class</em>
          </h1>
          <p className="lede">
            Your study notes, class recordings and weekly assignments are all in
            one place. Log in with the email you registered with.
          </p>
          <ul className="tr-outcomes">
            <li>First time here? Enter your email, then create a password.</li>
            <li>Lecture notes and recordings for every week.</li>
            <li>Submit your assignment straight from each week’s page.</li>
          </ul>
          <a
            href={COMMUNITY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="tr-ghost"
          >
            Need help? Ask in the WhatsApp community ↗
          </a>
        </div>
        <div>
          <TrainingLoginForm next={next} />
        </div>
      </section>
    </TrainingShell>
  );
}
