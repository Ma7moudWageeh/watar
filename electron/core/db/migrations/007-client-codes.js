'use strict';

function generateNextClientCode(dbInstance) {
  const rows = dbInstance.prepare(`
    SELECT client_code 
    FROM clients 
    WHERE client_code IS NOT NULL AND client_code != ''
  `).all();

  let maxNumber = 0;
  for (const row of rows) {
    const numbers = String(row.client_code).match(/\d+/g);
    if (numbers) {
      const parsed = parseInt(numbers[numbers.length - 1], 10);
      if (!isNaN(parsed) && parsed > maxNumber) {
        maxNumber = parsed;
      }
    }
  }

  let nextNum = maxNumber + 1;
  let nextCode = `AG-${String(nextNum).padStart(4, '0')}`;

  while (dbInstance.prepare('SELECT 1 FROM clients WHERE client_code = ?').get(nextCode)) {
    nextNum++;
    nextCode = `AG-${String(nextNum).padStart(4, '0')}`;
  }

  return nextCode;
}

function sanitizeClientCodes(dbInstance) {
  try {
    const emptyCodeRows = dbInstance.prepare("SELECT id FROM clients WHERE client_code = '' OR client_code IS NULL").all();
    for (const row of emptyCodeRows) {
      const freshCode = generateNextClientCode(dbInstance);
      dbInstance.prepare('UPDATE clients SET client_code = ? WHERE id = ?').run(freshCode, row.id);
    }
  } catch (e) {
    console.error('Error sanitizing client codes:', e);
  }
}

function up(db) {
  sanitizeClientCodes(db);
}

module.exports = {
  id: '007-client-codes',
  up,
  generateNextClientCode,
  sanitizeClientCodes
};
