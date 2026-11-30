import TrainingShell from "../../../components/TrainingShell";
import TrainingForgotForm from "../../../components/TrainingForgotForm";
import { TRAINING_TITLE } from "../../../lib/training.js";
import "../training.css";

export const metadata = {
  title: `Forgot Password: ${TRAINING_TITLE}`,
  description: "Get a link to set a new password for your class login.",
  robots: { index: false, follow: false },
};

export const viewport = { themeColor: "#f5f3ff" };

export default function TrainingForgot() {
  return (
    <TrainingShell skip="Skip to form">
      <section className="wrap tr-register tr-authsingle">
        <TrainingForgotForm />
      </section>
    </TrainingShell>
  );
}
