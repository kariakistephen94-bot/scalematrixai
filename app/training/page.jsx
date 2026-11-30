import Header from "../../components/Header";
import Footer from "../../components/Footer";
import MotionProvider from "../../components/MotionProvider";
import {
  REGISTER_PATH,
  REGISTRATION_OPEN,
  START_DATE,
  TRAINING_TITLE,
  TRAINING_DESCRIPTION,
  FACTS,
  FREE_WEEKS,
  RHYTHM,
  PHASES,
  OUTCOMES,
  PORTFOLIO,
  TRAINING_FAQ,
} from "../../lib/training.js";
import { LOGIN_PATH } from "../../lib/training-login.js";
import "./training.css";

export const metadata = {
  title: TRAINING_TITLE,
  description: TRAINING_DESCRIPTION,
  alternates: { canonical: "/training" },
  openGraph: {
    type: "website",
    url: "/training",
    title: TRAINING_TITLE,
    description: TRAINING_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: TRAINING_TITLE,
    description: TRAINING_DESCRIPTION,
  },
};

export const viewport = { themeColor: "#f5f3ff" };

function JoinButton({ children, className = "" }) {
  return (
    <a href={REGISTER_PATH} className={`button ${className}`} data-magnetic>
      {REGISTRATION_OPEN ? children : "Registration Closed"}
      <span>→</span>
    </a>
  );
}

export default function Training() {
  return (
    <>
      <MotionProvider />
      <div className="atmosphere" aria-hidden="true">
        <span></span>
        <span></span>
        <span></span>
      </div>
      <a className="skip" href="#free">
        Skip to curriculum
      </a>
      <Header page="training" />
      <main className="tr">
        {/* Hero */}
        <section className="wrap tr-hero">
          <div className="eyebrow" data-reveal>
            <span>⚡</span>
            {REGISTRATION_OPEN
              ? "FREE 5-WEEK CLASS · 100% FREE"
              : "FREE 5-WEEK CLASS · REGISTRATION CLOSED"}
          </div>
          <h1 data-reveal style={{ "--d": "80ms" }}>
            AI Automation &amp; <em>Engineering</em> Class
          </h1>
          <p className="tr-start" data-reveal style={{ "--d": "120ms" }}>
            <i aria-hidden="true"></i>
            Classes start <strong>{START_DATE}</strong>
            {!REGISTRATION_OPEN && " · Registration Closed"}
          </p>
          <p className="lede" data-reveal style={{ "--d": "160ms" }}>
            Go from AI beginner to building practical AI-powered solutions. Five
            weeks, five working projects, and the foundation of our 24-week AI
            Engineering &amp; Automation Masterclass.
          </p>
          <div className="benefits" data-reveal style={{ "--d": "240ms" }}>
            <span>✓ Beginner-friendly</span>
            <span>✓ Hands-on projects</span>
            <span>✓ Build as you learn</span>
          </div>
          <div className="tr-cta" data-reveal style={{ "--d": "320ms" }}>
            <JoinButton className="primary">
              Register For The Free Course
            </JoinButton>
            <a href="#free" className="tr-ghost">
              See the curriculum ↓
            </a>
          </div>
          <p className="tr-studentlink" data-reveal style={{ "--d": "360ms" }}>
            Already registered?{" "}
            <a href={LOGIN_PATH}>Log in to your classroom →</a>
          </p>
          <dl className="tr-facts" data-reveal style={{ "--d": "400ms" }}>
            {FACTS.map(({ value, unit, label }) => (
              <div key={label}>
                <dt>
                  {value} <small>{unit}</small>
                </dt>
                <dd>{label}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Free 5 weeks */}
        <section className="wrap tr-section" id="free">
          <div className="sectionlabel">THE FREE CLASS · WEEKS 1–5</div>
          <h2>
            Five weeks. <em>Five builds.</em>
          </h2>
          <p className="sectionintro">
            Every week ends with something that works. By Week 5 you will have
            built and demoed an AI lead qualification and follow-up system.
          </p>
          <ol className="tr-weeks">
            {FREE_WEEKS.map(
              ({ week, title, summary, topics, project, projectNote }) => (
                <li key={week} data-reveal>
                  <div className="tr-weekhead">
                    <span className="tr-weekno">WEEK {week}</span>
                    <h3>{title}</h3>
                    <p>{summary}</p>
                  </div>
                  <ul className="tr-topics">
                    {topics.map((topic) => (
                      <li key={topic}>{topic}</li>
                    ))}
                  </ul>
                  <div className="tr-project">
                    <span>PROJECT</span>
                    <strong>{project}</strong>
                    <p>{projectNote}</p>
                  </div>
                </li>
              ),
            )}
          </ol>
        </section>

        {/* Weekly rhythm */}
        <section className="wrap tr-section" id="rhythm">
          <div className="sectionlabel">HOW A WEEK RUNS</div>
          <h2>
            Learn it, build it, <em>get feedback.</em>
          </h2>
          <p className="sectionintro">
            A steady weekly rhythm of recorded lessons, live teaching, live
            coding, assignments and mentorship. Recommended commitment: 4–6
            hours a day.
          </p>
          <ol className="tr-rhythm" data-reveal>
            {RHYTHM.map(({ day, activity, output }) => (
              <li key={day}>
                <span>{day}</span>
                <strong>{activity}</strong>
                <p>{output}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Full roadmap */}
        <section className="wrap tr-section" id="roadmap">
          <div className="sectionlabel">THE FULL 24-WEEK MASTERCLASS</div>
          <h2>
            Where the free class <em>leads.</em>
          </h2>
          <p className="sectionintro">
            The free foundation is Phase 1 of a six-month, project-based
            programme that teaches you to build, deploy and sell practical AI
            solutions. Weeks 1–5 are free; the paid programme (Weeks 6–24) is
            ₦150,000. Open a phase to see its weeks.
          </p>
          <div className="tr-phases">
            {PHASES.map(({ phase, name, weeks, access, focus, modules }) => (
              <details key={phase} open={phase === 1} data-reveal>
                <summary>
                  <span className="tr-phaseno">0{phase}</span>
                  <span className="tr-phasemain">
                    <strong>{name}</strong>
                    <span>{focus}</span>
                  </span>
                  <span className="tr-phasemeta">
                    <span>{weeks}</span>
                    <b data-access={access}>{access}</b>
                  </span>
                </summary>
                <ul>
                  {modules.map(({ week, title, project }) => (
                    <li key={week}>
                      <span>W{week}</span>
                      <strong>{title}</strong>
                      <em>{project}</em>
                    </li>
                  ))}
                </ul>
              </details>
            ))}
          </div>
        </section>

        {/* Outcomes */}
        <section className="wrap tr-section" id="outcomes">
          <div className="sectionlabel">GRADUATE OUTCOMES</div>
          <h2>
            What you will be <em>able to do.</em>
          </h2>
          <p className="sectionintro">
            Not just a course about using AI tools. It is a practical pathway to
            becoming an AI builder who can engineer useful solutions and
            communicate their value.
          </p>
          <ul className="tr-outcomes" data-reveal>
            {OUTCOMES.map((outcome) => (
              <li key={outcome}>{outcome}</li>
            ))}
          </ul>
        </section>

        {/* Portfolio */}
        <section className="wrap tr-section" id="projects">
          <div className="sectionlabel">PORTFOLIO ROADMAP</div>
          <h2>
            Eight projects you can <em>show.</em>
          </h2>
          <p className="sectionintro">
            Across the full masterclass, every phase produces working portfolio
            projects, each with a problem, target user, architecture, demo and
            business value.
          </p>
          <ol className="tr-portfolio">
            {PORTFOLIO.map(({ name, skills }, index) => (
              <li key={name} data-reveal>
                <span>{String(index + 1).padStart(2, "0")}</span>
                <h3>{name}</h3>
                <p>{skills}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* FAQ */}
        <section className="wrap tr-section faq" id="faq">
          <div className="sectionlabel">GOOD TO KNOW</div>
          <h2>Questions, answered.</h2>
          <div className="faq-list">
            {TRAINING_FAQ.map(({ q, a }) => (
              <article key={q}>
                <h3>{q}</h3>
                <p>{a}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Final CTA */}
        <section className="wrap tr-section" id="join">
          <div className="tr-join" data-reveal>
            <div className="sectionlabel">
              {REGISTRATION_OPEN
                ? `STARTS ${START_DATE.toUpperCase()} · 100% FREE`
                : `STARTS ${START_DATE.toUpperCase()} · REGISTRATION CLOSED`}
            </div>
            <h2>
              {REGISTRATION_OPEN ? (
                <>
                  Learn to build AI, <em>and to sell what you build.</em>
                </>
              ) : (
                <>
                  Registration is <em>now closed.</em>
                </>
              )}
            </h2>
            <p className="sectionintro">
              {REGISTRATION_OPEN
                ? `The free class starts on ${START_DATE}. Register with your email and we’ll send your confirmation, the class schedule and joining details straight to your inbox.`
                : `Registration for the free class starting ${START_DATE} has now closed. If you already registered, please check your inbox for the class schedule and joining details.`}
            </p>
            <JoinButton className="primary">
              Register For The Free Course
            </JoinButton>
            <p className="micro">
              <span
                className={REGISTRATION_OPEN ? "tinygreen" : "tinyred"}
              ></span>
              {REGISTRATION_OPEN
                ? "Takes about a minute. 100% free."
                : `Registration has closed. Classes start ${START_DATE}.`}
            </p>
          </div>
        </section>
      </main>
      <Footer policies={false} />
    </>
  );
}
