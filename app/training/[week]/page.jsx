import { notFound } from "next/navigation";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import TrainingShell from "../../../components/TrainingShell";
import LessonVideo from "../../../components/LessonVideo";
import TrainingSubmitForm from "../../../components/TrainingSubmitForm";
import AssignmentOpener from "../../../components/AssignmentOpener";
import { publishedWeek, publishedWeeks } from "../../../lib/training-db.js";
import { TRAINING_TITLE } from "../../../lib/training.js";
import { CLASSROOM_PATH } from "../../../lib/training-login.js";
import { requireStudent } from "../../../lib/training-student.js";
import {
  weekAssignments,
  weekFromSlug,
  weekPath,
  youtubeId,
} from "../../../lib/training-weeks.js";
import "../training.css";

export const viewport = { themeColor: "#f5f3ff" };

// Class pages are for logged-in students, not for search results.
export async function generateMetadata({ params }) {
  const week = weekFromSlug((await params).week);
  if (!week) return {};
  return {
    title: `Week ${week}: ${TRAINING_TITLE}`,
    description: `Recordings, lecture notes and the assignment for Week ${week}.`,
    robots: { index: false, follow: false },
  };
}

// Notes are written by the class owner. Links open in a new tab; screenshots open full size.
const markdown = {
  a: ({ node, ...props }) => (
    <a {...props} target="_blank" rel="noopener noreferrer" />
  ),
  img: ({ node, src, alt }) => (
    <a href={src} target="_blank" rel="noopener noreferrer" className="tr-shot">
      <img src={src} alt={alt || "Screenshot"} loading="lazy" />
    </a>
  ),
  table: ({ node, ...props }) => (
    <div className="tr-tablescroll">
      <table {...props} />
    </div>
  ),
};

const Notes = ({ children }) => (
  <div className="tr-notes">
    <Markdown remarkPlugins={[remarkGfm]} components={markdown}>
      {children}
    </Markdown>
  </div>
);

const Shell = ({ children, student }) => (
  <TrainingShell skip="Skip to lesson" student={student}>
    {children}
  </TrainingShell>
);

export default async function TrainingWeek({ params }) {
  const number = weekFromSlug((await params).week);
  if (!number) notFound();
  // Only logged-in students see the class material. Logging in comes straight back here.
  const student = await requireStudent(weekPath(number));
  const [{ week, unavailable }, weeks] = await Promise.all([
    publishedWeek(number),
    publishedWeeks(),
  ]);

  if (!week) {
    return (
      <Shell student={student}>
        <section className="wrap tr-week">
          <div className="eyebrow">
            <span>⚡</span>
            WEEK {number}
          </div>
          <h1>
            {unavailable ? (
              <>
                This page is <em>taking a break.</em>
              </>
            ) : (
              <>
                Week {number} is <em>not out yet.</em>
              </>
            )}
          </h1>
          <p className="lede">
            {unavailable
              ? "We couldn’t load this week’s material just now. Please try again in a few minutes."
              : "The recording, lecture notes and assignment will appear here once the class has run. They’ll show up in your classroom as soon as they’re ready."}
          </p>
          <WeekNav weeks={weeks} current={number} />
        </section>
      </Shell>
    );
  }

  const videos = (Array.isArray(week.videos) ? week.videos : [])
    .map((video) => ({ id: youtubeId(video?.url), title: video?.title || "" }))
    .filter((video) => video.id);
  const assignments = weekAssignments(week);
  const several = assignments.length > 1;
  // The first keeps #assignment, the address already shared with students.
  const anchor = (no) => (no === 1 ? "assignment" : `assignment-${no}`);

  return (
    <Shell student={student}>
      <section className="wrap tr-week">
        <div className="eyebrow">
          <span>⚡</span>
          WEEK {week.week} · FREE CLASS
        </div>
        <h1>{week.title}</h1>
        <nav className="tr-jump" aria-label="On this page">
          {videos.length > 0 && <a href="#recording">Recording</a>}
          {week.notes && <a href="#notes">Lecture notes</a>}
          {assignments.map(({ no }) => (
            <a key={no} href={`#${anchor(no)}`}>
              {several ? `Assignment ${no}` : "Assignment"}
            </a>
          ))}
        </nav>
      </section>

      {videos.length > 0 && (
        <section className="wrap tr-section tr-lesson" id="recording">
          <div className="sectionlabel">
            {videos.length === 1
              ? "RECORDING"
              : `RECORDING · ${videos.length} PARTS`}
          </div>
          <div className="tr-videos" data-parts={videos.length}>
            {videos.map(({ id, title }, index) => {
              const label =
                title || (videos.length > 1 ? `Part ${index + 1}` : week.title);
              return (
                <figure key={id}>
                  <LessonVideo id={id} title={label} />
                  <figcaption>
                    <strong>{label}</strong>
                    <a
                      href={`https://www.youtube.com/watch?v=${id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Watch on YouTube ↗
                    </a>
                  </figcaption>
                </figure>
              );
            })}
          </div>
        </section>
      )}

      {week.notes && (
        <section className="wrap tr-section tr-lesson" id="notes">
          <div className="sectionlabel">LECTURE NOTES</div>
          <Notes>{week.notes}</Notes>
        </section>
      )}

      {assignments.map(({ no, title, assignment, questions }) => (
        <section className="wrap tr-section tr-lesson" id={anchor(no)} key={no}>
          <details className="tr-assignbox">
            <summary>
              <span className="tr-assignhead">
                <span className="sectionlabel">
                  {several
                    ? `ASSIGNMENT ${no} OF ${assignments.length}`
                    : "ASSIGNMENT"}
                </span>
                {title && <span className="tr-assigntitle">{title}</span>}
              </span>
              <span className="tr-assigntoggle" aria-hidden="true" />
            </summary>
            <div className="tr-assign">
              <div>
                {assignment ? (
                  <Notes>{assignment}</Notes>
                ) : (
                  <p className="sectionintro">
                    {several
                      ? "Submit this assignment here. You can write your answer, paste links, or both."
                      : "Submit this week’s assignment or project here. You can write your answer, paste links, or both."}
                  </p>
                )}
              </div>
              <TrainingSubmitForm
                week={week.week}
                email={student.email}
                questions={questions}
                assignment={no}
                several={several}
              />
            </div>
          </details>
        </section>
      ))}
      {assignments.length > 0 && <AssignmentOpener />}

      <section className="wrap tr-section tr-lesson">
        <WeekNav weeks={weeks} current={week.week} />
      </section>
    </Shell>
  );
}

function WeekNav({ weeks, current }) {
  return (
    <nav className="tr-weeknav" aria-label="Published weeks">
      <span>ALL WEEKS</span>
      <a href={CLASSROOM_PATH}>← Your classroom</a>
      {weeks.map(({ week, title }) => (
        <a
          key={week}
          href={weekPath(week)}
          aria-current={week === current ? "page" : undefined}
        >
          <b>Week {week}</b>
          {title}
        </a>
      ))}
    </nav>
  );
}
