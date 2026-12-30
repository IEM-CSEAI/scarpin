import { ScrollTrigger } from "gsap/ScrollTrigger";
import { range } from "../utilities/math";

const mapOpen = 0.64;
const closeStart = 0.88;
const closeEnd = closeStart + mapOpen;

function frame(p: number) {
  // Run the same reveal clock backward on exit, including the trail and seam.
  const roll = Math.min(p, closeEnd - p);
  const destination = range(p, 0.52, mapOpen);
  return {
    "--grounds-edge": `${50 * (1 - range(roll, 0.06, 0.52))}%`,
    "--grounds-seam": 1 - range(roll, 0.03, 0.11),
    "--grounds-shade": range(roll, 0.06, 0.18),
    "--grounds-route-edge": `${100 * (1 - range(roll, 0.43, 0.61))}%`,
    "--grounds-route": range(roll, 0.43, 0.57),
    "--grounds-marker": range(roll, 0.58, mapOpen),
    "--grounds-prompt": 1 - range(p, 0.03, 0.13),
    "--grounds-await": range(p, 0.14, 0.24) * (1 - range(p, 0.42, 0.52)),
    "--grounds-destination": destination * (1 - range(p, closeStart, 0.96)),
    "--grounds-destination-y": `${22 * (1 - destination)}px`,
    "--grounds-chamber": 1 - 0.28 * range(p, 0.85, closeEnd),
  };
}

export function mountGrounds(experience: HTMLElement) {
  const section = experience.querySelector<HTMLElement>("#grounds");
  const stage = section?.querySelector<HTMLElement>("[data-grounds-stage]");
  if (!section || !stage) return;

  const actions = stage.querySelectorAll<HTMLElement>("[data-grounds-action]");
  const compact = matchMedia("(max-height: 500px)");
  let last = -1;
  const update = ({ progress }: ScrollTrigger) => {
    const p = compact.matches ? mapOpen : progress * closeEnd;
    if (p === last) return;
    last = p;

    for (const [key, value] of Object.entries(frame(p))) {
      section.style.setProperty(key, String(value));
    }
    const interactive = p >= 0.58 && p <= closeStart;
    for (const action of actions) action.inert = !interactive;
  };

  const trigger = ScrollTrigger.create({
    trigger: section,
    start: "top top",
    end: () => `+=${Math.max(1, section.offsetHeight - stage.offsetHeight)}`,
    onRefresh: update,
    onUpdate: update,
  });
  update(trigger);

  return () => {
    trigger.kill();
    for (const key of Object.keys(frame(0))) section.style.removeProperty(key);
    for (const action of actions) action.inert = false;
  };
}
