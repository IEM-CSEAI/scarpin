import { quality } from "./quality";
import { range } from "../utilities/math";

const directory = "/innofusion/experience/great-hall/book/";
export const openBook = `${directory}open-book.webp`;
export const closedBook = `${directory}closed-book.webp`;
// Source frame indices, including the two stationary ends of the shot.
const cues = [
  [0.1, 0],
  [0.11, 17],
  [0.28, 66],
  [0.3, 72],
  [0.405, 103],
  [0.45, 119],
  [0.6, 145],
  [0.69, 169],
  [0.8, 198],
  [0.84, 207],
  [0.945, 230],
  [0.95, 239],
];

function bookFrame(progress: number) {
  for (let i = 1; i < cues.length; i++) {
    const [end, to] = cues[i];
    if (progress <= end) {
      const [start, from] = cues[i - 1];
      return (
        3 * Math.round((from + (to - from) * range(progress, start, end)) / 3)
      );
    }
  }
  return 240;
}

export function mountBook(section: HTMLElement) {
  const host = section.querySelector<HTMLElement>(".bookFrames")!;
  const { compact, light } = quality();
  // Each sheet holds nine consecutive poses in a 3×3 grid.
  const sheetSpan = 3 * 9;
  const sheetFor = (frame: number) => Math.floor(frame / sheetSpan);
  const cache = new Map<number, HTMLImageElement>();
  const pending = new Set<number>();
  const failed = new Set<number>();
  let target = 0;
  let painted = -1;
  let direction = 1;
  let nearby = false;
  let stopped = false;
  let raf = 0;

  function schedule() {
    if (nearby && !stopped && !raf) raf = requestAnimationFrame(paint);
  }

  async function load(index: number) {
    pending.add(index);
    const image = new Image();
    image.alt = "";
    image.fetchPriority = index === sheetFor(target) ? "auto" : "low";
    image.src = `${directory}${compact ? "compact" : "large"}/${index}.webp`;
    try {
      await image.decode();
      if (!stopped && nearby) cache.set(index, image);
    } catch {
      failed.add(index);
    } finally {
      pending.delete(index);
      schedule();
    }
  }

  function show(frame: HTMLImageElement, index: number) {
    const tile = (index / 3) % 9;
    frame.style.transform = `translate3d(${(-(tile % 3) * 100) / 3}%, ${(-Math.floor(tile / 3) * 100) / 3}%, 0)`;
    if (frame !== host.firstChild) host.replaceChildren(frame);
    host.dataset.frame = String(index);
    painted = index;
  }

  function paint() {
    raf = 0;
    if (!nearby || stopped) return;
    if (failed.has(sheetFor(target))) {
      // Reveal the static spread and readable copy, without changing page height.
      stopped = true;
      section.setAttribute("data-book-static", "");
      host.replaceChildren();
      delete host.dataset.frame;
      cache.clear();
      return;
    }
    // A fling can advance faster than decode. Present the closest ready
    // frame between the last paint and the target, never a stale overshoot.
    let next = painted;
    for (const key of cache.keys()) {
      const first = key * sheetSpan;
      const last = first + sheetSpan - 3;
      if (target > painted && first <= target)
        next = Math.max(next, Math.min(last, target));
      if (target < painted && last >= target)
        next = Math.min(next, Math.max(first, target));
    }
    const frame = cache.get(sheetFor(next));
    if (frame && next !== painted) show(frame, next);
    const group = sheetFor(target);
    const wanted = [group, group + direction, group - direction].slice(
      0,
      light ? 1 : compact ? 3 : 2,
    );
    for (const index of cache.keys()) {
      if (!wanted.includes(index)) cache.delete(index);
    }
    for (const index of wanted) {
      if (pending.size >= 2) break;
      if (
        index < 0 ||
        index > sheetFor(240) ||
        cache.has(index) ||
        pending.has(index) ||
        failed.has(index)
      )
        continue;
      void load(index);
    }
  }

  const observer = new IntersectionObserver(
    ([entry]) => {
      nearby = entry.isIntersecting;
      if (!nearby) cache.clear();
      else schedule();
    },
    { rootMargin: "100% 0px" },
  );
  observer.observe(section);

  return {
    seek(progress: number, { uniform = false } = {}) {
      const index = uniform
        ? 3 * Math.round(80 * progress)
        : bookFrame(progress);
      if (target === index) return;
      direction = Math.sign(index - target);
      target = index;
      // An already decoded sheet can follow the scroll update directly.
      const ready = cache.get(sheetFor(index));
      if (nearby && ready && index !== painted) show(ready, index);
      schedule();
    },
    destroy() {
      stopped = true;
      observer.disconnect();
      cancelAnimationFrame(raf);
      cache.clear();
      host.replaceChildren();
      delete host.dataset.frame;
      section.removeAttribute("data-book-static");
    },
  };
}
