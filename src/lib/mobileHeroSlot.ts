export interface MobileHeroSlot {
  cx: number;
  cy: number;
  width: number;
  height: number;
  visibleRatio: number;
}

/**
 * Measures the active page's empty `[data-mobile-hero-slot]` spacer on mobile (<1024px)
 * so the existing desktop core visuals can resize and sit cleanly underneath hero text.
 */
export function readMobileHeroSlot(
  viewportW: number,
  viewportH: number
): MobileHeroSlot | null {
  if (viewportW >= 1024 || typeof document === "undefined") return null;
  const el = document.querySelector<HTMLElement>("[data-mobile-hero-slot]");
  if (!el) return null;
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;

  const visibleTop = Math.max(rect.top, 0);
  const visibleBottom = Math.min(rect.bottom, viewportH);
  const visibleH = Math.max(0, visibleBottom - visibleTop);
  const visibleRatio = Math.max(0, Math.min(1, visibleH / rect.height));

  return {
    cx: rect.left + rect.width * 0.5,
    cy: rect.top + rect.height * 0.5,
    width: rect.width,
    height: rect.height,
    visibleRatio,
  };
}
