import { InlineScript } from "@/components/public/experience/components/InlineScript";
import Motion from "@/components/public/experience/animation/Motion";
import {
  Navigation,
  Registration,
} from "@/components/public/experience/components/Common";
import {
  Archives,
  FAQ,
} from "@/components/public/experience/sections/Archives";
import {
  Grounds,
  Hall,
  Rewards,
  Timeline,
} from "@/components/public/experience/sections/Chapters";
import Hero from "@/components/public/experience/sections/Hero";
import { Tracks } from "@/components/public/experience/sections/Tracks";
import { ThemeMusic } from "@/components/public/experience/components/ThemeMusic";
import { WandCursor } from "@/components/public/experience/components/WandCursor";
import { portalEntryPointsOpen } from "@/components/public/experience/config/event";
import { getEventRegistration } from "@/lib/event-registration";
import "@/components/public/experience/base.css";
import "@/components/public/experience/chapters.css";
import "@/components/public/experience/depth.css";
import "@/components/public/experience/rooms.css";

// Run while parsing a fresh home document, before any landing content can paint.
const prepareArrival = `
(() => {
  const navigation = performance.getEntriesByType("navigation")[0];
  if (document.readyState !== "loading" || location.pathname !== "/" ||
      (location.hash && location.hash !== "#home") ||
      navigation?.type === "back_forward" || navigation?.type === "reload" ||
      matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const connection = navigator.connection;
  if (connection?.saveData || /2g/.test(connection?.effectiveType ?? "")) return;
  const html = document.documentElement;
  html.setAttribute("data-arrival-pending", "");
  const release = () => html.removeAttribute("data-arrival-pending");
  setTimeout(release, 5000);
  addEventListener("pageshow", (event) => { if (event.persisted) release(); });
})();
`;

export default function HomePage() {
  const configuredRegistration = getEventRegistration();
  const registration = portalEntryPointsOpen
    ? configuredRegistration
    : undefined;
  const registrationOpen = Boolean(registration);
  return (
    <div className="event-experience">
      <InlineScript>{prepareArrival}</InlineScript>
      <Navigation registration={registration} />
      <ThemeMusic />
      <main>
        <Hero registration={registration} />
        <Hall />
        <Tracks registrationOpen={registrationOpen} />
        <Timeline registrationOpen={registrationOpen} />
        <Rewards />
        <Grounds />
        <FAQ />
        <Registration registration={registration} />
      </main>
      <Archives />
      <WandCursor />
      <Motion />
    </div>
  );
}
