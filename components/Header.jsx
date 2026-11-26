import Logo from "./Logo";
import { COMMUNITY_URL, START_DATE } from "../lib/training.js";

// `page` is "home" (full section nav) or "training" (logo and join button only).
export default function Header({ page = "home" }) {
  const onTraining = page === "training";
  return (
    <header className="site-header" data-scrolled="false" data-hidden="false">
      <nav className="wrap">
        <a
          className="brand"
          href={onTraining ? "/training" : "#"}
          aria-label="ScaleMatrix AI, back to top"
        >
          <Logo id="logo-head" className="wordmark" />
        </a>
        <div className="navlinks">
          {!onTraining && (
            <>
              <a href="#results">Results</a>
              <a href="#system">The System</a>
              <a href="#work">Our Work</a>
              <a href="/training">Training</a>
              <a href="#faq">FAQ</a>
              <a href="#application">Apply</a>
            </>
          )}
        </div>
        <div className="navright">
          {onTraining ? (
            <>
              <span className="availability">
                <i></i>
                Free class starts {START_DATE}
              </span>
              <a
                href={COMMUNITY_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="button small"
                data-magnetic
              >
                Join Free Class
                <span>↗</span>
              </a>
            </>
          ) : (
            <>
              <span className="availability">
                <i></i>
                Accepting new partners
              </span>
              <a href="#application" className="button small" data-magnetic>
                Book A Demo Call
                <span>↗</span>
              </a>
            </>
          )}
        </div>
      </nav>
      <div className="page-progress" aria-hidden="true"></div>
    </header>
  );
}
