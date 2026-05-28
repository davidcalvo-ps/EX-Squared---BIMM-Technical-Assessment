import { useEffect, useState } from "react";
import type { Car } from "@/types";

type Breakpoint = "mobile" | "tablet" | "desktop";

function getBreakpoint(width: number): Breakpoint {
  if (width <= 640) return "mobile";
  if (width <= 1023) return "tablet";
  return "desktop";
}

export function useResponsiveImage(car: Car) {
  const [src, setSrc] = useState(() => {
    if (typeof window === "undefined") return car.desktop;
    return car[getBreakpoint(window.innerWidth)];
  });

  useEffect(() => {
    const update = () => {
      setSrc(car[getBreakpoint(window.innerWidth)]);
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [car]);

  return src;
}
