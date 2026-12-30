"use client";
import { hallTrack } from "@/components/public/experience/animation/journey";
import {
  closedBook,
  openBook,
} from "@/components/public/experience/rendering/book";
import { useEffect, useRef, useState } from "react";
import { PrizeChest } from "./PrizeChest";
import { ClockMoth } from "./ClockMoth";
import { ArtifactClips, artifactClip } from "./ArtifactClips";
import { Modal, Title } from "@/components/public/experience/components/Common";

import { chapters, event } from "@/components/public/experience/config/event";
import {
  getMilestones,
  timelineCurve,
} from "@/components/public/experience/config/timeline";
import timeline from "./timeline.module.css";
import grounds from "./grounds.module.css";

export function Hall() {
  return (
    <section id="hall" style={hallTrack} className="scene">
      <span id="about" tabIndex={-1} />
      <div className="pin hallStage">
        <div className="hall">
          <div className="candlelight" aria-hidden="true">
            {[8, 15, 32, 39, 84, 93].map((x, i) => (
              <i
                key={x}
                style={{
                  left: `${x}%`,
                  top: `${15 + ((i * 17) % 28)}%`,
                  animationDelay: `${-i * 1.4}s`,
                }}
              />
            ))}
          </div>
          <div className="chapterIntro" data-caption="chapter">
            A new chapter unfolds.
          </div>
          <div className="hallContent">
            <div className="hallBookStage">
              <div className="bookSpace" aria-hidden="true">
                <div className="bookFrames" />
                <img
                  src={openBook}
                  loading="lazy"
                  alt=""
                  width={1280}
                  height={720}
                  fetchPriority="low"
                  onError={(event) => {
                    const image = event.currentTarget;
                    if (image.getAttribute("src") !== closedBook)
                      image.src = closedBook;
                  }}
                />
              </div>
            </div>
            <div className="reading">
              <article>
                <Title name="hall" label="01 / Beyond the ordinary" />
                <p>
                  <em>InnoFusion</em> is a 30-hour hackathon hosted by the
                  University of Engineering and Management (UEM), Kolkata,
                  bringing students from across the country together to devise
                  innovative solutions for real-world problems. This event
                  provides a collaborative space for students to showcase their
                  skills, gain hands-on experience with new technologies, and
                  create projects with societal impact.
                </p>
                <p>
                  Established in 2014 and located in New Town, Kolkata, UEM
                  offers students significant industry exposure due to its
                  proximity to top corporates and the Netaji Subhash
                  International Airport. Ranked among India&apos;s top 10
                  institutes by the NPTEL program, the IEM UEM group is
                  recognized for its industry-focused education, fostering a
                  culture of innovation, discipline, and excellence. With robust
                  placement support, the group ensures promising career starts,
                  consistently securing 1 to 2 job offers per student.
                </p>
                <ul className="facts" aria-label="Event facts">
                  <li>30 hours</li>
                  <li>Software and hardware</li>
                  <li>UEM Kolkata</li>
                </ul>
              </article>
            </div>
          </div>
        </div>
        <div className="bookSparks" aria-hidden="true">
          {Array.from({ length: 24 }, (_, i) => (
            <i
              key={i}
              style={{
                left: `${(i * 37) % 97}%`,
                top: `${(i * 23) % 91}%`,
                animationDelay: `${-i * 0.43}s`,
              }}
            />
          ))}
        </div>
        <div className="nextChapter" data-caption="imagination">
          <span>The journey continues</span>
          Let imagination <br />
          take form.
        </div>
      </div>
    </section>
  );
}
const curve = timelineCurve(60, 100);
const milestoneDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export function Timeline({ registrationOpen }: { registrationOpen: boolean }) {
  return (
    <section className="chapter" id="timeline" aria-label={chapters.timeline}>
      <div className="dial" aria-hidden="true" />
      <ArtifactClips group="time" />
      <Title name="timeline" label="03 / The journey begins" />
      <div className={timeline.route} data-timeline-route>
        <ol className={timeline.steps} aria-label="Event milestones">
          {getMilestones(registrationOpen).map((milestone, index) => {
            const art = milestone.art
              ? `/innofusion/experience/art/${milestone.art}`
              : null;
            const { dates } = milestone;
            return (
              <li key={milestone.id} className={timeline.step}>
                <svg
                  className={timeline.thread}
                  viewBox="0 0 60 100"
                  preserveAspectRatio="none"
                  fill="none"
                  aria-hidden="true"
                >
                  <path d={curve} vectorEffect="non-scaling-stroke" />
                  <path
                    d={curve}
                    className={timeline.trace}
                    data-timeline-trace
                    pathLength="1"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
                <span
                  className={timeline.marker}
                  data-timeline-marker
                  aria-hidden="true"
                >
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div className={timeline.copy}>
                  <h3>{milestone.name}</h3>
                  {milestone.status && (
                    <p className={timeline.date}>{milestone.status}</p>
                  )}
                  {dates && (
                    <p className={timeline.date}>
                      <time dateTime={dates.start}>
                        {milestoneDate.format(new Date(dates.start))}
                      </time>
                      {dates.end && (
                        <>
                          {" – "}
                          <time dateTime={dates.end}>
                            {milestoneDate.format(new Date(dates.end))}
                          </time>
                        </>
                      )}
                    </p>
                  )}
                  <p>{milestone.description}</p>
                </div>
                {art && (
                  <div className={timeline.art} aria-hidden="true">
                    <img
                      src={art}
                      alt=""
                      loading="lazy"
                      width={230}
                      height={230}
                      style={{ clipPath: artifactClip(art) }}
                    />
                    {milestone.id === "hackathon" && <ClockMoth />}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
        <span
          className={timeline.smoke}
          data-timeline-smoke
          aria-hidden="true"
        />
        <span
          className={timeline.light}
          data-timeline-light
          aria-hidden="true"
        />
      </div>
    </section>
  );
}
function Treasure({
  rank,
  i,
  open,
  onToggle,
}: {
  rank: string;
  i: number;
  open: boolean;
  onToggle: () => void;
}) {
  const reward = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const target = reward.current;
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    if (!open || !target || preference.matches) return;

    let cancelled = false;
    let animation: { revert(): void } | undefined;
    import("animejs")
      .then(({ animate }) => {
        if (cancelled || preference.matches) return;
        animation = animate(target, {
          opacity: [0, 1],
          y: [12, 0],
          duration: 300,
          ease: "outCubic",
        });
      })
      .catch(() => {
        // The heading is visible even if the animation chunk is unavailable.
      });
    const stop = () => {
      if (preference.matches) animation?.revert();
    };
    preference.addEventListener("change", stop);
    return () => {
      cancelled = true;
      preference.removeEventListener("change", stop);
      animation?.revert();
    };
  }, [open]);
  return (
    <article className="treasure reveal">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={`reward-${i}`}
        onClick={onToggle}
      >
        <PrizeChest index={i} />
        <small>{rank} place</small>
        <span>{open ? "Close chest" : "Tap to reveal"}</span>
      </button>
      <h3 ref={reward} id={`reward-${i}`} hidden={!open}>
        {event.prizes[i] || "To Be Announced"}
      </h3>
    </article>
  );
}
export function Rewards() {
  const [openChest, setOpenChest] = useState<number | null>(null);
  return (
    <section className="chapter" id="prizes">
      <Title
        name="rewards"
        label="04 / The grand rewards"
        intro="Open a chest to see the prize for each place."
      />
      <div className="masonry" aria-hidden="true" />
      <div className="vaultDust" aria-hidden="true" />
      <div className="grid">
        {["First", "Second", "Third"].map((rank, i) => (
          <Treasure
            key={rank}
            i={i}
            rank={rank}
            open={openChest === i}
            onToggle={() =>
              setOpenChest((current) => (current === i ? null : i))
            }
          />
        ))}
      </div>
    </section>
  );
}
const campusMap = "/innofusion/experience/art/uem-new-town.webp";
const mapRoller = "/innofusion/figma/grounds-roller.png";

export function Grounds() {
  const [zoom, setZoom] = useState(1);
  function showMap() {
    setZoom(1);
    document.querySelector<HTMLDialogElement>("#atlas")?.showModal();
  }
  return (
    <section
      className={grounds.scene}
      id="grounds"
      aria-labelledby="grounds-title"
    >
      <span className={grounds.anchor} id="venue" tabIndex={-1} />
      <div className={grounds.stage} data-grounds-stage>
        <div className={grounds.heading}>
          <p className="kicker">05 / Find your way</p>
          <h2 id="grounds-title">
            The Enchanted <span>Grounds of UEM</span>
          </h2>
          <p>University of Engineering and Management, New Town, Kolkata</p>
        </div>
        <div className={grounds.rig}>
          <div className={grounds.paper} data-grounds-paper>
            <img
              loading="lazy"
              src={campusMap}
              width="1564"
              height="1006"
              alt="Illustrated map of New Town, Kolkata, with UEM marked by a red seal south of New Town Road, near Karigari Bhawan."
            />
            <svg
              viewBox="0 0 782 503"
              className={grounds.route}
              aria-hidden="true"
            >
              <path
                d="M152 98L365 219"
                stroke="#6b2717"
                strokeWidth="2"
                strokeDasharray="3 6"
                fill="none"
              />
              {Array.from({ length: 14 }, (_, i) => (
                <g
                  key={i}
                  transform={
                    "translate(" +
                    (161 + i * 15) +
                    " " +
                    (102 + i * 8.5 + (i % 2 ? 3 : -3)) +
                    ") rotate(118)"
                  }
                  style={{ animationDelay: `${i * 0.19}s` }}
                >
                  <ellipse rx="2.4" ry="4" />
                  <circle cy="6" r="1.7" />
                </g>
              ))}
            </svg>
            <span className={grounds.edgeShade} aria-hidden="true" />
            <button
              type="button"
              className={grounds.seal}
              aria-label="UEM Kolkata venue information"
              aria-haspopup="dialog"
              aria-controls="campus"
              data-grounds-action
              onClick={() =>
                document
                  .querySelector<HTMLDialogElement>("#campus")
                  ?.showModal()
              }
            />
          </div>
          <span className={grounds.seam} aria-hidden="true" />
          <img
            className={grounds.leftRoller}
            src={mapRoller}
            width={768}
            height={1376}
            loading="lazy"
            alt=""
          />
          <img
            className={grounds.rightRoller}
            src={mapRoller}
            width={768}
            height={1376}
            loading="lazy"
            alt=""
          />
        </div>
        <div className={grounds.reveal}>
          <p className={`kicker ${grounds.prompt}`} aria-hidden="true">
            Scroll to unfurl the map
          </p>
          <p className={`kicker ${grounds.await}`} aria-hidden="true">
            A little further. The grounds await.
          </p>
          <div className={grounds.destination} data-grounds-action>
            <p className="kicker">The destination</p>
            <h3>UEM Kolkata</h3>
            <div className={grounds.links}>
              <a
                className="button"
                href={campusMap}
                aria-haspopup="dialog"
                aria-controls="atlas"
                onClick={(e) => {
                  if (!e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
                    e.preventDefault();
                    showMap();
                  }
                }}
                target="_blank"
                rel="noopener noreferrer"
              >
                View full map
              </a>
              <a
                className="button"
                href={event.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Directions to UEM Kolkata ↗
              </a>
            </div>
            <small>Illustrative map · Not to scale</small>
          </div>
        </div>
      </div>
      <Modal id="campus" title="UEM Kolkata">
        <p>University of Engineering and Management, New Town, Kolkata</p>
        <a
          className="directions"
          href={event.mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          Directions to UEM Kolkata ↗
        </a>
      </Modal>
      <Modal id="atlas" title="UEM New Town">
        <div className="zoom">
          <button
            type="button"
            aria-label="Zoom out"
            disabled={zoom === 1}
            onClick={() => setZoom(zoom - 0.5)}
          >
            −
          </button>
          <output>{zoom * 100}%</output>
          <button
            type="button"
            aria-label="Zoom in"
            disabled={zoom === 4}
            onClick={() => setZoom(zoom + 0.5)}
          >
            +
          </button>
          <a href={campusMap} target="_blank" rel="noopener noreferrer">
            Original ↗
          </a>
        </div>
        <section
          className="mapViewport"
          // biome-ignore lint/a11y/noNoninteractiveTabindex: Keyboard visitors can scroll the enlarged map.
          tabIndex={0}
          aria-label="Scrollable map"
        >
          <img
            loading="lazy"
            alt="Illustrated UEM campus south of New Town Road in Kolkata"
            style={{ width: `${zoom * 100}%` }}
            src={campusMap}
          />
        </section>
        <p>Illustrative map · Not to scale</p>
      </Modal>
    </section>
  );
}
