import React from 'react';
import { describe, it, expect } from 'vitest';
import { fireEvent, act } from '@testing-library/react';
import * as BaseAuth from '../../../.baseline/src/context/AuthContext.jsx';
import BaseTopNav from '../../../.baseline/src/components/layout/TopNav.jsx';
import * as CurAuth from '../../context/AuthContext.jsx';
import CurTopNav from '../../components/layout/TopNav.jsx';
import { compareTrees, makeApi, flush } from '../helpers/diffKit.jsx';
import { fixtures } from '../helpers/fixtures.js';

const baselineTopNav = { Page: BaseTopNav, AuthProvider: BaseAuth.AuthProvider };
const currentTopNav = { Page: CurTopNav, AuthProvider: CurAuth.AuthProvider };

describe('TopNav Differential Tests', () => {
  it('renders initial TopNav identically for owner and reception', async () => {
    for (const role of ['owner', 'reception']) {
      const { a, b } = await compareTrees(baselineTopNav, currentTopNav, () => ({
        route: '/',
        session: fixtures.sessionFor(role),
        api: makeApi(fixtures.apiResults),
      }));

      expect(b.snaps).toEqual(a.snaps);
      expect(b.calls).toEqual(a.calls);
    }
  });

  it('toggles notification dropdown and dismisses notices identically', async () => {
    const scenario = async (utils, snap) => {
      // Toggle open
      let bellBtn = utils.container.querySelectorAll('button')[0];
      fireEvent.click(bellBtn);
      await flush();
      snap('dropdown-opened');

      // Click dismiss all if present
      const dismissBtn = Array.from(utils.container.querySelectorAll('button')).find(
        (b) => b.textContent.trim() === 'Dismiss All'
      );
      if (dismissBtn) {
        fireEvent.click(dismissBtn);
        await flush();
        snap('notices-dismissed');
      }

      // Toggle close
      bellBtn = utils.container.querySelectorAll('button')[0];
      fireEvent.click(bellBtn);
      await flush();
      snap('dropdown-closed');
    };

    const { a, b } = await compareTrees(baselineTopNav, currentTopNav, () => ({
      route: '/',
      session: fixtures.sessionFor('owner'),
      api: makeApi(fixtures.apiResults),
      scenario,
    }));

    expect(b.snaps).toEqual(a.snaps);
    expect(b.calls).toEqual(a.calls);
  });
});
