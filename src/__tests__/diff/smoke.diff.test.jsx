import { describe, it, expect } from 'vitest';
import * as BaseAuth from '../../../.baseline/src/context/AuthContext.jsx';
import BaseLogin from '../../../.baseline/src/pages/Login.jsx';
import BaseSetupWizard from '../../../.baseline/src/pages/SetupWizard.jsx';
import * as CurAuth from '../../context/AuthContext.jsx';
import CurLogin from '../../pages/Login.jsx';
import CurSetupWizard from '../../pages/SetupWizard.jsx';
import { compareTrees, makeApi } from '../helpers/diffKit.jsx';
import { fixtures } from '../helpers/fixtures.js';

const baselineLogin = { Page: BaseLogin, AuthProvider: BaseAuth.AuthProvider };
const currentLogin = { Page: CurLogin, AuthProvider: CurAuth.AuthProvider };

const baselineSetup = { Page: BaseSetupWizard, AuthProvider: BaseAuth.AuthProvider };
const currentSetup = { Page: CurSetupWizard, AuthProvider: CurAuth.AuthProvider };

describe('Smoke Differential: Baseline vs Current', () => {
  it('renders Login identically on baseline vs current', async () => {
    const { a, b } = await compareTrees(baselineLogin, currentLogin, () => ({
      route: '/login',
      api: makeApi(fixtures.apiResults),
    }));

    expect(b.snaps).toEqual(a.snaps);
    expect(b.calls).toEqual(a.calls);
  });

  it('renders SetupWizard identically on baseline vs current', async () => {
    const { a, b } = await compareTrees(baselineSetup, currentSetup, () => ({
      route: '/setup',
      api: makeApi(fixtures.apiResults),
    }));

    expect(b.snaps).toEqual(a.snaps);
    expect(b.calls).toEqual(a.calls);
  });
});
