'use strict';

const { POWERED_BY_LABEL } = require('./brandingProvider');
const { getReceiptStrings } = require('./receiptStrings');

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildThermalHtml(fields, branding) {
  const { paperSpec, gymName, gymContact, logoDataUri, poweredBy } = branding;
  const s = getReceiptStrings(fields.lang);
  const isAr = s.lang === 'ar';
  const is58 = branding.paperSize === '58mm';
  const baseFont = is58 ? '10px' : '11px';
  const titleFont = is58 ? '14px' : '16px';
  const amountFont = is58 ? '13px' : '15px';
  const logoSize = is58 ? '42px' : '54px';
  const fontStack = isAr
    ? '"IBM Plex Sans Arabic", "Segoe UI", Tahoma, Arial, sans-serif'
    : '"Courier New", Arial, Helvetica, sans-serif';

  return `<!DOCTYPE html>
<html lang="${s.lang}" dir="${s.dir}">
<head>
  <meta charset="UTF-8">
  <title>${escapeHtml(branding.title)}</title>
  <style>
    @page { size: ${paperSpec.cssPageSize}; margin: ${paperSpec.cssMargin}; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: ${paperSpec.containerWidth};
      background: #ffffff;
      color: #000000;
      font-family: ${fontStack};
      font-size: ${baseFont};
      line-height: 1.4;
      letter-spacing: 0;
      font-variant-numeric: tabular-nums;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .ltr { direction: ltr; unicode-bidi: isolate; display: inline-block; }
    .receipt { width: 100%; padding: 2mm 1mm; }
    .header { text-align: center; border-bottom: 1px dashed #000; padding-bottom: 6px; margin-bottom: 6px; }
    .gym-logo {
      max-width: ${logoSize};
      max-height: ${logoSize};
      object-fit: contain;
      margin: 0 auto 4px auto;
      display: block;
      filter: grayscale(100%) contrast(160%);
    }
    .gym-name { font-size: ${titleFont}; font-weight: 900; ${isAr ? '' : 'text-transform: uppercase; letter-spacing: 0.4px;'} }
    .receipt-kind { font-size: ${baseFont}; font-weight: 700; margin-top: 2px; }
    .gym-contact { font-size: ${baseFont}; margin-top: 2px; font-weight: 600; }
    .meta { margin-top: 4px; font-size: ${baseFont}; }
    .pkg-box { border: 1px solid #000; padding: 5px 6px; margin-bottom: 6px; text-align: center; }
    .pkg-name { font-weight: 800; font-size: ${is58 ? '11px' : '12px'}; }
    .pkg-dates { font-size: ${is58 ? '9px' : '10px'}; margin-top: 2px; }
    .pkg-amount { font-size: ${amountFont}; font-weight: 900; margin-top: 3px; }
    .rows { border-bottom: 1px dashed #000; padding-bottom: 5px; margin-bottom: 5px; }
    .row { display: flex; justify-content: space-between; gap: 6px; padding: 1.5px 0; }
    .row .lbl { font-weight: 700; }
    .row .val { text-align: end; word-break: break-word; }
    .footer { text-align: center; padding-top: 4px; font-size: ${is58 ? '9px' : '10px'}; }
    .powered { margin-top: 4px; font-weight: 700; border-top: 1px dotted #000; padding-top: 4px; direction: ltr; }
  </style>
</head>
<body>
  <div id="printable-receipt" class="receipt" data-paper-size="${escapeHtml(branding.paperSize)}" data-lang="${s.lang}">
    <div class="header">
      ${logoDataUri ? `<img src="${escapeHtml(logoDataUri)}" alt="${escapeHtml(gymName)} Logo" class="gym-logo">` : ''}
      <div class="gym-name">${escapeHtml(gymName)}</div>
      ${isAr ? `<div class="receipt-kind">${escapeHtml(s.receiptHeader)}</div>` : ''}
      ${gymContact ? `<div class="gym-contact"><span class="ltr">${escapeHtml(gymContact)}</span></div>` : ''}
      <div class="meta">${escapeHtml(s.receiptNoLabel)}<span class="ltr">${escapeHtml(fields.paymentId)}</span> | <span class="ltr">${escapeHtml(fields.paymentDate)}</span></div>
    </div>
    <div class="pkg-box">
      <div class="pkg-name">${escapeHtml(fields.packageName)}</div>
      <div class="pkg-dates"><span class="ltr">${escapeHtml(fields.startDate)} -&gt; ${escapeHtml(fields.endDate)}</span></div>
      <div class="pkg-amount">${escapeHtml(fields.amountPaid)} ${escapeHtml(s.currency)}</div>
    </div>
    <div class="rows">
      <div class="row"><span class="lbl">${escapeHtml(s.memberLabel)}:</span><span class="val">${escapeHtml(fields.clientName)}</span></div>
      <div class="row"><span class="lbl">${escapeHtml(s.codeLabel)}:</span><span class="val"><span class="ltr">${escapeHtml(fields.clientCode)}</span></span></div>
      <div class="row"><span class="lbl">${escapeHtml(s.phoneLabel)}:</span><span class="val"><span class="ltr">${escapeHtml(fields.clientPhone)}</span></span></div>
      <div class="row"><span class="lbl">${escapeHtml(s.startDateLabel)}:</span><span class="val"><span class="ltr">${escapeHtml(fields.startDate)}</span></span></div>
      <div class="row"><span class="lbl">${escapeHtml(s.endDateLabel)}:</span><span class="val"><span class="ltr">${escapeHtml(fields.endDate)}</span></span></div>
      <div class="row"><span class="lbl">${escapeHtml(s.planPriceLabel)}:</span><span class="val">${escapeHtml(fields.planPrice)} ${escapeHtml(s.currency)}</span></div>
      <div class="row"><span class="lbl">${escapeHtml(s.paidLabel)}:</span><span class="val">${escapeHtml(fields.amountPaid)} ${escapeHtml(s.currency)}</span></div>
      <div class="row"><span class="lbl">${escapeHtml(fields.residualLabel)}:</span><span class="val">${escapeHtml(fields.amountResidual)}</span></div>
    </div>
    <div class="footer">
      <div>${escapeHtml(s.thankYou)}</div>
      <div class="powered">${escapeHtml(poweredBy || POWERED_BY_LABEL)}</div>
    </div>
  </div>
</body>
</html>`;
}

function buildSheetCopyMarkup(fields, branding, s, copyLabel = '') {
  const { gymName, gymContact, logoDataUri, poweredBy } = branding;
  const isCompact = branding.paperSize === 'A4';
  const sep = s.lang === 'ar' ? ':' : ' /';

  return `
    <div class="sheet-copy${isCompact ? ' compact' : ''}">
      <div class="top-bar"><div class="seg-black"></div><div class="seg-accent"></div></div>
      <div class="sheet-header">
        <div>
          <div class="sheet-title">${escapeHtml(gymName)}</div>
          ${s.lang === 'ar' ? `<div class="sheet-subtitle">${escapeHtml(s.receiptHeader)}</div>` : ''}
          ${gymContact ? `<div class="sheet-contact"><span class="ltr">${escapeHtml(gymContact)}</span></div>` : ''}
          <div class="sheet-meta">${escapeHtml(s.receiptNoLabel)}<span class="ltr">${escapeHtml(fields.paymentId)}</span> | <span class="ltr">${escapeHtml(fields.paymentDate)}</span></div>
        </div>
        <div class="header-right">
          ${copyLabel ? `<span class="copy-badge">${escapeHtml(copyLabel)}</span>` : ''}
          ${logoDataUri ? `<img src="${escapeHtml(logoDataUri)}" alt="${escapeHtml(gymName)} Logo" class="sheet-logo">` : ''}
        </div>
      </div>
      <div class="pkg-banner">
        <div>
          <div class="pkg-name">${escapeHtml(fields.packageName)}</div>
          <div class="pkg-dates"><span class="ltr">${escapeHtml(fields.startDate)} -&gt; ${escapeHtml(fields.endDate)}</span></div>
        </div>
        <div class="pkg-price">${escapeHtml(fields.amountPaid)} ${escapeHtml(s.currency)}</div>
      </div>
      <div class="details-grid">
        <div class="col">
          <div class="f-row"><span class="f-lbl">${escapeHtml(s.nameLabel)}${sep}</span><span class="f-val">${escapeHtml(fields.clientName)}</span></div>
          <div class="f-row"><span class="f-lbl">${escapeHtml(s.codeLabel)}${sep}</span><span class="f-val"><span class="ltr">${escapeHtml(fields.clientCode)}</span></span></div>
          <div class="f-row"><span class="f-lbl">${escapeHtml(s.phoneLabel)}${sep}</span><span class="f-val"><span class="ltr">${escapeHtml(fields.clientPhone)}</span></span></div>
          <div class="f-row"><span class="f-lbl">${escapeHtml(s.ageLabel)}${sep}</span><span class="f-val">${escapeHtml(fields.clientAge)}</span></div>
          <div class="f-row"><span class="f-lbl">${escapeHtml(s.weightLabel)}${sep}</span><span class="f-val">${escapeHtml(fields.clientWeight)}</span></div>
          <div class="f-row"><span class="f-lbl">${escapeHtml(s.areaLabel)}${sep}</span><span class="f-val">${escapeHtml(fields.clientArea)}</span></div>
        </div>
        <div class="col">
          <div class="f-row"><span class="f-lbl">${escapeHtml(s.startDateLabel)}${sep}</span><span class="f-val"><span class="ltr">${escapeHtml(fields.startDate)}</span></span></div>
          <div class="f-row"><span class="f-lbl">${escapeHtml(s.endDateLabel)}${sep}</span><span class="f-val"><span class="ltr">${escapeHtml(fields.endDate)}</span></span></div>
          <div class="f-row"><span class="f-lbl">${escapeHtml(s.planPriceLabel)}${sep}</span><span class="f-val strong">${escapeHtml(fields.planPrice)} ${escapeHtml(s.currency)}</span></div>
          <div class="f-row"><span class="f-lbl">${escapeHtml(s.amountPaidLabel)}${sep}</span><span class="f-val strong">${escapeHtml(fields.amountPaid)} ${escapeHtml(s.currency)}</span></div>
          <div class="f-row"><span class="f-lbl">${escapeHtml(fields.residualLabel)}${sep}</span><span class="f-val strong">${escapeHtml(fields.amountResidual)}</span></div>
          <div class="f-row"><span class="f-lbl">${escapeHtml(s.issueDateLabel)}${sep}</span><span class="f-val"><span class="ltr">${escapeHtml(fields.paymentDate)}</span></span></div>
        </div>
      </div>
      <div class="sheet-footer">
        <span class="powered">${escapeHtml(poweredBy || POWERED_BY_LABEL)}</span>
      </div>
    </div>`;
}

function buildSheetHtml(fields, branding) {
  const { paperSpec } = branding;
  const s = getReceiptStrings(fields.lang);
  const isAr = s.lang === 'ar';
  const isA4 = branding.paperSize === 'A4';
  const fontStack = isAr
    ? '"IBM Plex Sans Arabic", "Segoe UI", Tahoma, Arial, sans-serif'
    : 'Arial, Helvetica, sans-serif';
  const bodyMarkup = isA4
    ? `
      ${buildSheetCopyMarkup(fields, branding, s, s.memberCopy)}
      <div class="cut-line"><span>${escapeHtml(s.cutHere)}</span></div>
      ${buildSheetCopyMarkup(fields, branding, s, s.archiveCopy)}
    `
    : buildSheetCopyMarkup(fields, branding, s, '');

  return `<!DOCTYPE html>
<html lang="${s.lang}" dir="${s.dir}">
<head>
  <meta charset="UTF-8">
  <title>${escapeHtml(branding.title)}</title>
  <style>
    @page { size: ${paperSpec.cssPageSize}; margin: ${paperSpec.cssMargin}; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: ${paperSpec.containerWidth};
      background: #ffffff;
      color: #1a1a1a;
      font-family: ${fontStack};
      letter-spacing: 0;
      font-variant-numeric: tabular-nums;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .ltr { direction: ltr; unicode-bidi: isolate; display: inline-block; }
    .page-wrap { width: 100%; display: flex; flex-direction: column; gap: 10px; }
    .sheet-copy { border: 1px solid #d4d4d8; border-radius: 4px; overflow: hidden; padding-bottom: 8px; page-break-inside: avoid; }
    .top-bar { width: 100%; height: 8px; display: flex; }
    .seg-black { width: 42%; background: #1a1a1a; }
    .seg-accent { flex: 1; background: #c0392b; }
    .sheet-header { display: flex; justify-content: space-between; align-items: flex-start; padding: 10px 16px; }
    .sheet-title { font-size: ${isA4 ? '18px' : '20px'}; font-weight: 800; color: #111827; }
    .sheet-subtitle { font-size: 11px; font-weight: 700; color: #374151; margin-top: 1px; }
    .sheet-contact { font-size: 11px; color: #4b5563; margin-top: 2px; }
    .sheet-meta { font-size: 11px; color: #6b7280; margin-top: 3px; }
    .header-right { display: flex; align-items: center; gap: 8px; }
    .copy-badge {
      font-size: 10px; font-weight: 700; ${isAr ? '' : 'text-transform: uppercase; letter-spacing: 0.6px;'}
      padding: 2px 8px; border: 1px solid #1a1a1a; border-radius: 999px;
    }
    .sheet-logo { width: ${isA4 ? '44px' : '52px'}; height: ${isA4 ? '44px' : '52px'}; object-fit: contain; }
    .pkg-banner {
      margin: 0 16px; background: #f3f4f6; border-inline-start: 4px solid #c0392b;
      padding: 7px 12px; display: flex; justify-content: space-between; align-items: center;
    }
    .pkg-name { font-size: 13px; font-weight: 700; }
    .pkg-dates { font-size: 11px; color: #4b5563; margin-top: 1px; }
    .pkg-price { font-size: 15px; font-weight: 900; color: #c0392b; }
    .details-grid {
      display: grid; grid-template-columns: 1fr 1fr; gap: 14px;
      padding: 10px 16px 6px 16px; font-size: ${isA4 ? '11px' : '12px'};
    }
    .col { display: flex; flex-direction: column; gap: 5px; }
    .f-row { display: flex; align-items: baseline; gap: 6px; }
    .f-lbl { font-weight: 700; white-space: nowrap; }
    .f-val { flex: 1; border-bottom: 1px solid #e5e7eb; padding-bottom: 1px; color: #374151; }
    .f-val.strong { color: #c0392b; font-weight: 700; }
    .sheet-footer {
      margin: 8px 16px 0 16px; padding-top: 6px; border-top: 1px solid #e5e7eb;
      display: flex; justify-content: flex-end; font-size: 10px; color: #6b7280;
    }
    .powered { font-weight: 700; color: #374151; direction: ltr; }
    .cut-line {
      position: relative; border-top: 2px dashed #9ca3af; margin: 6px 0; text-align: center; height: 10px;
    }
    .cut-line span {
      position: relative; top: -9px; background: #fff; padding: 0 8px;
      font-size: 10px; color: #6b7280; ${isAr ? '' : 'text-transform: uppercase; letter-spacing: 1px;'}
    }
  </style>
</head>
<body>
  <div id="printable-receipt" class="page-wrap" data-paper-size="${escapeHtml(branding.paperSize)}" data-lang="${s.lang}">
    ${bodyMarkup}
  </div>
</body>
</html>`;
}

module.exports = { escapeHtml, buildThermalHtml, buildSheetHtml };
