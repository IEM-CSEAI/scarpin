import type { Metadata } from "next";
import { requirePortalOpen } from "@/app/portal-guard";
import { CredentialsForm } from "@/components/participant/auth";
import { PortalFrame } from "@/components/participant/frame";
export const metadata: Metadata = {
  title: "Create an account | InnoFusion 4.0",
};
export default function CredentialsPage() {
  requirePortalOpen();
  return (
    <PortalFrame>
      <CredentialsForm register />
    </PortalFrame>
  );
}
