"use client";

import { useMotionPrefs } from "./motion-context";

export default function PauseButton() {
  const { paused, reduced, togglePaused } = useMotionPrefs();
  return (
    <button
      type="button"
      className="pause-btn"
      onClick={togglePaused}
      aria-pressed={paused}
      title={
        reduced
          ? "Your system already requests reduced motion"
          : "Pause or resume page motion"
      }
    >
      <svg
        className="pause-glyph"
        width="10"
        height="10"
        viewBox="0 0 10 10"
        aria-hidden="true"
      >
        {paused ? (
          <path d="M2 1 L9 5 L2 9 Z" fill="currentColor" />
        ) : (
          <>
            <rect x="1.5" y="1" width="2.4" height="8" fill="currentColor" />
            <rect x="6.1" y="1" width="2.4" height="8" fill="currentColor" />
          </>
        )}
      </svg>
      {paused ? "Resume" : "Pause"}<span className="pause-word"> motion</span>
    </button>
  );
}
