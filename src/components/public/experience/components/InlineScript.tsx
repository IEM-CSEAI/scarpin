"use client";

// Keep parser execution on hard loads and render an inert data block on
// client navigation, as documented in Next.js's pre-hydration flash guide.
export function InlineScript({ children }: { children: string }) {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
    >
      {children}
    </script>
  );
}
