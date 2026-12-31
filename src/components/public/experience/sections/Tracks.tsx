"use client";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import {
  Component,
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Modal } from "@/components/public/experience/components/Common";
import { quality } from "@/components/public/experience/rendering/quality";
import { tracks } from "@/components/public/experience/content/copy";
import { ArtifactClips, artifactClip } from "./ArtifactClips";

import { Familiar, guardians } from "./Familiar";
import { relicImage } from "../rendering/relicImage";

const Stage = lazy(() => import("@/components/public/experience/three/Stage"));
const rotationDelay = 2500;
const wrap = (position: number) => (position + tracks.length) % tracks.length;
type SafeStageProps = {
  children: ReactNode;
  relic: number;
  onFailure: () => void;
};

class SafeStage extends Component<SafeStageProps, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFailure();
  }
  componentDidUpdate(
    previous: SafeStageProps,
    previousState: typeof this.state,
  ) {
    if (previousState.failed && previous.relic !== this.props.relic) {
      this.setState({ failed: false });
    }
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
function Viewer({ track }: { track: (typeof tracks)[number] }) {
  const { relic, guardian } = track;
  const box = useRef<HTMLDivElement>(null);
  const [mounted, mount] = useState(false);
  const [active, play] = useState(false);
  const [ready, setReady] = useState(false);
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    const update = () => {
      const budget = quality();
      setCompact(budget.compact);
      const enabled =
        !reduced.matches && !budget.compact && !!window.WebGL2RenderingContext;
      if (!enabled) mount(false);
      else if (visible) mount(true);
      play(enabled && visible && !document.hidden);
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    if (box.current) observer.observe(box.current);
    window.addEventListener("resize", update);
    document.addEventListener("visibilitychange", update);
    reduced.addEventListener("change", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
      document.removeEventListener("visibilitychange", update);
      reduced.removeEventListener("change", update);
    };
  }, []);
  const src = relicImage(relic);
  return (
    <div
      className="relic"
      ref={box}
      aria-hidden="true"
      data-rendered={mounted && ready}
    >
      <div key={`pulse-${relic}`} className="pulse" />
      <div className="orrery">
        <i />
        <i />
        <i />
      </div>
      <img
        key={src}
        src={src}
        loading="lazy"
        alt=""
        style={{ clipPath: artifactClip(src) }}
      />
      <Familiar key={guardian} kind={guardian} placement="track" />
      {mounted && (
        <div className="model">
          <SafeStage relic={relic} onFailure={() => setReady(false)}>
            <Suspense fallback={null}>
              <Stage
                compact={compact}
                index={relic}
                active={active}
                ready={setReady}
              />
            </Suspense>
          </SafeStage>
        </div>
      )}
    </div>
  );
}
export function Tracks({ registrationOpen }: { registrationOpen: boolean }) {
  const [selection, setSelection] = useState({ index: 0, manual: false });
  const { index, manual } = selection;
  const [visible, setVisible] = useState(false);
  const [reading, setReading] = useState(false);
  const [focused, setFocused] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const reducedMotion = useReducedMotion();
  const exhibit = useRef<HTMLDivElement>(null);
  const track = tracks[index];
  const { title, subtitle, description, brief, pillars, relic, guardian } =
    track;
  const start = useRef<[number, number] | null>(null);
  const select = (index: number) => setSelection({ index, manual: true });
  const move = (by: number) =>
    setSelection(({ index }) => ({ index: wrap(index + by), manual: true }));
  const rotating = visible && !reading && !focused && !detailsOpen;
  const src = relicImage(relic);

  useEffect(() => {
    const element = exhibit.current;
    if (!element) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let inView = false;
    const update = () =>
      setVisible(inView && !document.hidden && !reduced.matches);
    const observer = new IntersectionObserver(
      ([entry]) => {
        inView = entry.intersectionRatio >= 0.25;
        update();
      },
      { threshold: 0.25 },
    );
    observer.observe(element);
    document.addEventListener("visibilitychange", update);
    reduced.addEventListener("change", update);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
      reduced.removeEventListener("change", update);
    };
  }, []);

  useEffect(() => {
    if (!rotating) return;
    const next = wrap(selection.index + 1);
    const preview = new Image();
    preview.src = relicImage(tracks[next].relic);
    const timer = window.setTimeout(() => {
      setSelection((current) =>
        current === selection ? { index: next, manual: false } : current,
      );
    }, rotationDelay);
    return () => window.clearTimeout(timer);
  }, [selection, rotating]);

  return (
    <section className="chapter" id="tracks" aria-labelledby="tracks-title">
      <div className="stacks" aria-hidden="true" />
      <ArtifactClips group="track" />
      <div className="heading">
        <h2 id="tracks-title">
          The Seven Magical <span>Disciplines</span>
        </h2>
        <p>
          {registrationOpen
            ? "Explore each discipline and browse the published challenges."
            : "Explore the seven hackathon disciplines."}
        </p>
        {!registrationOpen && <p>Problem statements will be published soon.</p>}
      </div>
      <div
        ref={exhibit}
        className="exhibit"
        onFocusCapture={(event) =>
          setFocused(event.target.matches(":focus-visible"))
        }
        onBlurCapture={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget))
            setFocused(false);
        }}
      >
        <fieldset
          className="choices"
          aria-label="Select discipline"
          onKeyDown={(e) => {
            const delta = {
              ArrowLeft: -1,
              ArrowRight: 1,
              ArrowUp: -1,
              ArrowDown: 1,
            }[e.key];
            if (!delta) return;
            e.preventDefault();
            const choices = [...e.currentTarget.querySelectorAll("button")];
            const pos = choices.indexOf(e.target as HTMLButtonElement);
            const next = wrap(pos + delta);
            choices[next].focus();
            select(next);
          }}
        >
          {tracks.map(({ title }, i) => (
            <button
              type="button"
              key={title}
              aria-pressed={i === index}
              onClick={() => select(i)}
            >
              <span>0{i + 1}</span>
              {title}
            </button>
          ))}
        </fieldset>
        <div
          className="track"
          data-relic={relic}
          onTouchCancel={() => {
            start.current = null;
          }}
          onTouchStart={(e) => {
            start.current = [e.touches[0].clientX, e.touches[0].clientY];
          }}
          onTouchEnd={(e) => {
            if (!start.current) return;
            const dx = e.changedTouches[0].clientX - start.current[0],
              dy = e.changedTouches[0].clientY - start.current[1];
            if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4)
              move(dx < 0 ? 1 : -1);
            start.current = null;
          }}
        >
          <Viewer track={track} />
          <div className="cycle">
            <button
              type="button"
              onClick={() => move(-1)}
              aria-label="Previous discipline"
              title={tracks[wrap(index - 1)].title}
            >
              ←
            </button>
            <small>
              0{index + 1} / {String(tracks.length).padStart(2, "0")}
            </small>
            <button
              type="button"
              onClick={() => move(1)}
              aria-label="Next discipline"
              title={tracks[wrap(index + 1)].title}
            >
              →
            </button>
          </div>
        </div>
        <div
          className="trackInfo"
          onPointerEnter={(event) => {
            if (event.pointerType === "mouse") setReading(true);
          }}
          onPointerLeave={() => setReading(false)}
        >
          <motion.div
            key={index}
            initial={reducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, ease: "easeOut" }}
          >
            <small>
              Track 0{index + 1} · {guardians[guardian].name}
            </small>
            <h3>{title}</h3>
            <p className="track-subtitle">{subtitle}</p>
            <p>{description}</p>
          </motion.div>
          <div
            aria-live="polite"
            aria-atomic="true"
            style={{
              position: "absolute",
              width: 1,
              height: 1,
              overflow: "hidden",
              clipPath: "inset(50%)",
            }}
          >
            {manual && `${title}. ${subtitle}. ${description}`}
          </div>
          <button
            type="button"
            className="explore"
            aria-label={`Explore ${title}`}
            onClick={() => {
              const dialog =
                document.querySelector<HTMLDialogElement>("#discipline");
              if (!dialog) return;
              dialog.showModal();
              setDetailsOpen(true);
            }}
          >
            Explore discipline <span>↗</span>
          </button>
        </div>
      </div>
      {registrationOpen && (
        <Link className="button gold catalogue-entry" href="/domains">
          Browse challenges
        </Link>
      )}
      <Modal
        title={title}
        id="discipline"
        onClose={() => setDetailsOpen(false)}
      >
        <img
          loading="lazy"
          src={src}
          style={{ clipPath: artifactClip(src) }}
          alt=""
        />
        <p className="track-subtitle">{subtitle}</p>
        <p>{brief}</p>
        <h4>What to focus on</h4>
        <ul className="track-pillars">
          {pillars.map((pillar) => (
            <li key={pillar}>{pillar}</li>
          ))}
        </ul>
        {registrationOpen && (
          <Link className="button gold" href="/domains">
            Browse challenges
          </Link>
        )}
      </Modal>
    </section>
  );
}
