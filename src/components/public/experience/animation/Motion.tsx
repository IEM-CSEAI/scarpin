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
    const hall = experience.querySelector<HTMLElement>("#hall");
    const reading = hall?.querySelector<HTMLElement>(".reading");
    const article = reading?.querySelector("article");
    const stage = hall?.querySelector<HTMLElement>(".hallStage");
    const bookStage = hall?.querySelector<HTMLElement>(".hallBookStage");
    const bookSpace = hall?.querySelector<HTMLElement>(".bookSpace");
    if (!hall || !reading || !article || !stage || !bookStage || !bookSpace)
      return;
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
          previous = "";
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
    const mobileGlow = channel("--page-glow", ".bookSpace");
    const removeDepth = mountDepth(experience);
    let compact = false;
    let lead = 0;
    // Measure only on reflow. The text can travel without displacing the book.
    const measureCopy = () => {
      const overflow = compact
        ? 0
        : Math.max(0, article.offsetHeight - reading.clientHeight);
      reading.style.setProperty("--overflow", `${overflow}px`);
      reading.toggleAttribute("data-paged", overflow > 0);
    };
    const reflow = new ResizeObserver(measureCopy);
    reflow.observe(article);
    reflow.observe(reading);
    const drawHall = ({ progress }: ScrollTrigger) => {
      hall.toggleAttribute("data-lit", progress > 0);
      const scene = hallScene(progress);
      hall.toggleAttribute("data-reading", compact || scene.second > 0);
      if (compact) {
        mobileGlow.set(scene.pageGlow);
        book.seek(progress, { uniform: true });
        return;
      }
      for (const key of keys) channels[key].set(scene[key]);
      hall.toggleAttribute("data-chapter", scene.chapter > 0);
      hall.toggleAttribute("data-next", scene.imagination > 0);
      book.seek(scene.book);
    };
    const hallTrigger = ScrollTrigger.create({
      trigger: hall,
      start: () => {
        // Hash navigation leaves room for the fixed header.
        const clearance =
          Number.parseFloat(
            getComputedStyle(document.documentElement).scrollPaddingTop,
          ) || 0;
        lead = bookStage.offsetHeight > 0 ? clearance + 12 : 0;
        return `top ${lead}px`;
      },
      end: () => {
        const previous = compact;
        compact = bookStage.offsetHeight > 0;
        if (previous !== compact) {
          mobileGlow.clear();
          for (const key of keys) channels[key].clear();
          hall.removeAttribute("data-chapter");
          hall.removeAttribute("data-reading");
          hall.removeAttribute("data-next");
        }
        measureCopy();
        const distance = compact
          ? bookStage.clientHeight -
            bookSpace.offsetHeight -
            Number.parseFloat(getComputedStyle(bookSpace).top) +
            lead
          : hall.offsetHeight - stage.offsetHeight;
        return `+=${Math.max(1, distance)}`;
      },
      onUpdate: drawHall,
      onRefresh: drawHall,
    });
    drawHall(hallTrigger);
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
      mobileGlow.clear();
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
