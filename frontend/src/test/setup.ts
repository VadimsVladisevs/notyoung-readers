import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { server } from './server';

// jsdom has no matchMedia; Swiper's breakpoints need it.
window.matchMedia ??= (query: string) => ({
  matches: false,
  media: query,
  onchange: null,
  addListener: () => {},
  removeListener: () => {},
  addEventListener: () => {},
  removeEventListener: () => {},
  dispatchEvent: () => false,
});

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(async () => {
  // Swiper handles a focused slide in the next frame and throws if it's unmounted by then.
  await new Promise(requestAnimationFrame);
  cleanup();
  server.resetHandlers();
});
afterAll(() => server.close());
