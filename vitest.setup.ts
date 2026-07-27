import '@testing-library/jest-dom/vitest'

// jsdom n'implémente pas ResizeObserver — nécessaire si un écran utilise
// recharts (ResponsiveContainer).
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
;(globalThis as typeof globalThis & { ResizeObserver: typeof ResizeObserverStub }).ResizeObserver =
  ResizeObserverStub

// jsdom n'implémente pas non plus Element.scrollIntoView.
if (!Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = () => {}
}

// Requis par les composants Radix UI (Select, Dropdown...) qui vérifient la
// pointer capture — absente de jsdom.
if (!Element.prototype.hasPointerCapture) {
  Element.prototype.hasPointerCapture = () => false
}
if (!Element.prototype.setPointerCapture) {
  Element.prototype.setPointerCapture = () => {}
}
if (!Element.prototype.releasePointerCapture) {
  Element.prototype.releasePointerCapture = () => {}
}
