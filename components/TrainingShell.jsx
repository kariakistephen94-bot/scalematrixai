import Header from "./Header";
import Footer from "./Footer";
import MotionProvider from "./MotionProvider";

// Page frame for the class pages. `student` is the logged-in student, if any, for the header.
export default function TrainingShell({ children, skip, student = null }) {
  return (
    <>
      <MotionProvider />
      <div className="atmosphere" aria-hidden="true">
        <span></span>
        <span></span>
        <span></span>
      </div>
      <a className="skip" href="#content">
        {skip}
      </a>
      <Header page="training" student={student} />
      <main className="tr" id="content">
        {children}
      </main>
      <Footer policies={false} />
    </>
  );
}
