import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

function makeStorage() {
  let s = {};
  return {
    getItem: (k) => (k in s ? s[k] : null),
    setItem: (k, v) => { s[k] = String(v); },
    removeItem: (k) => { delete s[k]; },
    clear: () => { s = {}; },
    get length() { return Object.keys(s).length; },
    key: (i) => Object.keys(s)[i] || null,
  };
}

if (!globalThis.localStorage || typeof globalThis.localStorage.clear !== 'function') {
  globalThis.localStorage = makeStorage();
}
if (!globalThis.sessionStorage || typeof globalThis.sessionStorage.clear !== 'function') {
  globalThis.sessionStorage = makeStorage();
}

class RO { observe() {} unobserve() {} disconnect() {} }
globalThis.ResizeObserver = globalThis.ResizeObserver || RO;
window.matchMedia = window.matchMedia || ((q) => ({ matches: false, media: q, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent() { return false; } }));
window.scrollTo = () => {};
Element.prototype.scrollIntoView = Element.prototype.scrollIntoView || function () {};
afterEach(() => { cleanup(); });
