import { z } from "zod";

const registrationUrl = z
  .url({
    protocol: /^https$/,
    hostname: /^(?:[a-z0-9-]+\.)*(?:devfolio\.co|unstop\.com)$/,
  })
  .refine((value) => {
    const url = new URL(value);
    return !url.username && !url.password;
  });

export type EventRegistration = {
  href: string;
  platform: "Devfolio" | "Unstop";
};

export function getEventRegistration(): EventRegistration | undefined {
  const value = process.env.EVENT_REGISTRATION_URL?.trim();
  if (!value) return undefined;

  const parsed = registrationUrl.safeParse(value);
  if (!parsed.success) {
    throw new Error(
      "EVENT_REGISTRATION_URL must be an HTTPS Devfolio or Unstop event link.",
    );
  }

  const url = new URL(parsed.data);
  return {
    href: url.href,
    platform: url.hostname.endsWith("devfolio.co") ? "Devfolio" : "Unstop",
  };
}
