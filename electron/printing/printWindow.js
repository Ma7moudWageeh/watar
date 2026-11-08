'use strict';
const path = require('path');
const fs = require('fs');
const { app, BrowserWindow } = require('electron');

async function printHtml(htmlContent, options = {}) {
  const {
    silent = false,
    printBackground = true,
    delayMs = 600
  } = options;

  const tmpFileName = `gym-pro-receipt-${Date.now()}.html`;
  const tmpPath = path.join(app.getPath('temp'), tmpFileName);
  fs.writeFileSync(tmpPath, htmlContent, 'utf-8');

  let printWin = new BrowserWindow({
    show: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  await printWin.loadURL(`file://${tmpPath}`);

  // Wait for assets to render cleanly before printing
  await new Promise((resolve) => setTimeout(resolve, delayMs));

  printWin.webContents.print({ silent, printBackground }, (success, errorType) => {
    if (printWin) {
      printWin.close();
      printWin = null;
    }
    try {
      if (fs.existsSync(tmpPath)) {
        fs.unlinkSync(tmpPath);
      }
    } catch (err) {
      console.error('Failed to delete temp receipt:', err);
    }
  });

  return { success: true };
}

module.exports = { printHtml };
