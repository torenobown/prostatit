"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { animate } from "motion/mini";

export function SiteMain({ children }: { children: ReactNode }) {
  const main = useRef<HTMLElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const targets = main.current?.querySelectorAll<HTMLElement>(
      "h1, .catalog-sidebar, .profile-grid > li:nth-child(-n + 3), .profile-details, .info-layout",
    );
    if (!targets) return;

    const visible = Array.from(targets).filter((element) => element.getClientRects().length > 0);
    const animations = visible.map((element, index) => animate(element, {
      opacity: [0.8, 1],
      transform: ["translateY(6px)", "none"],
    }, { duration: 0.3, delay: index * 0.035, ease: [0.16, 1, 0.3, 1] }));
    return () => { animations.forEach((animation) => animation.cancel()); };
  }, [pathname]);

  return <main className="wrap page-wrap" id="content" tabIndex={-1} ref={main}>{children}</main>;
}
