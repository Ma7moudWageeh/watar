'use strict';

const { formatDateDDMMYYYY } = require('../utils/dateFormat');
const { getBranding } = require('./brandingProvider');
const { buildThermalHtml, buildSheetHtml } = require('./receiptLayouts');

const DASH = '-';

function calcAge(birthDate) {
  if (!birthDate) return '';
  const today = new Date();
  const dob = new Date(birthDate);
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age--;
  return age > 0 ? String(age) : '';
}

function normalizeReceiptFields(receiptData = {}) {
  const data = receiptData && typeof receiptData === 'object' ? receiptData : {};
  const paymentId = data.payment_id || 'N/A';
  const clientName = data.client_name || 'Member';
  const clientPhone = data.client_phone || DASH;
  const clientAge = data.client_age !== undefined && data.client_age !== null && data.client_age !== ''
    ? String(data.client_age)
    : DASH;
  const clientWeight = data.client_weight
    ? (String(data.client_weight).includes('kg') ? String(data.client_weight) : `${data.client_weight} kg`)
    : DASH;
  const clientArea = data.client_area || DASH;
  const clientCode = data.client_code || 'AG-0000';
  const packageName = data.package_name || 'Membership Subscription';
  const paymentDateRaw = data.payment_date || new Date().toISOString().split('T')[0];
  const startDateRaw = data.start_date || paymentDateRaw;
  const endDateRaw = data.end_date || DASH;

  const safePrice = Number(parseFloat(data.planPrice ?? data.price ?? data.amount ?? data.paid_amount ?? 0).toFixed(2));
  const safePaid = Number(parseFloat(data.paidAmount ?? data.paid_amount ?? safePrice).toFixed(2));
  const hasExplicitRemaining = data.remainingAmount !== undefined && data.remainingAmount !== null && data.remainingAmount !== '';
  const hasExplicitSnakeRemaining = data.remaining_amount !== undefined && data.remaining_amount !== null && data.remaining_amount !== '';
  const safeRemaining = hasExplicitRemaining
    ? Number(parseFloat(data.remainingAmount).toFixed(2))
    : hasExplicitSnakeRemaining
      ? Number(parseFloat(data.remaining_amount).toFixed(2))
      : Math.max(0, Number((safePrice - safePaid).toFixed(2)));

  const isFullyPaid = safeRemaining <= 0;

  return {
    paymentId: String(paymentId),
    clientName: String(clientName),
    clientPhone: String(clientPhone),
    clientAge: String(clientAge),
    clientWeight: String(clientWeight),
    clientArea: String(clientArea),
    clientCode: String(clientCode),
    packageName: String(packageName),
    paymentDate: formatDateDDMMYYYY(paymentDateRaw) || paymentDateRaw,
    startDate: formatDateDDMMYYYY(startDateRaw) || startDateRaw,
    endDate: endDateRaw === DASH ? DASH : (formatDateDDMMYYYY(endDateRaw) || endDateRaw),
    planPrice: safePrice.toFixed(2),
    amountPaid: safePaid.toFixed(2),
    residualLabel: isFullyPaid ? 'Status' : 'Amount residual',
    amountResidual: isFullyPaid ? 'Fully Paid' : `${safeRemaining.toFixed(2)} EGP`
  };
}

function buildReceiptHtml(_templateHtml, receiptData = {}, logoDataUri = '', brandingOptions = {}) {
  const fields = normalizeReceiptFields(receiptData);
  const branding = getBranding(brandingOptions, {
    logoDataUri: logoDataUri || (brandingOptions && brandingOptions.logoDataUri) || ''
  });

  if (branding.isThermal) {
    return buildThermalHtml(fields, branding);
  }
  return buildSheetHtml(fields, branding);
}

module.exports = { buildReceiptHtml, calcAge, normalizeReceiptFields };
