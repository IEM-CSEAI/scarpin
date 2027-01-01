import { redirect } from "next/navigation";
import { portalEntryPointsOpen } from "@/lib/portal-access";

export function requirePortalOpen() {
  if (!portalEntryPointsOpen) redirect("/#registration");
}
