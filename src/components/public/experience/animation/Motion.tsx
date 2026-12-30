"use client";
import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { mountNavigation } from "./navigation";
import { mountDepth } from "./depth";
import { hallScene } from "./journey";
import { mountGrounds } from "./grounds";
import { mountTimelineTrail } from "./timelineTrail";
import { quality } from "@/components/public/experience/rendering/quality";
import { mountBook } from "@/components/public/experience/rendering/book";
export default function Motion() {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const root = document.querySelector<HTMLElement>(".event-experience");
    if (!root) return;
    const experience: HTMLElement = root;
    const updateBudget = () => {
      experience.dataset.tier = quality().tier;
    };
    updateBudget();
    window.addEventListener("resize", updateBudget);
    const removeNavigation = mountNavigation(experience);
    const scenes = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          entry.target.toggleAttribute("data-paused", !entry.isIntersecting);
          if (entry.isIntersecting) entry.target.setAttribute("data-near", "");
        }),
      { rootMargin: "180px" },
    );
    for (const section of experience.querySelectorAll("main > section, footer"))
      scenes.observe(section);
    // The intro only needs the hero. Measure and initialize chapter scenes
    // once their content approaches the viewport, including through deep links.
    let unmountChapters: (() => void) | undefined;
    const activateChapters = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        activateChapters.disconnect();
        unmountChapters = mountChapters(experience);
      },
      { rootMargin: "80% 0px" },
    );
    for (const section of experience.querySelectorAll(
      "main > section:not(#home), footer",
    ))
      activateChapters.observe(section);
    return () => {
      activateChapters.disconnect();
      unmountChapters?.();
      window.removeEventListener("resize", updateBudget);
      delete experience.dataset.tier;
      removeNavigation();
      scenes.disconnect();
    };
  }, []);
  return null;
}

function mountChapters(experience: HTMLElement) {
  const media = gsap.matchMedia(experience);
  media.add("(prefers-reduced-motion: no-preference)", () => {
    function scrub(
      selector: string,
      render: (el: HTMLElement, p: number) => void,
      end: string | (() => string) = "bottom bottom",
    ) {
      const el = experience.querySelector<HTMLElement>(selector);
      if (!el) return;
      const update = (t: ScrollTrigger) => render(el, t.progress);
      const t = ScrollTrigger.create({
        trigger: el,
        start: "top top",
        end,
        onUpdate: update,
        onRefresh: update,
      });
      update(t);
    }
    const hall = experience.querySelector<HTMLElement>("#hall");
    const reading = hall?.querySelector<HTMLElement>(".reading");
    const article = reading?.querySelector("article");
    const stage = hall?.querySelector<HTMLElement>(".hallStage");
    if (!hall || !reading || !article || !stage) return;
    const book = mountBook(hall);
    // Scope inherited CSS variables to the layers that actually consume them.
    const channel = (name: string, selector: string) => {
      const layers = hall.querySelectorAll<HTMLElement>(selector);
      let previous = "";
      return {
        set(value: number) {
          const next = value.toFixed(4);
          if (next === previous) return;
          previous = next;
          for (const layer of layers) layer.style.setProperty(name, next);
        },
        clear() {
          for (const layer of layers) layer.style.removeProperty(name);
        },
      };
    };
    const channels = {
      pageGlow: channel("--page-glow", ".bookSpace, .candlelight"),
      bookLight: channel("--book-light", ".bookSpace, .candlelight"),
      sparks: channel("--release", ".bookSparks"),
      exit: channel("--hall-exit", ".hall"),
      chapter: channel("--chapter", ".chapterIntro, .bookSpace"),
      heading: channel("--heading", ".reading .heading"),
      first: channel("--first", ".bookSpace, article > p:first-of-type"),
      second: channel("--second", "article > p + p, .facts"),
      pan: channel("--pan", ".reading article"),
      imagination: channel("--imagination", ".nextChapter"),
    };
    const keys = Object.keys(channels) as (keyof typeof channels)[];
    const removeDepth = mountDepth(experience);
    // Measure only on reflow. The text can travel without displacing the book.
    const measureCopy = () => {
      const overflow = Math.max(0, article.offsetHeight - reading.clientHeight);
      reading.style.setProperty("--overflow", `${overflow}px`);
      reading.toggleAttribute("data-paged", overflow > 0);
    };
    const reflow = new ResizeObserver(measureCopy);
    reflow.observe(article);
    reflow.observe(reading);
    measureCopy();
    scrub(
      "#hall",
      (el, p) => {
        const scene = hallScene(p);
        for (const key of keys) channels[key].set(scene[key]);
        el.toggleAttribute("data-reading", scene.second > 0);
        el.toggleAttribute("data-lit", scene.hall > 0);
        el.toggleAttribute("data-chapter", scene.chapter > 0);
        el.toggleAttribute("data-next", scene.imagination > 0);
        book.seek(scene.book);
      },
      () => `+=${hall.offsetHeight - stage.offsetHeight}`,
    );
    const removeGrounds = mountGrounds(experience);
    const removeTimeline = mountTimelineTrail(experience);
    [...experience.querySelectorAll<HTMLElement>(".reveal")].forEach(
      (el, i) => {
        gsap.from(el, {
          y: el.classList.contains("treasure") ? 24 : 12,
          rotationY: el.classList.contains("treasure") ? 0 : -12,
          opacity: 0,
          duration: 0.68,
          delay: (i % 3) * 0.07,
          scrollTrigger: {
            trigger: el,
            start: "top 98%",
            toggleActions: "play none none reverse",
          },
        });
      },
    );
    return () => {
      removeTimeline?.();
      removeGrounds?.();
      removeDepth();
      reflow.disconnect();
      reading.style.removeProperty("--overflow");
      reading.removeAttribute("data-paged");
      book.destroy();
      hall.removeAttribute("data-reading");
      hall.removeAttribute("data-lit");
      hall.removeAttribute("data-chapter");
      hall.removeAttribute("data-next");
      for (const key of keys) channels[key].clear();
    };
  });
  // Refresh when content changes the positions of later scenes.
  const resize = new ResizeObserver(() => ScrollTrigger.refresh(true));
  for (const section of experience.querySelectorAll(
    "#tracks, #timeline, #prizes, [data-grounds-stage]",
  ))
    resize.observe(section);
  return () => {
    resize.disconnect();
    media.revert();
  };
}
