"use client";
import { useGSAP } from "@gsap/react";
import { useRef } from "react";
import type { EventRegistration } from "@/lib/event-registration";
import { useArrivalStatus } from "../../arrival-navigation";
import {
  Register,
  Wordmark,
} from "@/components/public/experience/components/Common";
import { event } from "@/components/public/experience/config/event";
import { registrationStart } from "@/components/public/experience/config/timeline";
import { heroTrack } from "@/components/public/experience/animation/journey";
import { mountHero } from "@/components/public/experience/animation/hero";
import { heroFrame } from "@/components/public/experience/rendering/heroAssets";
import { SkyCourier } from "./SkyCourier";
import s from "./hero.module.css";
// Horizontal origin, altitude, wingspan, flight period and direction.
const flock = [
  [12, 46, 46, 7, -1],
  [26, 32, 88, 6, -1],
  [32, 61, 53, 9, 1],
  [42, 40, 36, 10, -1],
  [47, 54, 122, 5, -1],
  [57, 29, 54, 8, 1],
  [65, 48, 74, 6, 1],
  [73, 65, 38, 9, -1],
  [84, 37, 110, 5, 1],
  [91, 55, 44, 7, 1],
];
function Loader() {
  return (
    <div
      id="loader"
      className={s.loader}
      role="status"
      aria-label="Loading InnoFusion"
    >
      {[-1, 1].map((side) => (
        <div key={side} data-cloud={side} className={s.fog} aria-hidden="true">
          <div />
        </div>
      ))}
      {flock.map(([x, y, w, time, side], i) => (
        <div
          key={i}
          data-bat={side}
          className={s.flight}
          aria-hidden="true"
          style={{
            left: `${x}%`,
            top: `${y}%`,
            width: `min(${w}px,${w / 5.5}vw)`,
            opacity: 0.6 + w / 320,
          }}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 200 90"
            style={{
              animationDuration: `${time}s`,
              animationDelay: `${-i * 0.47}s`,
              animationDirection:
                side === 1 ? "alternate" : "alternate-reverse",
            }}
          >
            {[false, true].map((mirror) => (
              <g
                key={String(mirror)}
                transform={mirror ? "translate(200 0) scale(-1 1)" : undefined}
              >
                <path
                  style={{
                    animationDuration: `${0.13 + time * 0.013}s`,
                    animationDelay: `${-i * 0.09}s`,
                  }}
                  d="M98 46Q50 -2 0 14Q28 18 32 48Q51 33 63 62Q76 44 97 72Z"
                />
              </g>
            ))}
            <path d="M89 22L97 31H103L111 22L109 40Q118 56 100 80Q82 56 91 40Z" />
          </svg>
        </div>
      ))}
      <div className={s.seal}>
        <svg
          viewBox="0 0 100 100"
          fill="none"
          stroke="currentColor"
          aria-hidden="true"
        >
          <circle cx="50" cy="50" r="42" opacity=".25" />
          <path
            d="M50 2 98 50 50 98 2 50Z M16 16H84V84H16Z"
            opacity=".42"
            strokeWidth=".6"
          />
          <circle cx="50" cy="50" r="34" strokeDasharray="1 4" />
          <circle
            cx="50"
            cy="50"
            r="42"
            data-progress-ring
            pathLength="100"
            strokeWidth="2"
            transform="rotate(-90 50 50)"
            strokeDasharray="100"
            strokeDashoffset="100"
          />
          <path d="m50 15 3 9-3 4-3-4zm0 70 3-9-3-4-3 4z" fill="currentColor" />
        </svg>
        <span data-progress aria-hidden="true">
          0%
        </span>
      </div>
    </div>
  );
}
export default function Hero({
  registration,
}: {
  registration?: EventRegistration;
}) {
  const root = useRef<HTMLElement>(null);
  const arrival = useArrivalStatus();
  useGSAP(
    () => {
      if (arrival === "checking" || !root.current) return;
      return mountHero(root.current, arrival === "play");
    },
    { scope: root, dependencies: [arrival], revertOnUpdate: true },
  );
  return (
    <section
      ref={root}
      id="home"
      style={heroTrack}
      className={s.hero}
      data-loaded="true"
    >
      <Loader />
      <button type="button" className={s.skipIntro} data-skip-intro>
        Skip intro <span aria-hidden="true">→</span>
      </button>
      <div className={s.stage} data-hero-stage>
        <div className={s.sky} />
        <div className={s.frame}>
          <picture className={s.poster}>
            <source
              media="(max-width:650px) and (orientation:portrait)"
              srcSet={heroFrame("183", "portrait")}
            />
            <img
              data-poster
              src={heroFrame("183")}
              fetchPriority="high"
              alt=""
            />
          </picture>
          <video data-entrance muted playsInline preload="none" tabIndex={-1} />
          <div className={s.composite} data-composite>
            {["plate", "moon", "castle"].map((name) => (
              <picture data-layer={name} key={name}>
                <img alt="" decoding="async" />
              </picture>
            ))}
          </div>
          <div className={s.haze} aria-hidden="true">
            <i />
            <i />
          </div>
        </div>
        <div className={s.weather} data-hero-weather aria-hidden="true" />
        <div className={s.shade} data-hero-shade />
        <div
          className={s.openingShade}
          data-hero-opening-shade
          aria-hidden="true"
        />
        <SkyCourier />
        <div className={s.pass} data-pass aria-hidden="true" />
        <div className={s.crossing} data-interior aria-hidden="true" />
        <div className={s.opening} data-hero-opening>
          <small className={s.presenter}>UEM Kolkata presents</small>
          <h1 className="wordmark">
            <Wordmark priority />
          </h1>
          <p className={s.tagline}>
            <span>30 hours</span>
            <strong>India’s Premier Software and Hardware Hackathon</strong>
          </p>
          <div className={s.actions}>
            <Register registration={registration} />
            <a
              className={s.discord}
              href={event.social.Discord}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span className={s.discordIcon} aria-hidden="true" />
              Join Discord
            </a>
          </div>
          {!registration && (
            <p className={s.registration}>
              Registration starting soon
              <time dateTime={registrationStart}>
                {new Intl.DateTimeFormat("en-GB", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                  timeZone: "UTC",
                }).format(new Date(registrationStart))}
              </time>
            </p>
          )}
        </div>
        <div className={s.dust} aria-hidden="true">
          {Array.from({ length: 18 }, (_, i) => (
            <i
              key={i}
              style={{
                left: `${(i * 61.8) % 100}%`,
                top: `${(i * i * 3.17) % 94}%`,
                animationDelay: `${-i * 0.71}s`,
              }}
            />
          ))}
        </div>
        <div className={s.meta} data-hero-copy>
          <span>{event.date}</span>
          <span>New Town, Kolkata</span>
        </div>
        <div className={s.beyond} data-caption="beyond">
          Beyond the castle walls.
        </div>
        <a className={s.discover} href="#discovery">
          Scroll to discover <b aria-hidden="true">↓</b>
        </a>
      </div>
      <span id="discovery" className={s.anchor} />
    </section>
  );
}
