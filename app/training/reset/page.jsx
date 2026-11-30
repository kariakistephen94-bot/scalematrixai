import TrainingShell from "../../../components/TrainingShell";
import TrainingResetForm from "../../../components/TrainingResetForm";
import { TRAINING_TITLE } from "../../../lib/training.js";
import "../training.css";

export const metadata = {
  title: `New Password: ${TRAINING_TITLE}`,
  description: "Set a new password for your class login.",
  robots: { index: false, follow: false },
  // The reset token is in this page's address; don't pass it on to linked sites.
  referrer: "no-referrer",
};

export const viewport = { themeColor: "#f5f3ff" };

export default async function TrainingReset({ searchParams }) {
  const { token } = await searchParams;
  return (
    <TrainingShell skip="Skip to form">
      <section className="wrap tr-register tr-authsingle">
        <TrainingResetForm token={typeof token === "string" ? token : ""} />
      </section>
    </TrainingShell>
  );
}
