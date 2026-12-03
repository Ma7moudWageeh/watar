'use strict';

const fs = require('fs');
const path = require('path');
const { getUserDataDir } = require('../core/paths');
const { withTransaction } = require('../core/db/transaction');
const {
  VALID_PAPER_SIZES,
  DEFAULT_PAPER_SIZE,
  normalizePaperSize,
  getBranding
} = require('../printing/brandingProvider');

const BRANDING_SETTINGS_KEYS = [
  'receipt_gym_name',
  'receipt_gym_contact',
  'receipt_paper_size',
  'receipt_logo_filename'
];

const ALLOWED_LOGO_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp']);
const MAX_LOGO_BYTES = 2 * 1024 * 1024;

function mimeFromExt(ext) {
  const clean = String(ext || '').toLowerCase();
  if (clean === '.png') return 'image/png';
  if (clean === '.jpg' || clean === '.jpeg') return 'image/jpeg';
  if (clean === '.webp') return 'image/webp';
  return 'application/octet-stream';
}

function createReceiptBrandingService(deps = {}) {
  const { db, repos = {}, platform, userDataDir, fsAdapter } = deps;
  const fsImpl = fsAdapter || fs;

  const resolveUserData = () => (
    userDataDir || (platform && platform.getPath ? platform.getPath('userData') : getUserDataDir())
  );

  const getBrandingDir = () => path.join(resolveUserData(), 'branding');

  function readSettingsMap() {
    if (!repos.appSettings || typeof repos.appSettings.getByKeys !== 'function') {
      return {};
    }
    const rows = repos.appSettings.getByKeys(BRANDING_SETTINGS_KEYS) || [];
    const map = {};
    for (const row of rows) {
      map[row.key] = row.value ?? '';
    }
    return map;
  }

  function resolveLogoDataUri(filename) {
    if (!filename || typeof filename !== 'string') return '';
    const safeName = path.basename(filename.trim());
    if (!safeName) return '';
    const logoPath = path.join(getBrandingDir(), safeName);
    if (!fsImpl.existsSync(logoPath)) return '';
    try {
      const ext = path.extname(safeName);
      const buf = fsImpl.readFileSync(logoPath);
      return `data:${mimeFromExt(ext)};base64,${buf.toString('base64')}`;
    } catch {
      return '';
    }
  }

  function clearBrandingDirFiles() {
    const dir = getBrandingDir();
    if (!fsImpl.existsSync(dir)) return;
    for (const entry of fsImpl.readdirSync(dir)) {
      const target = path.join(dir, entry);
      try {
        if (fsImpl.statSync(target).isFile()) {
          fsImpl.unlinkSync(target);
        }
      } catch {
        // Ignore cleanup errors
      }
    }
  }

  async function getReceiptBranding() {
    try {
      const settings = readSettingsMap();
      const logoDataUri = resolveLogoDataUri(settings.receipt_logo_filename);
      const branding = getBranding(settings, { logoDataUri });
      return {
        success: true,
        gymName: settings.receipt_gym_name ?? '',
        effectiveGymName: branding.gymName,
        gymContact: settings.receipt_gym_contact ?? '',
        paperSize: branding.paperSize,
        logoFilename: branding.logoFilename,
        logoDataUri: branding.logoDataUri,
        validPaperSizes: VALID_PAPER_SIZES
      };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }

  async function saveReceiptBranding(payload = {}) {
    try {
      const input = payload && typeof payload === 'object' ? payload : {};
      const gymName = typeof input.gymName === 'string'
        ? input.gymName.trim().slice(0, 80)
        : (typeof input.receipt_gym_name === 'string' ? input.receipt_gym_name.trim().slice(0, 80) : '');
      const gymContact = typeof input.gymContact === 'string'
        ? input.gymContact.trim().slice(0, 100)
        : (typeof input.receipt_gym_contact === 'string' ? input.receipt_gym_contact.trim().slice(0, 100) : '');
      const rawPaper = input.paperSize ?? input.receipt_paper_size ?? DEFAULT_PAPER_SIZE;
      if (typeof rawPaper === 'string' && !VALID_PAPER_SIZES.some((s) => s.toLowerCase() === rawPaper.trim().toLowerCase())) {
        return { success: false, error: 'Unsupported paper size selected.' };
      }
      const paperSize = normalizePaperSize(rawPaper);

      const writeSettings = () => {
        repos.appSettings.setValue('receipt_gym_name', gymName);
        repos.appSettings.setValue('receipt_gym_contact', gymContact);
        repos.appSettings.setValue('receipt_paper_size', paperSize);
      };

      if (db) {
        withTransaction(db, writeSettings);
      } else {
        writeSettings();
      }

      return await getReceiptBranding();
    } catch (err) {
      return { success: false, error: err.message };
    }
  }

  async function uploadReceiptLogo(options = {}) {
    try {
      let sourcePath = options && typeof options === 'object' ? options.filePath : null;

      if (!sourcePath) {
        if (!platform || typeof platform.showOpenDialog !== 'function') {
          return { success: false, error: 'File picker is unavailable.' };
        }
        const picked = await platform.showOpenDialog({
          title: 'Select Gym Receipt Logo',
          properties: ['openFile'],
          filters: [{ name: 'Image Files', extensions: ['png', 'jpg', 'jpeg', 'webp'] }]
        });
        if (!picked || picked.canceled || !Array.isArray(picked.filePaths) || picked.filePaths.length === 0) {
          return { canceled: true, success: false };
        }
        sourcePath = picked.filePaths[0];
      }

      if (!sourcePath || !fsImpl.existsSync(sourcePath)) {
        return { success: false, error: 'Selected logo file does not exist.' };
      }

      const ext = path.extname(sourcePath).toLowerCase();
      if (!ALLOWED_LOGO_EXTS.has(ext)) {
        return { success: false, error: 'Logo must be a PNG, JPG, or WebP image.' };
      }

      const stat = fsImpl.statSync(sourcePath);
      if (stat.size > MAX_LOGO_BYTES) {
        return { success: false, error: 'Logo image must be 2 MB or smaller.' };
      }

      const brandingDir = getBrandingDir();
      if (!fsImpl.existsSync(brandingDir)) {
        fsImpl.mkdirSync(brandingDir, { recursive: true });
      }

      clearBrandingDirFiles();
      const destFilename = `receipt-logo${ext}`;
      const destPath = path.join(brandingDir, destFilename);
      fsImpl.copyFileSync(sourcePath, destPath);

      repos.appSettings.setValue('receipt_logo_filename', destFilename);
      return await getReceiptBranding();
    } catch (err) {
      return { success: false, error: err.message };
    }
  }

  async function removeReceiptLogo() {
    try {
      clearBrandingDirFiles();
      if (repos.appSettings && typeof repos.appSettings.setValue === 'function') {
        repos.appSettings.setValue('receipt_logo_filename', '');
      }
      return await getReceiptBranding();
    } catch (err) {
      return { success: false, error: err.message };
    }
  }

  return {
    getReceiptBranding,
    saveReceiptBranding,
    uploadReceiptLogo,
    removeReceiptLogo,
    getBrandingDir
  };
}

module.exports = {
  createReceiptBrandingService,
  BRANDING_SETTINGS_KEYS,
  MAX_LOGO_BYTES,
  ALLOWED_LOGO_EXTS
};
