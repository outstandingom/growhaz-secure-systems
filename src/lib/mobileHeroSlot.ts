export interface MobileHeroSlot {
  cx: number;
  cy: number;
  width: number;
  height: number;
  visibleRatio: number;
}

const CACHE_TTL_MS = 120;
let cachedSlot: MobileHeroSlot | null = null;
let cachedAt = 0;
let cachedW = 0;
let cachedH = 0;
let listenersBound = false;

export function invalidateMobileHeroSlotCache() {
  cachedAt = 0;
}

function bindCacheInvalidators() {
  if (listenersBound || typeof window === "undefined") return;
  listenersBound = true;
  window.addEventListener("scroll", invalidateMobileHeroSlotCache, { passive: true });
  window.addEventListener("resize", invalidateMobileHeroSlotCache);
}

/**
 * Measures the active page's empty `[data-mobile-hero-slot]` spacer on mobile (<1024px)
 * with a short cache invalidated on scroll/resize to prevent per-frame layout thrashing.
 */
export function readMobileHeroSlot(
  viewportW: number,
  viewportH: number
): MobileHeroSlot | null {
  if (viewportW >= 1024 || typeof document === "undefined") return null;
  bindCacheInvalidators();

  const now = performance.now();
  if (
    cachedAt > 0 &&
    now - cachedAt < CACHE_TTL_MS &&
    cachedW === viewportW &&
    cachedH === viewportH
  ) {
    return cachedSlot;
  }

  cachedW = viewportW;
  cachedH = viewportH;
  cachedAt = now;

  const el = document.querySelector<HTMLElement>("[data-mobile-hero-slot]");
  if (!el) {
    cachedSlot = null;
    return null;
  }
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) {
    cachedSlot = null;
    return null;
  }

  const visibleTop = Math.max(rect.top, 0);
  const visibleBottom = Math.min(rect.bottom, viewportH);
  const visibleH = Math.max(0, visibleBottom - visibleTop);
  const visibleRatio = Math.max(0, Math.min(1, visibleH / rect.height));

  cachedSlot = {
    cx: rect.left + rect.width * 0.5,
    cy: rect.top + rect.height * 0.5 + 5,
    width: rect.width,
    height: rect.height,
    visibleRatio,
  };
  return cachedSlot;
}
