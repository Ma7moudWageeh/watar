'use strict';

const path = require('path');
const fs = require('fs');

function mimeFromExt(ext) {
  const e = (ext || '').toLowerCase().replace('.', '');
  if (e === 'jpg' || e === 'jpeg') return 'image/jpeg';
  if (e === 'png') return 'image/png';
  if (e === 'webp') return 'image/webp';
  if (e === 'gif') return 'image/gif';
  return 'image/jpeg';
}

function createPhotoStorage({ userDataDir } = {}) {
  const baseDir = userDataDir || (require('../../core/paths').getUserDataDir());

  function resolvePhotoPath(stored) {
    if (!stored) return null;
    try {
      if (fs.existsSync(stored)) return stored;
      const asAbsolute = path.isAbsolute(stored)
        ? stored
        : path.join(baseDir, stored);
      if (fs.existsSync(asAbsolute)) return asAbsolute;
      const byBasename = path.join(baseDir, 'client-photos', path.basename(stored));
      if (fs.existsSync(byBasename)) return byBasename;
    } catch (e) {
      return null;
    }
    return null;
  }

  function photoToDataUrl(storedPath) {
    const filePath = resolvePhotoPath(storedPath);
    if (!filePath) return null;
    try {
      const ext = path.extname(filePath);
      const base64 = fs.readFileSync(filePath).toString('base64');
      return `data:${mimeFromExt(ext)};base64,${base64}`;
    } catch (e) {
      return null;
    }
  }

  function savePhoto(clientId, sourcePath) {
    const photosDir = path.join(baseDir, 'client-photos');
    if (!fs.existsSync(photosDir)) fs.mkdirSync(photosDir, { recursive: true });
    const ext = path.extname(sourcePath) || '.jpg';
    const destFilename = `client_${clientId}_${Date.now()}${ext}`;
    const destPath = path.join(photosDir, destFilename);
    fs.copyFileSync(sourcePath, destPath);
    return destPath;
  }

  function deletePhotoFile(storedPath) {
    const resolved = resolvePhotoPath(storedPath);
    if (resolved && fs.existsSync(resolved)) {
      try {
        fs.unlinkSync(resolved);
        return true;
      } catch (e) {
        return false;
      }
    }
    return false;
  }

  return {
    mimeFromExt,
    resolvePhotoPath,
    photoToDataUrl,
    savePhoto,
    deletePhotoFile
  };
}

module.exports = { createPhotoStorage, mimeFromExt };
