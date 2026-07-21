import { renderHook, act } from "@testing-library/react";
import { describe, it, expect, afterEach } from "vitest";
import { useResponsiveImage } from "@/hooks/useResponsiveImage";
import type { Car } from "@/types";

const car: Car = {
  id: "1",
  make: "Toyota",
  model: "Camry",
  year: 2024,
  color: "Silver",
  mobile: "https://example.com/mobile.jpg",
  tablet: "https://example.com/tablet.jpg",
  desktop: "https://example.com/desktop.jpg",
};

function setViewportWidth(width: number) {
  Object.defineProperty(window, "innerWidth", {
    configurable: true,
    writable: true,
    value: width,
  });
}

describe("useResponsiveImage", () => {
  afterEach(() => {
    setViewportWidth(1024);
  });

  it("uses mobile image at ≤ 640px", () => {
    setViewportWidth(640);
    const { result } = renderHook(() => useResponsiveImage(car));
    expect(result.current).toBe(car.mobile);
  });

  it("uses tablet image between 641 and 1023px", () => {
    setViewportWidth(800);
    const { result } = renderHook(() => useResponsiveImage(car));
    expect(result.current).toBe(car.tablet);
  });

  it("uses desktop image at ≥ 1024px", () => {
    setViewportWidth(1280);
    const { result } = renderHook(() => useResponsiveImage(car));
    expect(result.current).toBe(car.desktop);
  });

  it("updates when the viewport is resized", () => {
    setViewportWidth(500);
    const { result } = renderHook(() => useResponsiveImage(car));
    expect(result.current).toBe(car.mobile);

    act(() => {
      setViewportWidth(900);
      window.dispatchEvent(new Event("resize"));
    });
    expect(result.current).toBe(car.tablet);

    act(() => {
      setViewportWidth(1100);
      window.dispatchEvent(new Event("resize"));
    });
    expect(result.current).toBe(car.desktop);
  });
});
