"use client";

import { usePathname } from "next/navigation";
import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useState,
} from "react";

type ArrivalStatus = "checking" | "play" | "skip";

const ArrivalNavigationContext = createContext<ArrivalStatus>("skip");

export function ArrivalNavigation({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  // The shared layout stays mounted during navigation and resets on reload.
  const [status, setStatus] = useState<ArrivalStatus>(
    pathname === "/" ? "checking" : "skip",
  );

  useEffect(() => {
    if (pathname !== "/") {
      setStatus("skip");
    } else if (status === "checking") {
      setStatus(
        document.documentElement.hasAttribute("data-arrival-pending")
          ? "play"
          : "skip",
      );
    }
  }, [pathname, status]);

  return (
    <ArrivalNavigationContext value={status}>
      {children}
    </ArrivalNavigationContext>
  );
}

export function useArrivalStatus() {
  return useContext(ArrivalNavigationContext);
}
