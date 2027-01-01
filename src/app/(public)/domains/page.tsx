import type { Metadata } from "next";
import { requirePortalOpen } from "@/app/portal-guard";
import { Catalogue } from "@/components/participant/catalogue";
import { PortalFrame } from "@/components/participant/frame";

export const metadata: Metadata = { title: "Challenges | InnoFusion 4.0" };

export default function DomainsPage() {
  requirePortalOpen();
  return (
    <PortalFrame>
      <Catalogue />
    </PortalFrame>
  );
}
