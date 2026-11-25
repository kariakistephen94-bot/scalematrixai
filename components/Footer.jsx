import Logo from "./Logo";
import { SOCIALS } from "../lib/seo.js";

// `policies` shows the policy buttons; they need SiteDialogs + SiteInteractions on the page.
export default function Footer({ policies = true }) {
  return (
    <footer>
      <div className="wrap footer-big">
        <Logo id="logo-foot" className="mega" reveal />
      </div>
      <div className="wrap footer-row">
        <p>© 2026 ScaleMatrix AI. All rights reserved.</p>
        <div>
          <a href="/training">Free AI Training</a>
          <span> / </span>
          {SOCIALS.map(({ name, href }, index) => (
            <span key={name}>
              <a href={href} target="_blank" rel="me noopener noreferrer">
                {name}
              </a>
              {(policies || index < SOCIALS.length - 1) && <span> / </span>}
            </span>
          ))}
          {policies && (
            <>
              <button data-policy="privacy">Privacy Policy</button>
              <span> / </span>
              <button data-policy="terms">Terms of Service</button>
            </>
          )}
        </div>
      </div>
    </footer>
  );
}
