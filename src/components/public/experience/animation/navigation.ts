import { ScrollTrigger } from "gsap/ScrollTrigger";

// Cache section positions at refresh time. Updating the active link should
// never measure layout while the user is scrolling.
export function mountNavigation(root: HTMLElement) {
  const anchors = [
    ...root.querySelectorAll<HTMLAnchorElement>('nav a[href^="#"]'),
  ];
  const sections = [
    "home",
    "hall",
    "tracks",
    "timeline",
    "prizes",
    "grounds",
    "faq",
    "registration",
    "sponsors",
    "team",
  ];
  const targets = sections.flatMap((id) => {
    const element = root.querySelector<HTMLElement>(`#${id}`);
    return element ? [element] : [];
  });
  const label: Record<string, string> = { hall: "about", grounds: "venue" };
  let current = "";
  let positions: number[] = [];
  let end = Infinity;
  const update = () => {
    const pos = window.scrollY + innerHeight * 0.32;
    let index = 0;
    for (let i = 1; i < positions.length; i++)
      if (pos >= positions[i]) index = i;
    let id = targets[index]?.id ?? "home";
    if (scrollY >= end - 1 && location.hash === "#sponsors") id = "sponsors";
    const key = `#${label[id] ?? id}`;
    if (current === key) return;
    current = key;
    anchors.forEach((a) => {
      if (a.hash === key) a.setAttribute("aria-current", "location");
      else a.removeAttribute("aria-current");
    });
  };
  const measure = () => {
    end = document.documentElement.scrollHeight - innerHeight;
    positions = targets.map(
      (el) => el.getBoundingClientRect().top + window.scrollY,
    );
  };
  const refresh = () => {
    measure();
    update();
  };
  ScrollTrigger.addEventListener("refresh", refresh);
  measure();

  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("hashchange", update);
  update();
  const menu = root.querySelector<HTMLDialogElement>("#menu");
  const desktop = matchMedia("(min-width:1281px)");
  const dismiss = () => {
    if (desktop.matches) menu?.close();
  };
  desktop.addEventListener("change", dismiss);
  const observer = new ResizeObserver(refresh);
  observer.observe(root);
  return () => {
    observer.disconnect();
    ScrollTrigger.removeEventListener("refresh", refresh);
    window.removeEventListener("scroll", update);
    window.removeEventListener("hashchange", update);
    desktop.removeEventListener("change", dismiss);
    for (const anchor of anchors) anchor.removeAttribute("aria-current");
  };
}
