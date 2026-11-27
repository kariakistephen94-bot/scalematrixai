import Header from "../../../components/Header";
import Footer from "../../../components/Footer";
import MotionProvider from "../../../components/MotionProvider";
import TrainingRegisterForm from "../../../components/TrainingRegisterForm";
import { START_DATE, TRAINING_TITLE } from "../../../lib/training.js";
import "../training.css";

const title = `Register: ${TRAINING_TITLE}`;
const description = `Register for the free 5-week AI Automation & Engineering class starting ${START_DATE}. We email your confirmation, the class schedule and joining details.`;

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
        Skip to registration form
      </a>
      <Header page="training" />
      <main className="tr">
        <section className="wrap tr-register">
          <div className="tr-registercopy">
            <div className="eyebrow">
              <span>⚡</span>
              FREE 5-WEEK CLASS · STARTS {START_DATE.toUpperCase()}
            </div>
            <h1>
              Register for the <em>free course</em>
            </h1>
            <p className="lede">
              Save your place and we’ll email you everything you need, so you
              never miss an update in a busy group chat.
            </p>
            <ul className="tr-outcomes">
              <li>A confirmation email as soon as you register.</li>
              <li>The class schedule and joining details in your inbox.</li>
              <li>Five weeks, five working projects, 100% free.</li>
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
