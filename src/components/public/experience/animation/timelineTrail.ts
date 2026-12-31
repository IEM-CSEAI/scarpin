import { ScrollTrigger } from "gsap/ScrollTrigger";
import { timelineCurve } from "../config/timeline";
import { mountSmokeTrail } from "./smokeTrail";

export function mountTimelineTrail(experience: HTMLElement) {
  const route = experience.querySelector<HTMLElement>("[data-timeline-route]");
  const light = route?.querySelector<HTMLElement>("[data-timeline-light]");
  const smokeLayer = route?.querySelector<HTMLElement>("[data-timeline-smoke]");
  if (!route || !light || !smokeLayer) return;
  const smoke = mountSmokeTrail(smokeLayer);

  const segments = Array.from(
    route.querySelectorAll<SVGPathElement>("[data-timeline-trace]"),
  ).flatMap((path) =>
    path.ownerSVGElement
      ? [
          {
            path,
            svg: path.ownerSVGElement,
            guide: path.previousElementSibling,
          },
        ]
      : [],
  );
  const markers = route.querySelectorAll("[data-timeline-marker]");
  if (!segments.length) return;

  // Measure in CSS pixels so the dashed stroke and light use the same arc
  // length. Sampling at refresh keeps SVG layout reads off the scroll path.
  const sampleCount = 64;
  const samples = new Map<
    SVGPathElement,
    { width: number; height: number; points: DOMPoint[] }
  >();
  const measure = () => {
    const origin = route.getBoundingClientRect();
    const bounds = segments.map(({ svg }) => svg.getBoundingClientRect());
    return segments.map(({ path, svg, guide }, row) => {
      const { width, height, left, top } = bounds[row];
      const cached = samples.get(path);
      if (cached && cached.width === width && cached.height === height)
        return {
          left: left - origin.left,
          top: top - origin.top,
          points: cached.points,
        };
      const curve = timelineCurve(width, height);
      svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
      guide?.setAttribute("d", curve);
      path.setAttribute("d", curve);
      path.style.strokeDasharray = "1 2";
      const length = path.getTotalLength();
      const points = Array.from({ length: sampleCount + 1 }, (_, index) =>
        path.getPointAtLength((length * index) / sampleCount),
      );
      samples.set(path, { width, height, points });
      return { left: left - origin.left, top: top - origin.top, points };
    });
  };

  let geometry: ReturnType<typeof measure> = [];
  let previousProgress = -1;
  let tip: { x: number; y: number } | undefined;
  let idleSmoke: number | undefined;

  // Even when scrolling stops, a few wisps should still drift off the tip.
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
    if (!geometry.length || progress === previousProgress) return;
    previousProgress = progress;
    const position = progress * segments.length;
    const index = Math.min(Math.floor(position), segments.length - 1);
    const sample = (position - index) * sampleCount;
    const sampleIndex = Math.min(Math.floor(sample), sampleCount - 1);
    const { left, top, points } = geometry[index];
    const before = points[sampleIndex];
    const after = points[sampleIndex + 1];
    const fraction = sample - sampleIndex;
    const x = left + before.x + (after.x - before.x) * fraction;
    const y = top + before.y + (after.y - before.y) * fraction;

    light.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    const active = progress > 0 && progress < 1;
    light.toggleAttribute("data-active", active);
    tip = active ? { x, y } : undefined;
    if (active && emitSmoke && !document.hidden) smoke.emit(x, y);
    if (!active) smoke.clear();
    updateIdleSmoke();
    segments.forEach(({ path }, row) => {
      path.style.strokeDashoffset = String(
        Math.max(0, Math.min(1, 1 - position + row)),
      );
      markers[row]?.toggleAttribute("data-lit", position >= row + 0.5);
    });
  };

  const trigger = ScrollTrigger.create({
    trigger: route,
    start: "top 75%",
    end: "bottom 48%",
    onUpdate: draw,
    onRefresh(self) {
      geometry = measure();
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
    segments.forEach(({ path, svg, guide }, index) => {
      svg.setAttribute("viewBox", "0 0 60 100");
      guide?.setAttribute("d", curve);
      path.setAttribute("d", curve);
      path.style.removeProperty("stroke-dasharray");
      path.style.removeProperty("stroke-dashoffset");
      markers[index]?.removeAttribute("data-lit");
    });
  };
}
