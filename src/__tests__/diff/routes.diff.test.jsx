import React from 'react';
import { describe, it, expect } from 'vitest';
import * as BaseAuth from '../../../.baseline/src/context/AuthContext.jsx';
import BaseSidebar from '../../../.baseline/src/components/layout/Sidebar.jsx';
import BaseAppShell from '../../../.baseline/src/components/layout/AppShell.jsx';
import * as CurAuth from '../../context/AuthContext.jsx';
import CurSidebar from '../../components/layout/Sidebar.jsx';
import CurAppShell from '../../components/layout/AppShell.jsx';
import { compareTrees, makeApi } from '../helpers/diffKit.jsx';
import { fixtures } from '../helpers/fixtures.js';

const baselineSidebar = { Page: BaseSidebar, AuthProvider: BaseAuth.AuthProvider };
const currentSidebar = { Page: CurSidebar, AuthProvider: CurAuth.AuthProvider };

const baselineAppShell = { Page: BaseAppShell, AuthProvider: BaseAuth.AuthProvider };
const currentAppShell = { Page: CurAppShell, AuthProvider: CurAuth.AuthProvider };

describe('Routes, Sidebar & Navigation Invariants', () => {
  describe('Sidebar Navigation (Invariant I5)', () => {
    it('renders Sidebar identically for owner with REPORTS and SETTINGS visible', async () => {
      const { a, b } = await compareTrees(baselineSidebar, currentSidebar, () => ({
        route: '/dashboard',
        session: fixtures.sessionFor('owner'),
        api: makeApi(fixtures.apiResults),
      }));

      expect(b.snaps).toEqual(a.snaps);
      expect(b.calls).toEqual(a.calls);

      const navText = b.snaps[0].html;
      expect(navText).toContain('DASHBOARD');
      expect(navText).toContain('CLIENTS');
      expect(navText).toContain('REPORTS');
      expect(navText).toContain('SETTINGS');
      expect(navText).toContain('Owner');
    });

    it('renders Sidebar identically for reception, strictly hiding REPORTS', async () => {
      const { a, b } = await compareTrees(baselineSidebar, currentSidebar, () => ({
        route: '/dashboard',
        session: fixtures.sessionFor('reception'),
        api: makeApi(fixtures.apiResults),
      }));

      expect(b.snaps).toEqual(a.snaps);
      expect(b.calls).toEqual(a.calls);

      const navText = b.snaps[0].html;
      expect(navText).toContain('DASHBOARD');
      expect(navText).toContain('CLIENTS');
      expect(navText).not.toContain('REPORTS');
      expect(navText).toContain('SETTINGS');
      expect(navText).toContain('Reception');
    });
  });

  describe('AppShell Layout Integration', () => {
    it('renders AppShell identically for owner and reception', async () => {
      for (const role of ['owner', 'reception']) {
        const { a, b } = await compareTrees(baselineAppShell, currentAppShell, () => ({
          route: '/dashboard',
          session: fixtures.sessionFor(role),
          api: makeApi(fixtures.apiResults),
        }));

        expect(b.snaps).toEqual(a.snaps);
        expect(b.calls).toEqual(a.calls);
      }
    });
  });
});
