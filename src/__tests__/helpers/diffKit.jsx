import React from 'react';
import { render, act, cleanup } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { vi } from 'vitest';

export const wait = (ms) => act(async () => { await new Promise((r) => setTimeout(r, ms)); });
export const flush = async () => { for (let i = 0; i < 6; i += 1) await wait(0); };

export function normalizeHtml(html) {
  return html
    .replace(/\/\.baseline\/src\//g, '/src/')
    .replace(/:r[0-9a-z]+:/g, ':rX:')
    .replace(/recharts\d+/g, 'recharts#')
    .replace(/\s+/g, ' ')
    .trim();
}

// Fake window.electronAPI: any path resolves to results[path] (value or function) or { success: true }.
// Names starting with "on" (event subscriptions) return an unsubscribe function.
export function makeApi(results = {}) {
  const calls = [];
  const make = (parts) => new Proxy(function () {}, {
    get(_t, p) {
      if (p === '__calls') return calls;
      if (p === 'then' || typeof p === 'symbol') return undefined;
      return make(parts.concat(String(p)));
    },
    apply(_t, _this, args) {
      const key = parts.join('.');
      calls.push({ key, args: JSON.parse(JSON.stringify(args)) });
      if (/^on[A-Z]/.test(parts[parts.length - 1])) return () => {};
      const r = key in results ? results[key] : { success: true };
      return Promise.resolve(typeof r === 'function' ? r(...args) : JSON.parse(JSON.stringify(r)));
    },
  });
  return make([]);
}

// tree = { Page, AuthProvider }. scenario(utils, snap) performs interactions.
export async function runTree(tree, { route = '/', path = '*', session = {}, api, now = '2026-11-07T10:00:00', scenario }) {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(now));
  sessionStorage.clear(); localStorage.clear();
  Object.entries(session).forEach(([k, v]) => sessionStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)));
  window.electronAPI = api;
  const snaps = [];
  let utils;
  await act(async () => {
    utils = render(
      <MemoryRouter initialEntries={[route]}>
        <tree.AuthProvider>
          <Routes><Route path={path} element={<tree.Page />} /></Routes>
        </tree.AuthProvider>
      </MemoryRouter>,
    );
  });
  await flush();
  const snap = (label) => snaps.push({ label, html: normalizeHtml(utils.container.innerHTML) });
  snap('initial');
  if (scenario) await scenario(utils, snap);
  const result = { snaps, calls: api.__calls, storage: JSON.stringify(Object.entries(sessionStorage).sort()) };
  cleanup(); vi.useRealTimers();
  return result;
}

// Runs the same scenario on baseline and current trees; returns both results for toEqual.
export async function compareTrees(baseline, current, makeOpts) {
  const a = await runTree(baseline, makeOpts());
  const b = await runTree(current, makeOpts());
  return { a, b };
}
