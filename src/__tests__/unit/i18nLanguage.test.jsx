// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { dictionaries, translate, STORAGE_KEY } from '../../i18n';
import { LanguageProvider, useLanguage } from '../../context/LanguageContext';
import { LanguageSettingsCard } from '../../features/settings/components/LanguageSettingsCard';
import { LanguageTogglePill } from '../../components/common/LanguageTogglePill';
import { localizePackageName } from '../../utils/localizePackageName';
import { buildReceiptHtml } from '../../../electron/printing/receiptTemplate';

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
      <span data-testid="reports-title">{t('reports.header.title')}</span>
      <span data-testid="backup-title">{t('settingsBackup.telegram.title')}</span>
    </div>
  );
}

describe('Bilingual EN/AR i18n Engine, LanguageContext & Receipts', () => {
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
    expect(screen.getByTestId('reports-title').textContent).toBe('Reports and Analytics');
    expect(screen.getByTestId('backup-title').textContent).toBe('Cloud Backup (Telegram Sync)');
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
    expect(screen.getByTestId('reports-title').textContent).toBe('التقارير والتحليلات');
    expect(screen.getByTestId('backup-title').textContent).toBe('النسخ السحابي (مزامنة تليجرام)');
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

  it('enforces 100% key parity across ALL namespaces (en vs ar) with zero em-dashes', () => {
    const namespaces = ['common', 'auth', 'dashboard', 'clients', 'reports', 'settings', 'settingsBackup'];
    expect(Object.keys(dictionaries.en).sort()).toEqual([...namespaces].sort());
    expect(Object.keys(dictionaries.ar).sort()).toEqual([...namespaces].sort());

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

  it('renders bilingual receipts in English (LTR) and Arabic (RTL) across 80mm, 58mm, A5, and A4', () => {
    const sampleData = {
      payment_id: '1042',
      client_name: 'Ahmed Hassan',
      client_code: 'WT-0042',
      client_phone: '01012345678',
      package_name: 'Monthly Plan',
      start_date: '2026-12-01',
      end_date: '2026-12-31',
      payment_date: '2026-12-01',
      planPrice: 500,
      paidAmount: 350,
      remainingAmount: 150,
    };

    const en80 = buildReceiptHtml('', { ...sampleData, lang: 'en' }, '', { paperSize: '80mm', gymName: 'WATAR' });
    expect(en80).toContain('<html lang="en" dir="ltr">');
    expect(en80).toContain('Member:');
    expect(en80).toContain('150.00 EGP');
    expect(en80).toContain('01/12/2026');
    expect(en80).toContain('Powered by WATAR');

    const ar80 = buildReceiptHtml('', { ...sampleData, lang: 'ar' }, '', { paperSize: '80mm', gymName: 'وَتَر جيم' });
    expect(ar80).toContain('<html lang="ar" dir="rtl">');
    expect(ar80).toContain('إيصال اشتراك');
    expect(ar80).toContain('اسم العضو');
    expect(ar80).toContain('الهاتف');
    expect(ar80).toContain('تاريخ البداية');
    expect(ar80).toContain('تاريخ الانتهاء');
    expect(ar80).toContain('الإجمالي');
    expect(ar80).toContain('المدفوع');
    expect(ar80).toContain('المتبقي');
    expect(ar80).toContain('150.00 ج.م');
    expect(ar80).toContain('01/12/2026');
    expect(ar80).toContain('Powered by WATAR');

    const ar58 = buildReceiptHtml('', { ...sampleData, lang: 'ar' }, '', { paperSize: '58mm' });
    expect(ar58).toContain('size: 58mm auto;');
    expect(ar58).toContain('<html lang="ar" dir="rtl">');

    const arA5 = buildReceiptHtml('', { ...sampleData, lang: 'ar' }, '', { paperSize: 'A5' });
    expect(arA5).toContain('size: A5 portrait;');
    expect(arA5).toContain('تاريخ الإصدار');
    expect(arA5).toContain('Powered by WATAR');

    const arA4 = buildReceiptHtml('', { ...sampleData, lang: 'ar' }, '', { paperSize: 'A4' });
    expect(arA4).toContain('size: A4 portrait;');
    expect(arA4).toContain('نسخة العضو');
    expect(arA4).toContain('نسخة أرشيف النادي');
    expect(arA4).toContain('قص هنا');
    expect(arA4).toContain('Powered by WATAR');
  });

  it('localizes default package names in Arabic mode while preserving English and custom names', () => {
    expect(localizePackageName('1 Month', 'en')).toBe('1 Month');
    expect(localizePackageName('3 Months', 'en')).toBe('3 Months');
    expect(localizePackageName('Annual', 'en')).toBe('Annual');

    expect(localizePackageName('1 Month', 'ar')).toBe('شهري');
    expect(localizePackageName('  month   1 ', 'ar')).toBe('شهري');
    expect(localizePackageName('Monthly', 'ar')).toBe('شهري');
    expect(localizePackageName('1-month', 'ar')).toBe('شهري');

    expect(localizePackageName('3 Months', 'ar')).toBe('3 شهور');
    expect(localizePackageName('Quarterly', 'ar')).toBe('3 شهور');
    expect(localizePackageName('6 Months', 'ar')).toBe('6 شهور');
    expect(localizePackageName('Semi-Annual', 'ar')).toBe('6 شهور');
    expect(localizePackageName('Half Year', 'ar')).toBe('6 شهور');

    expect(localizePackageName('12 Months', 'ar')).toBe('سنوي');
    expect(localizePackageName('1 Year', 'ar')).toBe('سنوي');
    expect(localizePackageName('Annual', 'ar')).toBe('سنوي');
    expect(localizePackageName('Yearly', 'ar')).toBe('سنوي');

    expect(localizePackageName('Daily', 'ar')).toBe('يومي');
    expect(localizePackageName('Day Pass', 'ar')).toBe('يومي');
    expect(localizePackageName('Weekly', 'ar')).toBe('أسبوعي');

    expect(localizePackageName('VIP Gold Pass', 'ar')).toBe('VIP Gold Pass');
    expect(localizePackageName('', 'ar')).toBe('');
    expect(localizePackageName(null, 'ar')).toBeNull();

    const receiptArDefault = buildReceiptHtml('', {
      payment_id: '201',
      client_name: 'Karim',
      package_name: '1 Month',
      planPrice: 300,
      paidAmount: 300,
      lang: 'ar',
    }, '', { paperSize: '80mm', gymName: 'وَتَر' });
    expect(receiptArDefault).toContain('شهري');

    const receiptArCustom = buildReceiptHtml('', {
      payment_id: '202',
      client_name: 'Karim',
      package_name: 'VIP Quarter',
      planPrice: 900,
      paidAmount: 900,
      lang: 'ar',
    }, '', { paperSize: '80mm', gymName: 'وَتَر' });
    expect(receiptArCustom).toContain('VIP Quarter');
  });
});
