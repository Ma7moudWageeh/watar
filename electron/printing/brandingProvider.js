'use strict';

const VALID_PAPER_SIZES = ['80mm', '58mm', 'A5', 'A4'];
const DEFAULT_PAPER_SIZE = '80mm';
const POWERED_BY_LABEL = 'Powered by Gym Pro';

const PAPER_SPECS = {
  '80mm': {
    id: '80mm',
    label: '80mm Thermal Roll',
    isThermal: true,
    cssPageSize: '80mm auto',
    cssMargin: '2mm',
    containerWidth: '72mm',
    electronPageSize: { width: 80000, height: 297000 }
  },
  '58mm': {
    id: '58mm',
    label: '58mm Thermal Roll',
    isThermal: true,
    cssPageSize: '58mm auto',
    cssMargin: '2mm',
    containerWidth: '52mm',
    electronPageSize: { width: 58000, height: 297000 }
  },
  'A5': {
    id: 'A5',
    label: 'A5 Sheet',
    isThermal: false,
    cssPageSize: 'A5 portrait',
    cssMargin: '6mm',
    containerWidth: '136mm',
    electronPageSize: 'A5'
  },
  'A4': {
    id: 'A4',
    label: 'A4 Dual Copy',
    isThermal: false,
    cssPageSize: 'A4 portrait',
    cssMargin: '6mm',
    containerWidth: '196mm',
    electronPageSize: 'A4'
  }
};

function normalizePaperSize(value) {
  if (!value || typeof value !== 'string') return DEFAULT_PAPER_SIZE;
  const trimmed = value.trim();
  const matched = VALID_PAPER_SIZES.find((size) => size.toLowerCase() === trimmed.toLowerCase());
  return matched || DEFAULT_PAPER_SIZE;
}

function getPaperSpec(paperSize) {
  return PAPER_SPECS[normalizePaperSize(paperSize)];
}

function getBranding(settings = {}, options = {}) {
  const safeSettings = settings && typeof settings === 'object' ? settings : {};
  const rawName = safeSettings.receipt_gym_name ?? safeSettings.gymName ?? '';
  const rawContact = safeSettings.receipt_gym_contact ?? safeSettings.gymContact ?? '';
  const rawPaperSize = safeSettings.receipt_paper_size ?? safeSettings.paperSize ?? DEFAULT_PAPER_SIZE;
  const rawLogoFilename = safeSettings.receipt_logo_filename ?? safeSettings.logoFilename ?? '';

  const gymName = typeof rawName === 'string' && rawName.trim() ? rawName.trim() : 'Gym Pro';
  const gymContact = typeof rawContact === 'string' ? rawContact.trim() : '';
  const paperSize = normalizePaperSize(rawPaperSize);
  const paperSpec = getPaperSpec(paperSize);
  const logoDataUri = typeof options.logoDataUri === 'string'
    ? options.logoDataUri
    : (typeof safeSettings.logoDataUri === 'string' ? safeSettings.logoDataUri : '');

  return {
    gymName,
    gymContact,
    paperSize,
    isThermal: paperSpec.isThermal,
    paperSpec,
    logoFilename: typeof rawLogoFilename === 'string' ? rawLogoFilename.trim() : '',
    logoDataUri,
    title: `${gymName} Receipt`,
    poweredBy: POWERED_BY_LABEL
  };
}

module.exports = {
  VALID_PAPER_SIZES,
  DEFAULT_PAPER_SIZE,
  POWERED_BY_LABEL,
  PAPER_SPECS,
  normalizePaperSize,
  getPaperSpec,
  getBranding
};
