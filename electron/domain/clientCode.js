'use strict';

function formatClientCode(number) {
  return `AG-${String(number).padStart(4, '0')}`;
}

function extractMaxCodeNumber(rows) {
  let maxNumber = 0;
  if (!Array.isArray(rows)) return maxNumber;
  for (const row of rows) {
    const code = (typeof row === 'object' && row !== null) ? row.client_code : row;
    if (!code) continue;
    const numbers = String(code).match(/\d+/g);
    if (numbers) {
      const parsed = parseInt(numbers[numbers.length - 1], 10);
      if (!isNaN(parsed) && parsed > maxNumber) {
        maxNumber = parsed;
      }
    }
  }
  return maxNumber;
}

function generateSequentialCode(existingRows, isCollisionFn) {
  const maxNumber = extractMaxCodeNumber(existingRows);
  let nextNum = maxNumber + 1;
  let nextCode = formatClientCode(nextNum);
  if (typeof isCollisionFn === 'function') {
    while (isCollisionFn(nextCode)) {
      nextNum++;
      nextCode = formatClientCode(nextNum);
    }
  }
  return nextCode;
}

module.exports = {
  formatClientCode,
  extractMaxCodeNumber,
  generateSequentialCode
};
