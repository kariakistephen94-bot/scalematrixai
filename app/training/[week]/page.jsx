import { notFound } from "next/navigation";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import Header from "../../../components/Header";
import Footer from "../../../components/Footer";
import MotionProvider from "../../../components/MotionProvider";
import LessonVideo from "../../../components/LessonVideo";
import TrainingSubmitForm from "../../../components/TrainingSubmitForm";
import { publishedWeek, publishedWeeks } from "../../../lib/training-db.js";
import { TRAINING_TITLE } from "../../../lib/training.js";
import {
  weekFromSlug,
  weekPath,
  youtubeId,
} from "../../../lib/training-weeks.js";
import "../training.css";

export const viewport = { themeColor: "#f5f3ff" };

// Class pages are for students with the link, not for search results.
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

function Shell({ children }) {
  return (
    <>
      <MotionProvider />
      <div className="atmosphere" aria-hidden="true">
        <span></span>
        <span></span>
        <span></span>
      </div>
      <a className="skip" href="#lesson">
        Skip to lesson
      </a>
      <Header page="training" />
      <main className="tr" id="lesson">
        {children}
      </main>
      <Footer policies={false} />
    </>
  );
}

export default async function TrainingWeek({ params }) {
  const number = weekFromSlug((await params).week);
  if (!number) notFound();
  const [{ week, unavailable }, weeks] = await Promise.all([
    publishedWeek(number),
    publishedWeeks(),
  ]);

  if (!week) {
    return (
      <Shell>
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
              : "The recording, lecture notes and assignment will appear here once the class has run. The link will be shared in the community group."}
          </p>
          <WeekNav weeks={weeks} current={number} />
        </section>
      </Shell>
    );
  }

  const videos = (Array.isArray(week.videos) ? week.videos : [])
    .map((video) => ({ id: youtubeId(video?.url), title: video?.title || "" }))
    .filter((video) => video.id);

  return (
    <Shell>
      <section className="wrap tr-week">
        <div className="eyebrow">
          <span>⚡</span>
          WEEK {week.week} · FREE CLASS
        </div>
        <h1>{week.title}</h1>
        <nav className="tr-jump" aria-label="On this page">
          {videos.length > 0 && <a href="#recording">Recording</a>}
          {week.notes && <a href="#notes">Lecture notes</a>}
          <a href="#assignment">Assignment</a>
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

      <section className="wrap tr-section tr-lesson" id="assignment">
        <div className="sectionlabel">ASSIGNMENT</div>
        <div className="tr-assign">
          <div>
            {week.assignment ? (
              <Notes>{week.assignment}</Notes>
            ) : (
              <p className="sectionintro">
                Submit this week’s assignment or project here. You can write
                your answer, paste links, or both.
              </p>
            )}
          </div>
          <TrainingSubmitForm
            week={week.week}
            questions={Array.isArray(week.questions) ? week.questions : []}
          />
        </div>
      </section>

      <section className="wrap tr-section tr-lesson">
        <WeekNav weeks={weeks} current={week.week} />
      </section>
    </Shell>
  );
}

function WeekNav({ weeks, current }) {
  if (!weeks.length) return null;
  return (
    <nav className="tr-weeknav" aria-label="Published weeks">
      <span>ALL WEEKS</span>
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
