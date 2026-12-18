import enCommon from './locales/en/common';
import enAuth from './locales/en/auth';
import enDashboard from './locales/en/dashboard';
import enClients from './locales/en/clients';
import enReports from './locales/en/reports';
import enSettings from './locales/en/settings';
import enSettingsBackup from './locales/en/settingsBackup';

import arCommon from './locales/ar/common';
import arAuth from './locales/ar/auth';
import arDashboard from './locales/ar/dashboard';
import arClients from './locales/ar/clients';
import arReports from './locales/ar/reports';
import arSettings from './locales/ar/settings';
import arSettingsBackup from './locales/ar/settingsBackup';

export const SUPPORTED_LANGS = ['en', 'ar'];
export const DEFAULT_LANG = 'en';
export const STORAGE_KEY = 'watar_lang';

export const dictionaries = {
  en: {
    common: enCommon,
    auth: enAuth,
    dashboard: enDashboard,
    clients: enClients,
    reports: enReports,
    settings: enSettings,
    settingsBackup: enSettingsBackup,
  },
  ar: {
    common: arCommon,
    auth: arAuth,
    dashboard: arDashboard,
    clients: arClients,
    reports: arReports,
    settings: arSettings,
    settingsBackup: arSettingsBackup,
  },
};

function resolvePath(obj, path) {
  if (!obj || typeof path !== 'string') return undefined;
  const parts = path.split('.');
  let current = obj;
  for (let i = 0; i < parts.length; i += 1) {
    if (current == null || typeof current !== 'object') return undefined;
    current = current[parts[i]];
  }
  return current;
}

function interpolate(template, params) {
  if (typeof template !== 'string' || !params) return template;
  return template.replace(/\{(\w+)\}/g, (match, token) => (
    Object.prototype.hasOwnProperty.call(params, token) && params[token] !== undefined
      ? String(params[token])
      : match
  ));
}

export function normalizeLang(value) {
  return SUPPORTED_LANGS.includes(value) ? value : DEFAULT_LANG;
}

export function translate(lang, key, params) {
  const safeLang = normalizeLang(lang);
  const value = resolvePath(dictionaries[safeLang], key);
  if (typeof value === 'string') {
    return interpolate(value, params);
  }
  if (safeLang !== DEFAULT_LANG) {
    const fallback = resolvePath(dictionaries[DEFAULT_LANG], key);
    if (typeof fallback === 'string') {
      return interpolate(fallback, params);
    }
  }
  return key;
}

export default translate;
