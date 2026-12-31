import { ScrollTrigger } from "gsap/ScrollTrigger";
import { timelineCurve } from "../config/timeline";
import { mountSmokeTrail } from "./smokeTrail";

export function mountTimelineTrail(experience: HTMLElement) {
  const route = experience.querySelector<HTMLElement>("[data-timeline-route]");
  const light = route?.querySelector<HTMLElement>("[data-timeline-light]");
  const smokeLayer = route?.querySelector<HTMLElement>("[data-timeline-smoke]");
  const path = route?.querySelector<SVGPathElement>("[data-timeline-trace]");
  const svg = path?.ownerSVGElement;
  const marker = route?.querySelector("[data-timeline-marker]");
  if (!route || !light || !smokeLayer || !path || !svg || !marker) return;

  const smoke = mountSmokeTrail(smokeLayer);
  const guide = path.previousElementSibling;
  const sampleCount = 32;
  let samples: DOMPoint[] = [];
  let lastWidth = 0;
  let lastHeight = 0;
  let offsetX = 0;
  let offsetY = 0;
  let previousProgress = -1;
  let tip: { x: number; y: number } | undefined;
  let idleSmoke: number | undefined;

  const measure = () => {
    const origin = route.getBoundingClientRect();
    const { width, height, left, top } = svg.getBoundingClientRect();
    offsetX = left - origin.left;
    offsetY = top - origin.top;
    if (samples.length && width === lastWidth && height === lastHeight) return;

    lastWidth = width;
    lastHeight = height;
    const curve = timelineCurve(width, height);
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    guide?.setAttribute("d", curve);
    path.setAttribute("d", curve);
    // Marker 01 sits halfway along the first row's curve.
    const length = path.getTotalLength() / 2;
    samples = Array.from({ length: sampleCount + 1 }, (_, index) =>
      path.getPointAtLength((length * index) / sampleCount),
    );
  };

  const emitIdleSmoke = () => {
    if (tip) smoke.emit(tip.x, tip.y, true);
  };
  const updateIdleSmoke = () => {
    if (tip && !document.hidden) {
      if (idleSmoke !== undefined) return;
      emitIdleSmoke();
      idleSmoke = window.setInterval(emitIdleSmoke, 210);
    } else {
      window.clearInterval(idleSmoke);
      idleSmoke = undefined;
    }
  };

  const draw = ({ progress }: ScrollTrigger, emitSmoke = true) => {
    if (!samples.length || progress === previousProgress) return;
    previousProgress = progress;
    path.style.strokeDashoffset = String(1 - progress / 2);
    marker.toggleAttribute("data-lit", progress === 1);

    const active = progress > 0 && progress < 1;
    light.toggleAttribute("data-active", active);
    if (active) {
      const sample = progress * sampleCount;
      const index = Math.floor(sample);
      const [before, after] = [samples[index], samples[index + 1]];
      const fraction = sample - index;
      const x = offsetX + before.x + (after.x - before.x) * fraction;
      const y = offsetY + before.y + (after.y - before.y) * fraction;

      light.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      tip = { x, y };
      if (emitSmoke && !document.hidden) smoke.emit(x, y);
    } else {
      tip = undefined;
      smoke.clear();
    }
    updateIdleSmoke();
  };

  const trigger = ScrollTrigger.create({
    trigger: route,
    start: "top 75%",
    endTrigger: marker,
    end: "center 48%",
    onUpdate: draw,
    onRefresh(self) {
      measure();
      previousProgress = -1;
      draw(self, false);
    },
  });
  draw(trigger);
  document.addEventListener("visibilitychange", updateIdleSmoke);

  return () => {
    trigger.kill();
    document.removeEventListener("visibilitychange", updateIdleSmoke);
    window.clearInterval(idleSmoke);
    smoke.clear();
    light.removeAttribute("data-active");
    light.style.removeProperty("transform");
    const curve = timelineCurve(60, 100);
    svg.setAttribute("viewBox", "0 0 60 100");
    guide?.setAttribute("d", curve);
    path.setAttribute("d", curve);
    path.style.removeProperty("stroke-dashoffset");
    marker.removeAttribute("data-lit");
  };
}
