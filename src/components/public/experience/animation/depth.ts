import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

// Keep the hero camera tied to the intro and scroll. Only chapter artwork
// below the hero responds to pointer movement.
export function mountDepth(root: HTMLElement) {
  const sections = root.querySelectorAll<HTMLElement>(
    ".relic, .chest, .knowledge .reveal, .chapter > .heading, .dial, .stacks, .masonry",
  );
  // The secondary tilt of chapter artwork is for desktop pointers. Touch
  // scrolling only needs the primary book, route and map choreography.
  const depthMedia = gsap.matchMedia();
  depthMedia.add("(hover: hover) and (pointer: fine)", () => {
    for (const el of sections) {
      const update = ({ progress }: ScrollTrigger) =>
        el.style.setProperty("--travel-y", (progress * 2 - 1).toFixed(4));
      const trigger = ScrollTrigger.create({
        trigger: el,
        start: "top bottom",
        end: "bottom top",
        onRefresh: update,
        onUpdate: update,
      });
      update(trigger);
    }
    return () => {
      for (const el of sections) el.style.removeProperty("--travel-y");
    };
  });
  const fine = matchMedia("(hover:hover) and (pointer:fine)");
  const regions = root.querySelectorAll<HTMLElement>(
    ".track, .treasure, .knowledge .reveal, .hallStage, header .button, #home .button",
  );
  const controller = new AbortController();
  const options = { signal: controller.signal };
  let frame = 0;
  let current: HTMLElement | null = null;
  let x = 0,
    y = 0,
    dx = 0,
    dy = 0;
  function paint() {
    frame = 0;
    if (!current) return;
    x += (dx - x) * 0.14;
    y += (dy - y) * 0.14;
    current.style.setProperty("--look-x", x.toFixed(3));
    current.style.setProperty("--look-y", y.toFixed(3));
    if (Math.abs(x - dx) + Math.abs(y - dy) > 0.001)
      frame = requestAnimationFrame(paint);
  }
  function reset() {
    cancelAnimationFrame(frame);
    frame = 0;
    current?.style.removeProperty("--look-x");
    current?.style.removeProperty("--look-y");
    current = null;
    x = y = dx = dy = 0;
  }
  fine.addEventListener(
    "change",
    (event) => {
      if (!event.matches) reset();
    },
    options,
  );
  for (const region of regions) {
    region.addEventListener(
      "pointermove",
      (e) => {
        if (!fine.matches || e.pointerType === "touch") return;
        if (current !== region) reset();
        current = region;
        const rect = region.getBoundingClientRect();
        dx = (2 * (e.clientX - rect.left)) / rect.width - 1;
        dy = (2 * (e.clientY - rect.top)) / rect.height - 1;
        if (!frame) frame = requestAnimationFrame(paint);
      },
      options,
    );
    region.addEventListener(
      "pointerleave",
      () => {
        if (current !== region) return;
        dx = dy = 0;
        if (!frame) frame = requestAnimationFrame(paint);
      },
      options,
    );
  }
  return () => {
    controller.abort();
    reset();
    depthMedia.revert();
  };
}
