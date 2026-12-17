'use strict';
const path = require('path');
const fs = require('fs');
const { app, BrowserWindow } = require('electron');
const { getPaperSpec } = require('./brandingProvider');

function buildPrintJobOptions(options = {}) {
  const {
    silent = false,
    printBackground = true,
    paperSize = '80mm'
  } = options || {};
  const spec = getPaperSpec(paperSize);

  return {
    silent,
    printBackground,
    margins: { marginType: 'none' },
    pageSize: spec.electronPageSize
  };
}

async function printHtml(htmlContent, options = {}) {
  const {
    delayMs = 600
  } = options || {};

  const tmpFileName = `watar-receipt-${Date.now()}.html`;
  const tmpPath = path.join(app.getPath('temp'), tmpFileName);
  fs.writeFileSync(tmpPath, htmlContent, 'utf-8');

  let printWin = new BrowserWindow({
    show: false,
    title: 'WATAR Receipt',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  await printWin.loadURL(`file://${tmpPath}`);

  // Wait for assets to render cleanly before printing
  await new Promise((resolve) => setTimeout(resolve, delayMs));

  const printOpts = buildPrintJobOptions(options);
  printWin.webContents.print(printOpts, () => {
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

module.exports = { printHtml, buildPrintJobOptions };
