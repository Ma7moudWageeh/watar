'use strict';

const { ipcMain } = require('electron');
const { getContainer } = require('../bootstrap/container');

ipcMain.handle('print:receipt', async (event, data) => {
  return getContainer().services.receipt.printReceipt(data);
});
