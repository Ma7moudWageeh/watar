// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { dictionaries, translate, STORAGE_KEY } from '../../i18n';
import { LanguageProvider, useLanguage } from '../../context/LanguageContext';
import { LanguageSettingsCard } from '../../features/settings/components/LanguageSettingsCard';
import { LanguageTogglePill } from '../../components/common/LanguageTogglePill';

function collectKeys(obj, prefix = '') {
  const keys = [];
  for (const [k, v] of Object.entries(obj)) {
    const next = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...collectKeys(v, next));
    } else {
      keys.push(next);
    }
  }
  return keys.sort();
}

function SampleConsumer() {
  const { lang, isRTL, t } = useLanguage();
  return (
    <div>
      <span data-testid="lang-code">{lang}</span>
      <span data-testid="is-rtl">{String(isRTL)}</span>
      <span data-testid="dash-title">{t('dashboard.title')}</span>
      <span data-testid="welcome-text">{t('dashboard.welcomeBack', { name: 'Ahmed' })}</span>
    </div>
  );
}

describe('Bilingual EN/AR i18n Engine & LanguageContext', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.dir = 'ltr';
    document.documentElement.lang = 'en';
  });

  afterEach(() => {
    cleanup();
  });

  it('defaults to English (ltr) when watar_lang is unset', () => {
    render(
      <LanguageProvider>
        <SampleConsumer />
      </LanguageProvider>
    );

    expect(screen.getByTestId('lang-code').textContent).toBe('en');
    expect(screen.getByTestId('is-rtl').textContent).toBe('false');
    expect(screen.getByTestId('dash-title').textContent).toBe('Dashboard');
    expect(screen.getByTestId('welcome-text').textContent).toBe('Welcome back, Ahmed');
    expect(document.documentElement.dir).toBe('ltr');
    expect(document.documentElement.lang).toBe('en');
  });

  it('switches to Arabic (rtl) via LanguageSettingsCard, persists to localStorage, and updates UI immediately', () => {
    render(
      <LanguageProvider>
        <LanguageSettingsCard />
        <SampleConsumer />
      </LanguageProvider>
    );

    fireEvent.click(screen.getByTestId('lang-btn-ar'));

    expect(screen.getByTestId('lang-code').textContent).toBe('ar');
    expect(screen.getByTestId('is-rtl').textContent).toBe('true');
    expect(screen.getByTestId('dash-title').textContent).toBe('لوحة التحكم');
    expect(screen.getByTestId('welcome-text').textContent).toBe('مرحباً بعودتك، Ahmed');
    expect(document.documentElement.dir).toBe('rtl');
    expect(document.documentElement.lang).toBe('ar');
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe('ar');

    fireEvent.click(screen.getByTestId('lang-btn-en'));
    expect(document.documentElement.dir).toBe('ltr');
    expect(document.documentElement.lang).toBe('en');
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe('en');
  });

  it('restores persisted Arabic language on mount and toggles via LanguageTogglePill', () => {
    window.localStorage.setItem(STORAGE_KEY, 'ar');

    render(
      <LanguageProvider>
        <LanguageTogglePill />
        <SampleConsumer />
      </LanguageProvider>
    );

    expect(document.documentElement.dir).toBe('rtl');
    expect(document.documentElement.lang).toBe('ar');
    expect(screen.getByTestId('dash-title').textContent).toBe('لوحة التحكم');

    fireEvent.click(screen.getByTestId('language-toggle-pill'));
    expect(document.documentElement.dir).toBe('ltr');
    expect(screen.getByTestId('dash-title').textContent).toBe('Dashboard');
  });

  it('falls back cleanly to key when missing and supports interpolation', () => {
    expect(translate('en', 'nonexistent.key')).toBe('nonexistent.key');
    expect(translate('ar', 'clients.header.totalRegistered', { count: 42 })).toBe(
      'إجمالي المشتركين المسجلين: 42'
    );
  });

  it('enforces 100% key parity across all Batch 1 namespaces (en vs ar) with zero em-dashes', () => {
    const namespaces = ['common', 'auth', 'dashboard', 'clients', 'settings'];
    for (const ns of namespaces) {
      const enKeys = collectKeys(dictionaries.en[ns]);
      const arKeys = collectKeys(dictionaries.ar[ns]);
      expect(arKeys, `Namespace "${ns}" key mismatch`).toEqual(enKeys);

      for (const k of enKeys) {
        const enVal = translate('en', `${ns}.${k}`);
        const arVal = translate('ar', `${ns}.${k}`);
        expect(enVal.length).toBeGreaterThan(0);
        expect(arVal.length).toBeGreaterThan(0);
        expect(enVal.includes('\u2014'), `Em-dash in en.${ns}.${k}`).toBe(false);
        expect(arVal.includes('\u2014'), `Em-dash in ar.${ns}.${k}`).toBe(false);
      }
    }
  });
});
