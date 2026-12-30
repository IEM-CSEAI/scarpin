import type { Metadata } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { ArrivalNavigation } from "@/components/public/arrival-navigation";
import "@fontsource-variable/cinzel";
import "@fontsource-variable/dm-sans";
import "./globals.css";
import "./participant.css";

const lumos = localFont({
  src: "../../custom fonts/Lumoslatino-XA8K.ttf",
  variable: "--font-lumos",
  display: "swap",
});

const cormorant = localFont({
  src: "../../public/innofusion/experience/fonts/cormorantgaramond.woff2",
  variable: "--font-cormorant",
  display: "swap",
});

export const metadata: Metadata = {
  title: "InnoFusion 4.0 | UEM Kolkata",
  description:
    "Explore InnoFusion 4.0, a 30-hour software and hardware hackathon hosted by the University of Engineering and Management, Kolkata.",
  icons: { icon: "/innofusion/mark.webp" },
};

export default function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${lumos.variable} ${cormorant.variable}`}
      suppressHydrationWarning
    >
      <body>
        <ArrivalNavigation>{children}</ArrivalNavigation>
      </body>
    </html>
  );
}
