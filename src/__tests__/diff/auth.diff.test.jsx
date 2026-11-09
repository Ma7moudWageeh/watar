import React from 'react';
import { describe, it, expect } from 'vitest';
import { fireEvent } from '@testing-library/react';
import * as BaseAuth from '../../../.baseline/src/context/AuthContext.jsx';
import BaseLogin from '../../../.baseline/src/pages/Login.jsx';
import BaseSetupWizard from '../../../.baseline/src/pages/SetupWizard.jsx';
import * as CurAuth from '../../context/AuthContext.jsx';
import CurLogin from '../../pages/Login.jsx';
import CurSetupWizard from '../../pages/SetupWizard.jsx';
import { compareTrees, makeApi, flush } from '../helpers/diffKit.jsx';
import { fixtures } from '../helpers/fixtures.js';

const baselineLogin = { Page: BaseLogin, AuthProvider: BaseAuth.AuthProvider };
const currentLogin = { Page: CurLogin, AuthProvider: CurAuth.AuthProvider };

const baselineSetup = { Page: BaseSetupWizard, AuthProvider: BaseAuth.AuthProvider };
const currentSetup = { Page: CurSetupWizard, AuthProvider: CurAuth.AuthProvider };

describe('Auth Differential & Behavior Tests', () => {
  describe('Login Page', () => {
    it('renders initial login form identically', async () => {
      const { a, b } = await compareTrees(baselineLogin, currentLogin, () => ({
        route: '/login',
        api: makeApi(fixtures.apiResults),
      }));

      expect(b.snaps).toEqual(a.snaps);
      expect(b.calls).toEqual(a.calls);
    });

    it('shows validation error when username or password are empty', async () => {
      const scenario = async (utils, snap) => {
        const form = utils.container.querySelector('form');
        fireEvent.submit(form);
        await flush();
        snap('login-validation-empty');
      };

      const { a, b } = await compareTrees(baselineLogin, currentLogin, () => ({
        route: '/login',
        api: makeApi(fixtures.apiResults),
        scenario,
      }));

      expect(b.snaps).toEqual(a.snaps);
      expect(b.calls).toEqual(a.calls);
    });

    it('handles login API error for invalid credentials', async () => {
      const scenario = async (utils, snap) => {
        const usernameInput = utils.container.querySelector('input[name="username"]');
        const passwordInput = utils.container.querySelector('input[name="password"]');
        fireEvent.change(usernameInput, { target: { name: 'username', value: 'wronguser' } });
        fireEvent.change(passwordInput, { target: { name: 'password', value: 'wrongpass' } });

        const form = utils.container.querySelector('form');
        fireEvent.submit(form);
        await flush();
        snap('login-error-displayed');
      };

      const customApi = {
        ...fixtures.apiResults,
        'auth.login': { error: 'Invalid username or password' },
      };

      const { a, b } = await compareTrees(baselineLogin, currentLogin, () => ({
        route: '/login',
        api: makeApi(customApi),
        scenario,
      }));

      expect(b.snaps).toEqual(a.snaps);
      expect(b.calls).toEqual(a.calls);
    });

    it('executes successful login flow', async () => {
      const scenario = async (utils, snap) => {
        const usernameInput = utils.container.querySelector('input[name="username"]');
        const passwordInput = utils.container.querySelector('input[name="password"]');
        fireEvent.change(usernameInput, { target: { name: 'username', value: 'admin' } });
        fireEvent.change(passwordInput, { target: { name: 'password', value: 'correctpassword' } });

        const form = utils.container.querySelector('form');
        fireEvent.submit(form);
        await flush();
        snap('login-success');
      };

      const { a, b } = await compareTrees(baselineLogin, currentLogin, () => ({
        route: '/login',
        api: makeApi(fixtures.apiResults),
        scenario,
      }));

      expect(b.snaps).toEqual(a.snaps);
      expect(b.calls).toEqual(a.calls);
    });

    it('handles forgot password two-step modal flow', async () => {
      const scenario = async (utils, snap) => {
        // Open modal
        const forgotBtn = utils.container.querySelector('button[type="button"]');
        fireEvent.click(forgotBtn);
        await flush();
        snap('forgot-modal-opened-step1');

        // Step 1: Submit empty to trigger validation
        const step1Form = utils.container.querySelector('.fixed form');
        fireEvent.submit(step1Form);
        await flush();
        snap('forgot-step1-empty-error');

        // Step 1: Fill username and pin
        const usernameInput = utils.container.querySelector('.fixed input[name="username"]');
        const pinInput = utils.container.querySelector('.fixed input[name="masterPin"]');
        fireEvent.change(usernameInput, { target: { name: 'username', value: 'admin' } });
        fireEvent.change(pinInput, { target: { name: 'masterPin', value: '1234' } });

        fireEvent.submit(step1Form);
        await flush();
        snap('forgot-modal-step2-rendered');

        // Step 2: Password mismatch
        const newPassInput = utils.container.querySelector('.fixed input[name="newPassword"]');
        const confirmPassInput = utils.container.querySelector('.fixed input[name="confirmPassword"]');
        fireEvent.change(newPassInput, { target: { name: 'newPassword', value: 'newpassword123' } });
        fireEvent.change(confirmPassInput, { target: { name: 'confirmPassword', value: 'mismatch' } });

        const step2Form = utils.container.querySelector('.fixed form');
        fireEvent.submit(step2Form);
        await flush();
        snap('forgot-step2-mismatch-error');

        // Step 2: Matching passwords submit
        fireEvent.change(confirmPassInput, { target: { name: 'confirmPassword', value: 'newpassword123' } });
        fireEvent.submit(step2Form);
        await flush();
        snap('forgot-step2-success');
      };

      const { a, b } = await compareTrees(baselineLogin, currentLogin, () => ({
        route: '/login',
        api: makeApi(fixtures.apiResults),
        scenario,
      }));

      expect(b.snaps).toEqual(a.snaps);
      expect(b.calls).toEqual(a.calls);
    });
  });

  describe('SetupWizard Page', () => {
    it('renders initial setup form identically', async () => {
      const { a, b } = await compareTrees(baselineSetup, currentSetup, () => ({
        route: '/setup',
        api: makeApi(fixtures.apiResults),
      }));

      expect(b.snaps).toEqual(a.snaps);
      expect(b.calls).toEqual(a.calls);
    });

    it('validates required fields, password match, and PIN format', async () => {
      const scenario = async (utils, snap) => {
        const form = utils.container.querySelector('form');

        // Empty submit
        fireEvent.submit(form);
        await flush();
        snap('setup-empty-error');

        // Fill with password mismatch
        const fullName = utils.container.querySelector('input[name="fullName"]');
        const username = utils.container.querySelector('input[name="username"]');
        const password = utils.container.querySelector('input[name="password"]');
        const confirmPassword = utils.container.querySelector('input[name="confirmPassword"]');
        const masterPin = utils.container.querySelector('input[name="masterPin"]');

        fireEvent.change(fullName, { target: { name: 'fullName', value: 'Owner Name' } });
        fireEvent.change(username, { target: { name: 'username', value: 'owner' } });
        fireEvent.change(password, { target: { name: 'password', value: 'secret' } });
        fireEvent.change(confirmPassword, { target: { name: 'confirmPassword', value: 'wrong' } });
        fireEvent.change(masterPin, { target: { name: 'masterPin', value: '1234' } });

        fireEvent.submit(form);
        await flush();
        snap('setup-password-mismatch');

        // Fix password, invalid PIN (not 4-6 digits)
        fireEvent.change(confirmPassword, { target: { name: 'confirmPassword', value: 'secret' } });
        fireEvent.change(masterPin, { target: { name: 'masterPin', value: '12' } });

        fireEvent.submit(form);
        await flush();
        snap('setup-pin-invalid');
      };

      const { a, b } = await compareTrees(baselineSetup, currentSetup, () => ({
        route: '/setup',
        api: makeApi(fixtures.apiResults),
        scenario,
      }));

      expect(b.snaps).toEqual(a.snaps);
      expect(b.calls).toEqual(a.calls);
    });

    it('submits valid setup form, calls setupOwner and auto-logins', async () => {
      const scenario = async (utils, snap) => {
        const form = utils.container.querySelector('form');
        const fullName = utils.container.querySelector('input[name="fullName"]');
        const username = utils.container.querySelector('input[name="username"]');
        const password = utils.container.querySelector('input[name="password"]');
        const confirmPassword = utils.container.querySelector('input[name="confirmPassword"]');
        const masterPin = utils.container.querySelector('input[name="masterPin"]');

        fireEvent.change(fullName, { target: { name: 'fullName', value: 'Master Admin' } });
        fireEvent.change(username, { target: { name: 'username', value: 'admin' } });
        fireEvent.change(password, { target: { name: 'password', value: 'adminpass123' } });
        fireEvent.change(confirmPassword, { target: { name: 'confirmPassword', value: 'adminpass123' } });
        fireEvent.change(masterPin, { target: { name: 'masterPin', value: '9876' } });

        fireEvent.submit(form);
        await flush();
        snap('setup-submitted-success');
      };

      const { a, b } = await compareTrees(baselineSetup, currentSetup, () => ({
        route: '/setup',
        api: makeApi(fixtures.apiResults),
        scenario,
      }));

      expect(b.snaps).toEqual(a.snaps);
      expect(b.calls).toEqual(a.calls);
    });
  });
});
