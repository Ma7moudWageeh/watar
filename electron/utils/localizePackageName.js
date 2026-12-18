'use strict';

const PACKAGE_NAME_AR_MAP = {
  '1 month': 'شهري',
  'month 1': 'شهري',
  monthly: 'شهري',
  '1-month': 'شهري',
  '3 months': '3 شهور',
  'months 3': '3 شهور',
  quarterly: '3 شهور',
  '3-months': '3 شهور',
  '6 months': '6 شهور',
  'months 6': '6 شهور',
  'semi-annual': '6 شهور',
  'half year': '6 شهور',
  '6-months': '6 شهور',
  '12 months': 'سنوي',
  'months 12': 'سنوي',
  '1 year': 'سنوي',
  annual: 'سنوي',
  yearly: 'سنوي',
  daily: 'يومي',
  'day pass': 'يومي',
  '1 day': 'يومي',
  weekly: 'أسبوعي',
  '1 week': 'أسبوعي',
};

function localizePackageName(name, lang) {
  if (!name || lang !== 'ar') return name;
  const normalized = String(name).trim().toLowerCase().replace(/\s+/g, ' ');
  return PACKAGE_NAME_AR_MAP[normalized] || name;
}

module.exports = { PACKAGE_NAME_AR_MAP, localizePackageName };
