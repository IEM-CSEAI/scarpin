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
import "@/components/public/experience/base.css";
import "@/components/public/experience/chapters.css";
import "@/components/public/experience/depth.css";
import "@/components/public/experience/rooms.css";

export default function HomePage() {
  return (
    <div className="event-experience">
      <Navigation />
      <main>
        <Hero />
        <Hall />
        <Tracks />
        <Timeline />
        <Rewards />
        <Grounds />
        <FAQ />
        <Registration />
      </main>
      <Archives />
      <Motion />
    </div>
  );
}
