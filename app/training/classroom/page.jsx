import TrainingShell from "../../../components/TrainingShell";
import LogoutButton from "../../../components/LogoutButton";
import { publishedWeeks } from "../../../lib/training-db.js";
import {
  COMMUNITY_URL,
  FREE_WEEKS,
  START_DATE,
  TRAINING_TITLE,
} from "../../../lib/training.js";
import { CLASSROOM_PATH } from "../../../lib/training-login.js";
import {
  requireStudent,
  submittedWeeks,
} from "../../../lib/training-student.js";
import { weekPath } from "../../../lib/training-weeks.js";
import "../training.css";

export const metadata = {
  title: `Your Classroom: ${TRAINING_TITLE}`,
  description: "Your class notes, recordings and assignments.",
  robots: { index: false, follow: false },
};

export const viewport = { themeColor: "#f5f3ff" };

// Every week of the class: the curriculum for weeks not out yet, and a link to each published week.
function classWeeks(published) {
  const byNumber = new Map(
    FREE_WEEKS.map((week) => [week.week, { ...week, open: false }]),
  );
  for (const { week, title } of published)
    byNumber.set(week, { ...byNumber.get(week), week, title, open: true });
  return [...byNumber.values()].sort((a, b) => a.week - b.week);
}

export default async function TrainingClassroom() {
  const student = await requireStudent(CLASSROOM_PATH);
  const [published, submitted] = await Promise.all([
    publishedWeeks(),
    submittedWeeks(student.id),
  ]);
  const weeks = classWeeks(published);
  const first = String(student.name || "").split(/\s+/)[0];
  const openCount = weeks.filter((week) => week.open).length;

  return (
    <TrainingShell skip="Skip to your weeks" student={student}>
      <section className="wrap tr-week">
        <div className="eyebrow">
          <span>⚡</span>
          STUDENT CLASSROOM
        </div>
        <h1>
          Welcome{first ? `, ${first}` : ""}. <em>Let’s build.</em>
        </h1>
        <p className="lede">
          {openCount
            ? "Open a week for its recording, lecture notes and assignment. Submit your assignment from the bottom of each week’s page."
            : `Classes start ${START_DATE}. Each week’s recording, lecture notes and assignment appear here after the live class.`}
        </p>
        <div className="tr-classbar">
          <span>
            Logged in as <strong>{student.email}</strong>
          </span>
          <a href={COMMUNITY_URL} target="_blank" rel="noopener noreferrer">
            WhatsApp community ↗
          </a>
          <LogoutButton className="tr-inline" />
        </div>
      </section>

      <section className="wrap tr-section tr-lesson">
        <div className="sectionlabel">YOUR WEEKS</div>
        <ol className="tr-classweeks">
          {weeks.map((week) => {
            const done = submitted.has(week.week);
            return (
              <li key={week.week} data-open={week.open}>
                <div>
                  <span className="tr-weekno">WEEK {week.week}</span>
                  <h2>{week.title}</h2>
                  {week.summary && <p>{week.summary}</p>}
                  {week.project && (
                    <p className="tr-classproject">
                      Project: <strong>{week.project}</strong>
                    </p>
                  )}
                </div>
                <div className="tr-classstatus">
                  {week.open ? (
                    <>
                      <span data-done={done}>
                        {done ? "✓ Assignment submitted" : "Assignment open"}
                      </span>
                      <a href={weekPath(week.week)} className="button small">
                        Open Week {week.week}
                        <span>→</span>
                      </a>
                    </>
                  ) : (
                    <span>Opens after the live class</span>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </section>
    </TrainingShell>
  );
}
