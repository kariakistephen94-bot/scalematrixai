import Header from "../../../components/Header";
import Footer from "../../../components/Footer";
import MotionProvider from "../../../components/MotionProvider";
import TrainingRegisterForm from "../../../components/TrainingRegisterForm";
import {
  COMMUNITY_URL,
  REGISTRATION_OPEN,
  START_DATE,
  TRAINING_TITLE,
} from "../../../lib/training.js";
import "../training.css";

const title = REGISTRATION_OPEN
  ? `Register: ${TRAINING_TITLE}`
  : `Registration Closed: ${TRAINING_TITLE}`;
const description = REGISTRATION_OPEN
  ? `Register for the free 5-week AI Automation & Engineering class starting ${START_DATE}. We email your confirmation, the class schedule and joining details.`
  : `Registration for the free 5-week AI Automation & Engineering class starting ${START_DATE} has closed.`;

export const metadata = {
  title,
  description,
  alternates: { canonical: "/training/register" },
  openGraph: {
    type: "website",
    url: "/training/register",
    title,
    description,
  },
  twitter: { card: "summary_large_image", title, description },
};

export const viewport = { themeColor: "#f5f3ff" };

export default function TrainingRegister() {
  return (
    <>
      <MotionProvider />
      <div className="atmosphere" aria-hidden="true">
        <span></span>
        <span></span>
        <span></span>
      </div>
      <a className="skip" href="#register">
        {REGISTRATION_OPEN ? "Skip to registration form" : "Skip to notice"}
      </a>
      <Header page="training" />
      <main className="tr">
        <section className="wrap tr-register">
          <div className="tr-registercopy">
            <div className="eyebrow">
              <span>⚡</span>
              {REGISTRATION_OPEN
                ? `FREE 5-WEEK CLASS · STARTS ${START_DATE.toUpperCase()}`
                : `FREE 5-WEEK CLASS · REGISTRATION CLOSED`}
            </div>
            <h1>
              {REGISTRATION_OPEN ? (
                <>
                  Register for the <em>free course</em>
                </>
              ) : (
                <>
                  Registration has <em>closed</em>
                </>
              )}
            </h1>
            <p className="lede">
              {REGISTRATION_OPEN
                ? "Save your place and we’ll email you everything you need, so you never miss an update in a busy group chat."
                : `Registration for the free 5-week class starting ${START_DATE} is now closed. If you already registered, your spot is saved and details have been sent to your email.`}
            </p>
            <ul className="tr-outcomes">
              {REGISTRATION_OPEN ? (
                <>
                  <li>A confirmation email as soon as you register.</li>
                  <li>The class schedule and joining details in your inbox.</li>
                  <li>Five weeks, five working projects, 100% free.</li>
                </>
              ) : (
                <>
                  <li>Classes begin on {START_DATE}.</li>
                  <li>Registered students: check your email for the schedule and links.</li>
                  <li>Missed registration? Join our WhatsApp community for upcoming cohorts.</li>
                </>
              )}
            </ul>
            <a href="/training" className="tr-ghost">
              ← See the full curriculum
            </a>
          </div>
          <div id="register">
            <TrainingRegisterForm />
          </div>
        </section>
      </main>
      <Footer policies={false} />
    </>
  );
}
