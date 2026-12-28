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
import { Title, Modal } from "@/components/public/experience/components/Common";
import { quality } from "@/components/public/experience/rendering/quality";
import { tracks } from "@/components/public/experience/content/copy";
import { ArtifactClips, artifactClip } from "./ArtifactClips";

import { Familiar, guardians } from "./Familiar";

const Stage = lazy(() => import("@/components/public/experience/three/Stage"));
class SafeStage extends Component<{ children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
function Viewer({ index }: { index: number }) {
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
  const src = `/innofusion/experience/art/track${index}.webp`;
  return (
    <div
      className="relic"
      ref={box}
      aria-hidden="true"
      data-rendered={mounted && ready}
    >
      <div key={`pulse-${index}`} className="pulse" />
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
      <Familiar key={index} kind={guardians[index].kind} placement="track" />
      {mounted && (
        <div className="model">
          <SafeStage>
            <Suspense fallback={null}>
              <Stage
                compact={compact}
                index={index}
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
export function Tracks() {
  const [index, select] = useState(0);
  const reducedMotion = useReducedMotion();
  const [name, text, tip] = tracks[index];
  const start = useRef<[number, number] | null>(null);
  const move = (by: number) =>
    select((i) => (i + by + tracks.length) % tracks.length);
  const src = `/innofusion/experience/art/track${index}.webp`;
  return (
    <section className="chapter" id="tracks">
      <div className="stacks" aria-hidden="true" />
      <ArtifactClips group="track" />
      <Title
        name="tracks"
        intro="Explore project ideas and browse the published challenges."
      />
      <div className="exhibit">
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
            const next = (pos + delta + choices.length) % choices.length;
            choices[next].focus();
            select(next);
          }}
        >
          {tracks.map(([title], i) => (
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
          data-index={index}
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
          <Viewer index={index} />
          <div className="cycle">
            <button
              type="button"
              onClick={() => move(-1)}
              aria-label="Previous discipline"
              title={tracks[(index + 5) % 6][0]}
            >
              ←
            </button>
            <small>0{index + 1} / 06</small>
            <button
              type="button"
              onClick={() => move(1)}
              aria-label="Next discipline"
              title={tracks[(index + 1) % 6][0]}
            >
              →
            </button>
          </div>
        </div>
        <div className="trackInfo">
          <div aria-live="polite" aria-atomic="true">
            <motion.div
              key={index}
              initial={reducedMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.24, ease: "easeOut" }}
            >
              <small>
                Track 0{index + 1} · {guardians[index].name}
              </small>
              <h3>{name}</h3>
              <p>{text}</p>
            </motion.div>
          </div>
          <button
            type="button"
            className="explore"
            aria-label={`Explore ${name}`}
            onClick={() =>
              document
                .querySelector<HTMLDialogElement>("#discipline")
                ?.showModal()
            }
          >
            Explore discipline <span>↗</span>
          </button>
        </div>
      </div>
      <Link className="button gold catalogue-entry" href="/domains">
        Browse challenges
      </Link>
      <Modal title={name} id="discipline">
        <img
          loading="lazy"
          src={src}
          style={{ clipPath: artifactClip(src) }}
          alt=""
        />
        <p>{text}</p>
        <small>Consider as you build</small>
        <p>{tip}</p>
        <Link className="button gold" href="/domains">
          Browse challenges
        </Link>
      </Modal>
    </section>
  );
}
