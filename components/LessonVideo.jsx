"use client";
import { useState } from "react";

// Click-to-load: YouTube's player (and its tracking) is only loaded once the student presses play.
export default function LessonVideo({ id, title }) {
  const [playing, setPlaying] = useState(false);
  if (playing) {
    return (
      <iframe
        className="tr-videoframe"
        src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
        title={title}
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
      />
    );
  }
  return (
    <button
      type="button"
      className="tr-videoframe tr-videoplay"
      onClick={() => setPlaying(true)}
      aria-label={`Play: ${title}`}
    >
      <img
        src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`}
        alt=""
        loading="lazy"
      />
      <span aria-hidden="true">▶</span>
    </button>
  );
}
