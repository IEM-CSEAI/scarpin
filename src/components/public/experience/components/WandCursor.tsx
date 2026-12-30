"use client";

import { useEffect, useRef } from "react";
import { mountSmokeTrail } from "../animation/smokeTrail";
import styles from "./wandCursor.module.css";

const wandArt = "/innofusion/atmosphere/wand-reference.webp";

export function WandCursor() {
  const anchor = useRef<HTMLDivElement>(null);
  const flare = useRef<HTMLSpanElement>(null);
  const smokeLayer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const cursor = anchor.current;
    const spark = flare.current;
    const layer = smokeLayer.current;
    const root = cursor?.closest<HTMLElement>(".event-experience");
    if (!cursor || !spark || !layer || !root) return;
    const smoke = mountSmokeTrail(layer);

    const preference = matchMedia(
      "(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)",
    );
    let artwork: HTMLImageElement | undefined;
    let ready = false;
    let frame = 0;
    let x = 0;
    let y = 0;
    let burst: Animation | undefined;

    const hide = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      root.removeAttribute("data-wand-active");
      smoke.clear();
    };

    const updatePreference = () => {
      if (!preference.matches) {
        hide();
      } else if (!artwork) {
        artwork = new Image();
        artwork.src = wandArt;
        void artwork.decode().then(
          () => {
            ready = true;
          },
          () => {},
        );
      }
    };

    const move = (event: PointerEvent) => {
      if (!preference.matches || !ready) return;
      if (
        event.pointerType !== "mouse" ||
        (event.target instanceof Element &&
          event.target.closest("input, textarea, select, [contenteditable]"))
      ) {
        hide();
        return;
      }

      x = event.clientX;
      y = event.clientY;
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        cursor.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        smoke.emit(x, y);
        if (!root.hasAttribute("data-wand-active")) {
          root.setAttribute("data-wand-active", "");
        }
      });
    };

    const flash = (event: PointerEvent) => {
      if (
        event.pointerType !== "mouse" ||
        event.button !== 0 ||
        !root.hasAttribute("data-wand-active")
      )
        return;
      smoke.emit(event.clientX, event.clientY, true);
      burst?.cancel();
      burst = spark.animate(
        [{ scale: 1 }, { scale: 1.55, offset: 0.25 }, { scale: 1 }],
        { duration: 280, easing: "ease-out" },
      );
    };

    updatePreference();
    preference.addEventListener("change", updatePreference);
    root.addEventListener("pointermove", move, { passive: true });
    root.addEventListener("pointerdown", flash, { passive: true });
    root.addEventListener("pointerleave", hide);
    root.addEventListener("pointercancel", hide);
    window.addEventListener("blur", hide);

    return () => {
      hide();
      burst?.cancel();
      preference.removeEventListener("change", updatePreference);
      root.removeEventListener("pointermove", move);
      root.removeEventListener("pointerdown", flash);
      root.removeEventListener("pointerleave", hide);
      root.removeEventListener("pointercancel", hide);
      window.removeEventListener("blur", hide);
    };
  }, []);

  return (
    <>
      <div
        ref={smokeLayer}
        className={styles.smoke}
        data-wand-smoke
        aria-hidden="true"
      />
      <div
        ref={anchor}
        className={styles.cursor}
        data-wand-cursor
        aria-hidden="true"
      >
        <span className={styles.art} />
        <span ref={flare} className={styles.flare} />
      </div>
    </>
  );
}
