import { entranceSeconds, heroHandoff, heroScene } from "./journey";
import {
  entranceSource,
  heroSize,
  heroFrame,
  heroLayer,
} from "@/components/public/experience/rendering/heroAssets";
import { quality } from "@/components/public/experience/rendering/quality";
import { range } from "@/components/public/experience/utilities/math";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import gsap from "gsap";
export function mountHero(root: HTMLElement, playIntro: boolean) {
  gsap.registerPlugin(ScrollTrigger);
  const loader = root.querySelector<HTMLElement>("#loader")!;
  const progress = loader.querySelector<HTMLElement>("[data-progress]")!;
  const progressRing = loader.querySelector<SVGCircleElement>(
    "[data-progress-ring]",
  )!;
  const poster = root.querySelector<HTMLImageElement>("[data-poster]")!;
  const video = root.querySelector<HTMLVideoElement>("[data-entrance]")!;
  const frame = video.parentElement!;
  const skip = root.querySelector<HTMLButtonElement>("[data-skip-intro]")!;
  const layers = [
    ...root.querySelectorAll<HTMLImageElement>("[data-layer] img"),
  ];

  let disposed = false,
    posterReady = false,
    layered = false;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const phone = matchMedia("(max-width:650px) and (orientation:portrait)");
  const stage = root.querySelector<HTMLElement>("[data-hero-stage]")!;
  const experience = root.closest(".event-experience")!;
  const main = root.parentElement!;
  const blocked = [...main.children, ...experience.children].filter(
    (element): element is HTMLElement =>
      element instanceof HTMLElement &&
      element !== root &&
      element !== main &&
      !element.matches(".skip, .theme-music"),
  );
  const setBlocked = (value: boolean) => {
    stage.inert = value;
    for (const element of blocked) element.inert = value;
  };
  let exitMotion: gsap.core.Timeline | undefined;
  let progressMotion: gsap.core.Tween | undefined;
  let landscapeTimer = 0;
  let landscapeResume: MutationObserver | undefined;
  let deadline = 0;
  let cadenceFrame = 0;
  let sampledScroll = false;
  const controller = new AbortController();
  const { signal } = controller;
  let watchdog = 0;
  let cleanupTimer = 0;
  let carry: gsap.core.Tween | undefined;
  let fade: gsap.core.Tween | undefined;
  const initialBudget = quality();
  let lightMotion = initialBudget.compact;
  root.toggleAttribute("data-light-motion", lightMotion);
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
  const intro =
    playIntro &&
    !initialBudget.light &&
    !reduced.matches &&
    (!location.hash || location.hash === "#home") &&
    scrollY < 2;
  root.dataset.loaded = intro ? "false" : "true";
  document.documentElement.removeAttribute("data-arrival-pending");
  root.toggleAttribute("data-settled", !intro);
  setBlocked(intro);
  function releaseVideo() {
    if (video.hasAttribute("src")) {
      video.pause();
      video.removeAttribute("src");
      video.load();
    }
  }
  function unlock() {
    if (disposed || root.dataset.loaded === "true") return;
    const focusCue = document.activeElement === skip;
    root.dataset.loaded = "true";
    setBlocked(false);
    // The sticky track already has its final geometry. A global refresh
    // here would synchronously measure every chapter on the first scroll.
    if (focusCue)
      stage
        .querySelector<HTMLAnchorElement>('a[href="#discovery"]')
        ?.focus({ preventScroll: true });
  }
  function finishEntrance() {
    video.removeEventListener("timeupdate", followFilm);
    clearTimeout(watchdog);
    root.removeAttribute("data-entering");
    root.removeAttribute("data-intro-reveal");
    video.pause();
    root.toggleAttribute("data-settled", true);
    // Let the compositor present the landscape before tearing down the decoder.
    cleanupTimer = window.setTimeout(() => {
      releaseVideo();
      scheduleLandscape();
    }, 350);
  }
  function dissolve(duration: number) {
    if (disposed || fade) return;
    unlock();
    if (reduced.matches || !root.hasAttribute("data-entering")) {
      finishEntrance();
      return;
    }
    fade = gsap.to(video, {
      opacity: 0,
      duration,
      ease: "sine.inOut",
      onComplete: finishEntrance,
    });
  }
  function reveal() {
    if (
      disposed ||
      (root.dataset.loaded === "true" && !root.hasAttribute("data-entering"))
    )
      return;
    progressMotion?.kill();
    clearTimeout(deadline);
    exitMotion?.kill();
    dissolve(0.28);
  }
  function waitForPlayback() {
    clearTimeout(watchdog);
    watchdog = window.setTimeout(reveal, 1600);
  }
  function followFilm() {
    waitForPlayback();
    const remaining = video.duration - video.currentTime;
    if (!Number.isFinite(remaining)) return;
    // The video, still and parallax layers share the same moving camera.
    // Keep its small push going past the final frame, even at zero scroll.
    if (remaining <= 1.45 && !carry) {
      carry = gsap.to(frame, {
        "--carry": 1,
        duration: 1.55,
        ease: "sine.inOut",
      });
    }
    if (remaining <= 0.95) unlock();
    if (remaining <= 0.48) dissolve(0.48);
  }
  async function prepareEntrance() {
    video.muted = true;
    video.preload = "auto";
    await new Promise<void>((resolve) => {
      const finish = () => resolve();
      video.addEventListener("canplay", finish, { once: true, signal });
      video.addEventListener("error", finish, { once: true, signal });
      signal.addEventListener("abort", finish, { once: true });
      video.src = entranceSource(size);
    });
  }
  function simplifyMotion() {
    if (lightMotion) return;
    lightMotion = true;
    layered = false;
    cancelLandscape();
    root.setAttribute("data-light-motion", "");
    for (const property of sceneStyles.get(stage)?.keys() ?? [])
      stage.style.removeProperty(property);
    sceneStyles.delete(stage);
    render();
  }
  function watchCadence() {
    if (cadenceFrame || lightMotion || reduced.matches || document.hidden)
      return;
    let last = performance.now();
    let samples = 0;
    let slow = 0;
    const sample = (now: number) => {
      cadenceFrame = 0;
      if (document.hidden || reduced.matches || lightMotion) return;
      const gap = now - last;
      last = now;
      if (++samples > 1 && gap > 32) slow++;
      if (slow >= 6) simplifyMotion();
      else if (samples < 13) cadenceFrame = requestAnimationFrame(sample);
    };
    cadenceFrame = requestAnimationFrame(sample);
  }
  function playEntrance() {
    if (!intro || video.readyState < 2) return;
    root.dataset.entering = "true";
    if (Number.isFinite(video.duration))
      video.playbackRate = Math.min(
        2,
        Math.max(1, video.duration / entranceSeconds),
      );
    video.addEventListener("ended", reveal, { once: true, signal });
    video.addEventListener("error", reveal, { once: true, signal });
    // Always release the page even when a decoder stalls or autoplay is denied.
    waitForPlayback();
    video.addEventListener("timeupdate", followFilm, { signal });
    video.play().catch(reveal);
  }
  experience
    .querySelector(".skip")
    ?.addEventListener("click", reveal, { signal });
  skip.addEventListener("click", reveal, { signal });
  window.addEventListener(
    "pageshow",
    (event) => {
      if (event.persisted) reveal();
    },
    { signal },
  );
  window.addEventListener(
    "hashchange",
    () => {
      if (location.hash && location.hash !== "#home") reveal();
    },
    { signal },
  );
  window.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Escape" && root.dataset.loaded !== "true") reveal();
    },
    { signal },
  );
  reduced.addEventListener(
    "change",
    () => {
      const includeLayers =
        !reduced.matches && root.hasAttribute("data-settled");
      if (includeLayers && root.hasAttribute("data-paused")) {
        scheduleLandscape();
        return;
      }
      cancelLandscape();
      void prepareLandscape(includeLayers);
      if (!reduced.matches) return;
      reveal();
      carry?.kill();
      frame.style.removeProperty("--carry");
      if (root.hasAttribute("data-entering")) {
        fade?.kill();
        unlock();
        finishEntrance();
        video.style.removeProperty("opacity");
      }
    },
    { signal },
  );
  function part() {
    if (disposed || root.dataset.loaded === "true") return;
    root.setAttribute("data-intro-reveal", "");
    watchCadence();
    exitMotion = gsap.timeline({
      onComplete: () => {
        if (!root.hasAttribute("data-entering")) reveal();
      },
      defaults: { ease: "power2.inOut", force3D: true },
    });
    exitMotion
      .to(
        loader.querySelectorAll("[data-bat]"),
        {
          x: (_, el) => Number(el.dataset.bat) * innerWidth * 0.87,
          y: (i) => -innerHeight * (0.13 + (i % 4) * 0.085),
          rotation: (_, el) => Number(el.dataset.bat) * 25,
          scale: (i) => (i % 3 === 0 ? 1.7 : 0.72),
          duration: 0.66,
          stagger: 0.022,
        },
        0,
      )
      .to(
        loader.querySelectorAll("[data-cloud]"),
        {
          x: (_, el) => Number(el.dataset.cloud) * innerWidth * 1.03,
          y: "-12vh",
          duration: 0.72,
        },
        0.12,
      )
      .call(playEntrance, [], 0.26)
      .to(loader, { autoAlpha: 0, duration: 0.38 }, 0.32);
  }
  const displaySize = () => heroSize(phone.matches);
  let size = displaySize();
  let generation = 0;

  // Prepare one registered scene, including the fallback for a failed plane.
  // No landscape requests or frame decodes are needed while scrolling.
  async function prepareLandscape(includeLayers: boolean) {
    const request = ++generation;
    size = displaySize();
    layered = false;
    root.dataset.quality = size;
    render();
    const load = async (image: HTMLImageElement, url: string) => {
      if (image.getAttribute("src") !== url) image.src = url;
      await image.decode();
    };
    const fallback = load(poster, heroFrame("183", size)).catch(() => {
      if (disposed || request !== generation) return;
      poster.parentElement?.querySelector("source")?.removeAttribute("srcset");
      return load(poster, heroFrame("183"));
    });
    const planes =
      !includeLayers || lightMotion || reduced.matches
        ? []
        : layers.map(async (image) => {
            const layer = image.parentElement?.dataset.layer;
            if (layer) await load(image, heroLayer(layer, size));
          });
    const ready = await Promise.allSettled([...planes, fallback]);
    if (disposed || request !== generation) return;
    posterReady = ready[planes.length].status === "fulfilled";
    root.toggleAttribute("data-no-poster", !posterReady);
    layered =
      !lightMotion &&
      planes.length > 0 &&
      ready
        .slice(0, planes.length)
        .every((result) => result.status === "fulfilled");
    render();
  }

  function cancelLandscape() {
    clearTimeout(landscapeTimer);
    landscapeResume?.disconnect();
  }

  function scheduleLandscape() {
    cancelLandscape();
    if (disposed || layered || lightMotion || reduced.matches) return;
    landscapeTimer = window.setTimeout(() => {
      if (layered) return;
      if (!root.hasAttribute("data-paused")) {
        void prepareLandscape(true);
        return;
      }

      landscapeResume ??= new MutationObserver(() => {
        if (!root.hasAttribute("data-paused")) scheduleLandscape();
      });
      landscapeResume.observe(root, { attributeFilter: ["data-paused"] });
    }, 300);
  }

  const playhead = { progress: 0 };
  let scrollProgress = 0;
  // On the lighter path update the layers that consume each value directly.
  // A transform update then leaves the rest of the sticky stage untouched.
  const title = stage.querySelector<HTMLElement>("h1")!;
  const openingLayers = [
    ...stage.querySelectorAll<HTMLElement>(
      "[data-hero-opening], [data-hero-opening-shade], [data-hero-weather]",
    ),
  ];
  const shade = stage.querySelector<HTMLElement>("[data-hero-shade]")!;
  const courier = stage.querySelector<HTMLElement>("[data-hero-courier]")!;
  const copy = [...stage.querySelectorAll<HTMLElement>("[data-hero-copy]")];
  const caption = stage.querySelector<HTMLElement>("[data-caption]")!;
  const cue = stage.querySelector<HTMLElement>('a[href="#discovery"]')!;
  const pass = stage.querySelector<HTMLElement>("[data-pass]")!;
  const interior = stage.querySelector<HTMLElement>("[data-interior]")!;
  const layerTargets: Readonly<Record<string, readonly HTMLElement[]>> = {
    "--compose": [frame, title, shade, courier],
    "--approach": [frame],
    "--intro": openingLayers,
    "--opening-visible": openingLayers,
    "--descent": [frame],
    "--landscape": [frame],
    "--beyond": [caption],
    "--cover": [pass],
    "--warmth": [interior],
    "--interior": [interior],
    "--push": [frame, courier],
    "--details": copy,
    "--details-visible": [...copy, courier],
    "--cue": [cue],
    "--cue-visible": [cue],
  };
  const sceneStyles = new Map<HTMLElement, Map<string, string>>();
  function setSceneStyle(name: string, value: number | string) {
    const next =
      typeof value === "number"
        ? String(Math.round(value * 10000) / 10000)
        : value;
    const targets = lightMotion ? layerTargets[name] : [stage];
    if (!targets) return;
    for (const target of targets) {
      let styles = sceneStyles.get(target);
      if (!styles) {
        styles = new Map();
        sceneStyles.set(target, styles);
      }
      if (styles.get(name) === next) continue;
      styles.set(name, next);
      target.style.setProperty(name, next);
    }
  }
  let frameVisible: boolean | undefined;

  // The sticky stage supplies pinning. Every reveal shares this one playhead.
  function render() {
    const handoff = range(scrollProgress, heroHandoff.start, heroHandoff.end);
    const sceneProgress =
      playhead.progress + (scrollProgress - playhead.progress) * handoff;
    const scene = heroScene(sceneProgress);
    const p = reduced.matches ? 1 : scene.reveal;
    const title = reduced.matches ? 1 : scene.title;
    const details = reduced.matches ? 1 : scene.details;
    const pan = reduced.matches ? 0 : scene.pan;
    const landscape = reduced.matches ? 1 : scene.landscape;
    const caption = reduced.matches ? 0 : scene.caption;
    const cue = 1 - range(p, 0.02, 0.15);
    const compose = reduced.matches ? 1 : scene.compose;

    const depth = reduced.matches ? 0 : compose * (1 - range(pan, 0.2, 0.95));
    // Return to the intact painting while the layers converge, never while
    // the two castle silhouettes are still separated.
    const valley = range(pan, 0.75, 1);
    root.toggleAttribute(
      "data-warm",
      layered && !reduced.matches && landscape > 0,
    );
    const blend = !layered
      ? 0
      : !posterReady
        ? 1
        : range(compose, 0, 0.2) * (1 - valley);
    setSceneStyle("--compose", compose);
    setSceneStyle("--approach", reduced.matches ? 0 : compose * (1 - pan));
    setSceneStyle("--intro", title);
    setSceneStyle("--opening-visible", title > 0 ? "visible" : "hidden");
    setSceneStyle("--rim", reduced.matches ? 0 : compose * (1 - scene.details));
    setSceneStyle("--descent", pan);
    setSceneStyle("--landscape", landscape);
    setSceneStyle("--beyond", caption);
    setSceneStyle("--cover", reduced.matches ? 0 : scene.cover);
    setSceneStyle("--fog", reduced.matches ? 0 : scene.fog);
    setSceneStyle("--warmth", reduced.matches ? 0 : scene.warmth);
    root.toggleAttribute("data-beyond", caption > 0);
    setSceneStyle("--interior", reduced.matches ? 0 : scene.interior);
    setSceneStyle("--push", reduced.matches ? 0 : scene.push);
    if (frameVisible !== landscape > 0) {
      frameVisible = landscape > 0;
      frame.style.visibility = frameVisible ? "visible" : "hidden";
    }
    setSceneStyle("--details", details);
    setSceneStyle("--details-visible", details > 0 ? "visible" : "hidden");
    setSceneStyle("--cue", cue);
    setSceneStyle("--cue-visible", cue > 0 ? "visible" : "hidden");
    setSceneStyle("--blend", blend);
    setSceneStyle("--moon", `${(depth * (pan * 11 - 2.2)).toFixed(4)}%`);
    setSceneStyle("--castle", `${(-depth * 3.6).toFixed(4)}%`);
    setSceneStyle("--scale", 1 + 0.02 * depth);
  }
  // Smooth desktop wheel steps in the landscape. The Hall handoff must stay
  // aligned with the sticky stages as the outgoing stage releases.
  const easeReveal = gsap.quickTo(playhead, "progress", {
    duration: 0.16,
    ease: "power2.out",
    onUpdate: render,
  });
  function sync(trigger: ScrollTrigger) {
    easeReveal.tween.pause();
    scrollProgress = trigger.progress;
    playhead.progress = scrollProgress;
    render();
  }
  function scroll(trigger: ScrollTrigger) {
    if (
      !sampledScroll &&
      trigger.isActive &&
      !root.hasAttribute("data-entering")
    ) {
      sampledScroll = true;
      watchCadence();
    }
    if (
      reduced.matches ||
      !finePointer.matches ||
      !trigger.isActive ||
      trigger.progress >= heroHandoff.end ||
      Math.abs(playhead.progress - trigger.progress) > 0.18
    ) {
      sync(trigger);
      return;
    }
    scrollProgress = trigger.progress;
    easeReveal(trigger.progress, playhead.progress);
  }
  const timeline = ScrollTrigger.create({
    trigger: root,
    start: "top top",
    end: () => `+=${root.offsetHeight - stage.offsetHeight}`,
    onUpdate: scroll,
    onRefresh: sync,
  });
  sync(timeline);
  const scenery = prepareLandscape(false);
  const wordmark = root.querySelector<HTMLImageElement>("h1 img");
  wordmark?.decode().catch(() => {
    if (!disposed) wordmark.hidden = true;
  });

  if (intro) {
    // The seal represents progress through the intro, including its handoff.
    // Only the opening media gates the transition; decorative assets never do.
    const loading = { value: 0 };
    let displayed = -1;
    const paint = () => {
      const next = Math.round(loading.value);
      if (next === displayed) return;
      displayed = next;
      progress.textContent = `${next}%`;
      progressRing.setAttribute("stroke-dashoffset", String(100 - next));
    };
    paint();
    progressMotion = gsap.to(loading, {
      value: 90,
      duration: 2.6,
      ease: "power1.out",
      onUpdate: paint,
    });
    const ready = Promise.allSettled([scenery, prepareEntrance()]);
    Promise.race([
      ready,
      new Promise<void>((resolve) => {
        deadline = window.setTimeout(resolve, 2600);
      }),
    ]).then(() => {
      clearTimeout(deadline);
      if (disposed || root.dataset.loaded === "true") return;
      progressMotion?.kill();
      progressMotion = gsap.to(loading, {
        value: 100,
        duration: 0.32 + (100 - loading.value) * 0.005,
        ease: "sine.out",
        onUpdate: paint,
        onComplete() {
          paint();
          part();
        },
      });
    });
  } else {
    void scenery.then(() => {
      if (!disposed) scheduleLandscape();
    });
  }

  function checkSize() {
    if (quality().compact) simplifyMotion();
    if (size !== displaySize())
      void prepareLandscape(root.hasAttribute("data-settled"));
  }
  window.addEventListener("resize", checkSize);
  reduced.addEventListener("change", render);
  return () => {
    disposed = true;
    clearTimeout(deadline);
    cancelLandscape();
    cancelAnimationFrame(cadenceFrame);
    progressMotion?.kill();
    controller.abort();
    video.removeEventListener("timeupdate", followFilm);
    clearTimeout(watchdog);
    clearTimeout(cleanupTimer);
    carry?.kill();
    fade?.kill();
    easeReveal.tween.kill();
    frame.style.removeProperty("--carry");
    video.style.removeProperty("opacity");
    root.removeAttribute("data-entering");
    releaseVideo();
    exitMotion?.kill();

    setBlocked(false);
    root.dataset.loaded = "true";
    root.removeAttribute("data-intro-reveal");
    root.removeAttribute("data-light-motion");
    for (const [element, styles] of sceneStyles) {
      for (const property of styles.keys())
        element.style.removeProperty(property);
    }
    gsap.set([loader, ...loader.querySelectorAll("[data-bat], [data-cloud]")], {
      clearProps: "transform,opacity,visibility",
    });
    window.removeEventListener("resize", checkSize);
    reduced.removeEventListener("change", render);
    root.removeAttribute("data-beyond");
    root.removeAttribute("data-settled");
    root.removeAttribute("data-warm");
    frame.style.removeProperty("visibility");
    timeline.kill();
  };
}
