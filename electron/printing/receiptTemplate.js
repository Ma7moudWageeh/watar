'use strict';
const { formatDateDDMMYYYY } = require('../utils/dateFormat');

const DASH = '\u2014';

function calcAge(birthDate) {
  if (!birthDate) return '';
  const today = new Date();
  const dob = new Date(birthDate);
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age--;
  return age > 0 ? String(age) : '';
}

function buildReceiptHtml(templateHtml, receiptData = {}, logoDataUri = '') {
  let {
    payment_id = 'N/A',
    client_name = 'Member',
    client_phone = DASH,
    client_age = DASH,
    client_weight = DASH,
    client_area = DASH,
    client_code = 'AG-0000',
    package_name = 'Membership Subscription',
    amount,
    paid_amount,
    start_date,
    end_date,
    payment_date,
    planPrice,
    paidAmount,
    price,
    remainingAmount,
    remaining_amount
  } = receiptData || {};

  client_name = client_name || 'Member';
  client_phone = client_phone || DASH;
  client_age = client_age !== undefined && client_age !== null && client_age !== '' ? String(client_age) : DASH;
  client_weight = client_weight ? (String(client_weight).includes('kg') ? client_weight : `${client_weight} kg`) : DASH;
  client_area = client_area || DASH;
  client_code = client_code || 'AG-0000';
  package_name = package_name || 'Membership Subscription';
  payment_date = payment_date || new Date().toISOString().split('T')[0];

  start_date = start_date || payment_date;
  end_date = end_date || DASH;

  const safePrice = Number(parseFloat(planPrice ?? price ?? amount ?? paid_amount ?? 0).toFixed(2));
  const safePaid = Number(parseFloat(paidAmount ?? paid_amount ?? paid_amount ?? safePrice).toFixed(2));
  const safeRemaining = (remainingAmount !== undefined && remainingAmount !== null && remainingAmount !== '')
    ? Number(parseFloat(remainingAmount).toFixed(2))
    : (remaining_amount !== undefined && remaining_amount !== null && remaining_amount !== '')
      ? Number(parseFloat(remaining_amount).toFixed(2))
      : Math.max(0, Number((safePrice - safePaid).toFixed(2)));

  const isFullyPaid = safeRemaining <= 0;

  const replacements = {
    '{{LOGO_BASE64}}':    logoDataUri || '',
    '{{CLIENT_NAME}}':    client_name,
    '{{CLIENT_PHONE}}':   client_phone,
    '{{CLIENT_AGE}}':     client_age,
    '{{CLIENT_WEIGHT}}':  client_weight,
    '{{CLIENT_AREA}}':    client_area,
    '{{CLIENT_CODE}}':    client_code,
    '{{PACKAGE_NAME}}':   package_name,
    '{{PLAN_PRICE}}':     `${safePrice.toFixed(2)}`,
    '{{PACKAGE_PRICE}}':  `${safePrice.toFixed(2)}`,
    '{{START_DATE}}':     formatDateDDMMYYYY(start_date) || start_date,
    '{{END_DATE}}':       end_date === DASH ? DASH : (formatDateDDMMYYYY(end_date) || end_date),
    '{{AMOUNT_PAID}}':    `${safePaid.toFixed(2)}`,
    '{{RESIDUAL_LABEL}}': isFullyPaid ? 'Status' : 'Amount residual',
    '{{AMOUNT_RESIDUAL}}': isFullyPaid ? 'Fully Paid' : `${safeRemaining.toFixed(2)} EGP`,
    '{{PAYMENT_DATE}}':   formatDateDDMMYYYY(payment_date) || payment_date,
    '{{TRANSACTION_ID}}': String(payment_id),
  };

  let html = templateHtml;
  for (const [token, value] of Object.entries(replacements)) {
    const safeVal = value !== undefined && value !== null ? String(value) : '';
    html = html.split(token).join(safeVal);
  }

  if (logoDataUri && html.includes('src="logo.png"')) {
    html = html.replace('src="logo.png"', `src="${logoDataUri}"`);
  }

  return html;
}

module.exports = { buildReceiptHtml, calcAge };
