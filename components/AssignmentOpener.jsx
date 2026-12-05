"use client";

import { useEffect } from "react";

// Assignments start collapsed. A link to one (#assignment, #assignment-2, from the
// jump links or a link shared in the group) opens it, so students land on the form.
export default function AssignmentOpener() {
  useEffect(() => {
    function open(hash) {
      if (!/^#assignment(-\d+)?$/.test(hash)) return;
      const box = document.querySelector(`${hash} details`);
      if (box) box.open = true;
    }
    function onClick(event) {
      const link = event.target.closest?.('a[href^="#assignment"]');
      if (link) open(link.getAttribute("href"));
    }
    const onHash = () => open(window.location.hash);
    onHash();
    window.addEventListener("hashchange", onHash);
    document.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("hashchange", onHash);
      document.removeEventListener("click", onClick);
    };
  }, []);
  return null;
}
