'use strict';

const { POWERED_BY_LABEL } = require('./brandingProvider');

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
  const is58 = branding.paperSize === '58mm';
  const baseFont = is58 ? '10px' : '11px';
  const titleFont = is58 ? '14px' : '16px';
  const amountFont = is58 ? '13px' : '15px';
  const logoSize = is58 ? '42px' : '54px';

  return `<!DOCTYPE html>
<html lang="en">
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
      font-family: "Courier New", Arial, Helvetica, sans-serif;
      font-size: ${baseFont};
      line-height: 1.35;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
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
    .gym-name { font-size: ${titleFont}; font-weight: 900; text-transform: uppercase; letter-spacing: 0.4px; }
    .gym-contact { font-size: ${baseFont}; margin-top: 2px; font-weight: 600; }
    .meta { margin-top: 4px; font-size: ${baseFont}; }
    .pkg-box { border: 1px solid #000; padding: 5px 6px; margin-bottom: 6px; text-align: center; }
    .pkg-name { font-weight: 800; font-size: ${is58 ? '11px' : '12px'}; }
    .pkg-dates { font-size: ${is58 ? '9px' : '10px'}; margin-top: 2px; }
    .pkg-amount { font-size: ${amountFont}; font-weight: 900; margin-top: 3px; }
    .rows { border-bottom: 1px dashed #000; padding-bottom: 5px; margin-bottom: 5px; }
    .row { display: flex; justify-content: space-between; gap: 6px; padding: 1.5px 0; }
    .row .lbl { font-weight: 700; }
    .row .val { text-align: right; word-break: break-word; }
    .footer { text-align: center; padding-top: 4px; font-size: ${is58 ? '9px' : '10px'}; }
    .powered { margin-top: 4px; font-weight: 700; letter-spacing: 0.2px; border-top: 1px dotted #444; padding-top: 4px; }
  </style>
</head>
<body>
  <div id="printable-receipt" class="receipt" data-paper-size="${escapeHtml(branding.paperSize)}">
    <div class="header">
      ${logoDataUri ? `<img src="${escapeHtml(logoDataUri)}" alt="${escapeHtml(gymName)} Logo" class="gym-logo">` : ''}
      <div class="gym-name">${escapeHtml(gymName)}</div>
      ${gymContact ? `<div class="gym-contact">${escapeHtml(gymContact)}</div>` : ''}
      <div class="meta">Receipt #${escapeHtml(fields.paymentId)} | ${escapeHtml(fields.paymentDate)}</div>
    </div>
    <div class="pkg-box">
      <div class="pkg-name">${escapeHtml(fields.packageName)}</div>
      <div class="pkg-dates">${escapeHtml(fields.startDate)} -&gt; ${escapeHtml(fields.endDate)}</div>
      <div class="pkg-amount">${escapeHtml(fields.amountPaid)} EGP</div>
    </div>
    <div class="rows">
      <div class="row"><span class="lbl">Member:</span><span class="val">${escapeHtml(fields.clientName)}</span></div>
      <div class="row"><span class="lbl">Code:</span><span class="val">${escapeHtml(fields.clientCode)}</span></div>
      <div class="row"><span class="lbl">Phone:</span><span class="val">${escapeHtml(fields.clientPhone)}</span></div>
      <div class="row"><span class="lbl">Plan Price:</span><span class="val">${escapeHtml(fields.planPrice)} EGP</span></div>
      <div class="row"><span class="lbl">Paid:</span><span class="val">${escapeHtml(fields.amountPaid)} EGP</span></div>
      <div class="row"><span class="lbl">${escapeHtml(fields.residualLabel)}:</span><span class="val">${escapeHtml(fields.amountResidual)}</span></div>
    </div>
    <div class="footer">
      <div>Thank you for training with us</div>
      <div class="powered">${escapeHtml(poweredBy || POWERED_BY_LABEL)}</div>
    </div>
  </div>
</body>
</html>`;
}

function buildSheetCopyMarkup(fields, branding, copyLabel = '') {
  const { gymName, gymContact, logoDataUri, poweredBy } = branding;
  const isCompact = branding.paperSize === 'A4';

  return `
    <div class="sheet-copy${isCompact ? ' compact' : ''}">
      <div class="top-bar"><div class="seg-black"></div><div class="seg-accent"></div></div>
      <div class="sheet-header">
        <div>
          <div class="sheet-title">${escapeHtml(gymName)}</div>
          ${gymContact ? `<div class="sheet-contact">${escapeHtml(gymContact)}</div>` : ''}
          <div class="sheet-meta">Receipt #${escapeHtml(fields.paymentId)} | ${escapeHtml(fields.paymentDate)}</div>
        </div>
        <div class="header-right">
          ${copyLabel ? `<span class="copy-badge">${escapeHtml(copyLabel)}</span>` : ''}
          ${logoDataUri ? `<img src="${escapeHtml(logoDataUri)}" alt="${escapeHtml(gymName)} Logo" class="sheet-logo">` : ''}
        </div>
      </div>
      <div class="pkg-banner">
        <div>
          <div class="pkg-name">${escapeHtml(fields.packageName)}</div>
          <div class="pkg-dates">${escapeHtml(fields.startDate)} -&gt; ${escapeHtml(fields.endDate)}</div>
        </div>
        <div class="pkg-price">${escapeHtml(fields.amountPaid)} EGP</div>
      </div>
      <div class="details-grid">
        <div class="col">
          <div class="f-row"><span class="f-lbl">Name /</span><span class="f-val">${escapeHtml(fields.clientName)}</span></div>
          <div class="f-row"><span class="f-lbl">Code /</span><span class="f-val">${escapeHtml(fields.clientCode)}</span></div>
          <div class="f-row"><span class="f-lbl">Phone /</span><span class="f-val">${escapeHtml(fields.clientPhone)}</span></div>
          <div class="f-row"><span class="f-lbl">Age /</span><span class="f-val">${escapeHtml(fields.clientAge)}</span></div>
          <div class="f-row"><span class="f-lbl">Weight /</span><span class="f-val">${escapeHtml(fields.clientWeight)}</span></div>
          <div class="f-row"><span class="f-lbl">Village /</span><span class="f-val">${escapeHtml(fields.clientArea)}</span></div>
        </div>
        <div class="col">
          <div class="f-row"><span class="f-lbl">Plan price /</span><span class="f-val strong">${escapeHtml(fields.planPrice)} EGP</span></div>
          <div class="f-row"><span class="f-lbl">Amount paid /</span><span class="f-val strong">${escapeHtml(fields.amountPaid)} EGP</span></div>
          <div class="f-row"><span class="f-lbl">${escapeHtml(fields.residualLabel)} /</span><span class="f-val strong">${escapeHtml(fields.amountResidual)}</span></div>
          <div class="f-row"><span class="f-lbl">Payment Date /</span><span class="f-val">${escapeHtml(fields.paymentDate)}</span></div>
        </div>
      </div>
      <div class="sheet-footer">
        <span class="powered">${escapeHtml(poweredBy || POWERED_BY_LABEL)}</span>
      </div>
    </div>`;
}

function buildSheetHtml(fields, branding) {
  const { paperSpec } = branding;
  const isA4 = branding.paperSize === 'A4';
  const bodyMarkup = isA4
    ? `
      ${buildSheetCopyMarkup(fields, branding, 'Member Copy')}
      <div class="cut-line"><span>Cut Here</span></div>
      ${buildSheetCopyMarkup(fields, branding, 'Gym Archive Copy')}
    `
    : buildSheetCopyMarkup(fields, branding, '');

  return `<!DOCTYPE html>
<html lang="en">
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
      font-family: Arial, Helvetica, sans-serif;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .page-wrap { width: 100%; display: flex; flex-direction: column; gap: 10px; }
    .sheet-copy { border: 1px solid #d4d4d8; border-radius: 4px; overflow: hidden; padding-bottom: 8px; }
    .top-bar { width: 100%; height: 8px; display: flex; }
    .seg-black { width: 42%; background: #1a1a1a; }
    .seg-accent { flex: 1; background: #c0392b; }
    .sheet-header { display: flex; justify-content: space-between; align-items: flex-start; padding: 10px 16px; }
    .sheet-title { font-size: ${isA4 ? '18px' : '20px'}; font-weight: 800; color: #111827; }
    .sheet-contact { font-size: 11px; color: #4b5563; margin-top: 2px; }
    .sheet-meta { font-size: 11px; color: #6b7280; margin-top: 3px; }
    .header-right { display: flex; align-items: center; gap: 8px; }
    .copy-badge {
      font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.6px;
      padding: 2px 8px; border: 1px solid #1a1a1a; border-radius: 999px;
    }
    .sheet-logo { width: ${isA4 ? '44px' : '52px'}; height: ${isA4 ? '44px' : '52px'}; object-fit: contain; }
    .pkg-banner {
      margin: 0 16px; background: #f3f4f6; border-left: 4px solid #c0392b;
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
    .powered { font-weight: 700; color: #374151; }
    .cut-line {
      position: relative; border-top: 2px dashed #9ca3af; margin: 6px 0; text-align: center; height: 10px;
    }
    .cut-line span {
      position: relative; top: -9px; background: #fff; padding: 0 8px;
      font-size: 10px; color: #6b7280; text-transform: uppercase; letter-spacing: 1px;
    }
  </style>
</head>
<body>
  <div id="printable-receipt" class="page-wrap" data-paper-size="${escapeHtml(branding.paperSize)}">
    ${bodyMarkup}
  </div>
</body>
</html>`;
}

module.exports = { escapeHtml, buildThermalHtml, buildSheetHtml };
