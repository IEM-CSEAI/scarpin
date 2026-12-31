"use client";

import { useEffect, useRef, useState } from "react";

export function ThemeMusic() {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    const player = audio.current;
    if (!player) return;

    player.volume = 0.16;
    // Audible autoplay depends on the browser's policy for this page.
    void player.play().catch(() => {});
    return () => player.pause();
  }, []);

  function toggleMusic() {
    const player = audio.current;
    if (!player) return;
    if (player.paused) void player.play().catch(() => {});
    else player.pause();
  }

  const label = unavailable
    ? "Theme music unavailable"
    : playing
      ? "Pause theme music"
      : "Play theme music";

  return (
    <div className="theme-music">
      {/* biome-ignore lint/a11y/useMediaCaption: The recording contains instrumental music only. */}
      <audio
        ref={audio}
        src="/innofusion/atmosphere/hedwigs-theme.mp3"
        preload="none"
        loop
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onError={() => {
          setPlaying(false);
          setUnavailable(true);
        }}
      />
      <button
        type="button"
        className="theme-music-toggle"
        aria-label={label}
        title={label}
        disabled={unavailable}
        onClick={toggleMusic}
      >
        <svg
          aria-hidden="true"
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M3 9h4l5-4v14l-5-4H3z" />
          {playing ? (
            <path d="M15 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12" />
          ) : (
            <path d="m16 10 4 4m0-4-4 4" />
          )}
        </svg>
      </button>
    </div>
  );
}
