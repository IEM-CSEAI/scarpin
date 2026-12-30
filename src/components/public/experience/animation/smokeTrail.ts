import styles from "../components/smokeTrail.module.css";

export function mountSmokeTrail(layer: HTMLElement) {
  const puffs = new Map<Animation, HTMLSpanElement>();
  let previous: { x: number; y: number; time: number } | undefined;

  const remove = (animation: Animation) => {
    animation.cancel();
    puffs.get(animation)?.remove();
    puffs.delete(animation);
  };

  const emit = (x: number, y: number, burst = false) => {
    const time = performance.now();
    const dx = x - (previous?.x ?? x);
    const dy = y - (previous?.y ?? y);
    const distance = Math.hypot(dx, dy);
    if (previous && (time - previous.time < 44 || (!burst && distance < 7))) {
      return;
    }
    previous = { x, y, time };

    const oldest = puffs.keys().next().value;
    if (puffs.size >= 20 && oldest) remove(oldest);

    const puff = document.createElement("span");
    puff.className = styles.puff;
    puff.setAttribute("data-smoke-puff", "");
    if (Math.random() > 0.5) puff.style.setProperty("--smoke-cell", "right");
    layer.append(puff);

    const direction = Math.max(distance, 1);
    const drift = -12 - (dx / direction) * 22 + (Math.random() - 0.5) * 26;
    const rise = -27 - (dy / direction) * 11 - Math.random() * 14;
    const angle = Math.random() * 120 - 60;
    const size = 0.9 + Math.random() * 0.3;
    const pose = (progress: number, scale: number) =>
      `translate3d(${x + drift * progress}px, ${y + rise * progress}px, 0) rotate(${angle + 38 * progress}deg) scale(${size * scale})`;
    const animation = puff.animate(
      [
        { transform: pose(0, 0.24), opacity: 0.1 },
        { transform: pose(0.32, 0.65), opacity: 0.78, offset: 0.29 },
        { transform: pose(1, 1.2), opacity: 0 },
      ],
      { duration: 1050, fill: "both" },
    );
    puffs.set(animation, puff);
    animation.onfinish = () => remove(animation);
  };

  return {
    emit,
    clear() {
      for (const animation of puffs.keys()) remove(animation);
      previous = undefined;
    },
  };
}
