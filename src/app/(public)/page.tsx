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
import { WandCursor } from "@/components/public/experience/components/WandCursor";
import { portalEntryPointsOpen } from "@/components/public/experience/config/event";
import { getEventRegistration } from "@/lib/event-registration";
import "@/components/public/experience/base.css";
import "@/components/public/experience/chapters.css";
import "@/components/public/experience/depth.css";
import "@/components/public/experience/rooms.css";

export default function HomePage() {
  const configuredRegistration = getEventRegistration();
  const registration = portalEntryPointsOpen
    ? configuredRegistration
    : undefined;
  const registrationOpen = Boolean(registration);
  return (
    <div className="event-experience">
      <Navigation registration={registration} />
      <main>
        <Hero registration={registration} />
        <Hall />
        <Tracks registrationOpen={registrationOpen} />
        <Timeline registrationOpen={registrationOpen} />
        <Rewards />
        <Grounds />
        <FAQ registrationOpen={registrationOpen} />
        <Registration registration={registration} />
      </main>
      <Archives />
      <WandCursor />
      <Motion />
    </div>
  );
}
