import { GlobalRegistrator } from '@happy-dom/global-registrator';
import '@/i18n';

GlobalRegistrator.register();

window.location.href = 'http://localhost:5173/';

class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

globalThis.ResizeObserver = ResizeObserverMock;

if (!Element.prototype.hasPointerCapture) {
  Element.prototype.hasPointerCapture = () => false;
}

if (!Element.prototype.setPointerCapture) {
  Element.prototype.setPointerCapture = () => {};
}

if (!Element.prototype.releasePointerCapture) {
  Element.prototype.releasePointerCapture = () => {};
}

if (!HTMLElement.prototype.scrollIntoView) {
  HTMLElement.prototype.scrollIntoView = () => {};
}

// Tests assert final values, so report "prefers reduced motion" and skip count-up animations.
// Tests that exercise motion override `window.matchMedia` themselves.
const matchMedia = window.matchMedia?.bind(window);

if (matchMedia) {
  window.matchMedia = (query: string) =>
    query.includes('prefers-reduced-motion: no-preference')
      ? ({ ...matchMedia(query), matches: false } as MediaQueryList)
      : matchMedia(query);
}
