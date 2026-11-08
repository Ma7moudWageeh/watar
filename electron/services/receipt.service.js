'use strict';

const fs = require('fs');
const { getBillAssetPath } = require('../core/resourcePaths');
const { buildReceiptHtml, calcAge } = require('../printing/receiptTemplate');
const { printHtml } = require('../printing/printWindow');

function createReceiptService(deps = {}) {
  const { repos, fsAdapter, printWindowAdapter } = deps;
  const fsImpl = fsAdapter || fs;
  const printFn = (printWindowAdapter && printWindowAdapter.printHtml) || printHtml;

  async function printReceipt(data = {}) {
    try {
      let {
        payment_id = 'N/A',
        client_id,
        client_name,
        client_phone,
        client_age,
        client_weight,
        client_area,
        client_code,
        package_name,
        amount,
        paid_amount,
        start_date,
        end_date,
        payment_date
      } = data || {};

      // Enrich from DB if payment_id is provided
      if (payment_id && payment_id !== 'N/A' && payment_id !== 'RENEWAL') {
        try {
          const payRow = repos?.receipt?.getPaymentDetailsForReceipt
            ? repos.receipt.getPaymentDetailsForReceipt(payment_id)
            : null;

          if (payRow) {
            if (!client_name && payRow.c_name) client_name = payRow.c_name;
            if (!client_phone && payRow.c_phone) client_phone = payRow.c_phone;
            if (!client_age && payRow.c_dob) client_age = calcAge(payRow.c_dob);
            if (!client_weight && payRow.c_weight) client_weight = payRow.c_weight;
            if (!client_area && payRow.c_area) client_area = payRow.c_area;
            if (!client_code && payRow.c_code) client_code = payRow.c_code;
            if (!package_name && payRow.pkg_title) package_name = payRow.pkg_title;
            if (!amount) amount = payRow.amount;
            if (!paid_amount) paid_amount = payRow.amount;
            if (!start_date && payRow.sub_start) start_date = payRow.sub_start;
            if (!end_date && payRow.sub_end) end_date = payRow.sub_end;
            if (!payment_date && payRow.paid_at) payment_date = payRow.paid_at.split(' ')[0];
          }
        } catch (e) {
          // Fallback to provided data
        }
      }

      if ((!client_phone || !client_age || !client_weight || !client_area) && (client_id || client_code)) {
        try {
          const clientRow = repos?.receipt?.getClientForReceipt
            ? repos.receipt.getClientForReceipt(client_id, client_code)
            : null;
          if (clientRow) {
            if (!client_name) client_name = clientRow.name;
            if (!client_phone) client_phone = clientRow.phone;
            if (!client_age && clientRow.date_of_birth) client_age = calcAge(clientRow.date_of_birth);
            if (!client_weight && clientRow.weight_kg) client_weight = clientRow.weight_kg;
            if (!client_area && clientRow.area) client_area = clientRow.area;
            if (!client_code && clientRow.client_code) client_code = clientRow.client_code;
          }
        } catch (e) {
          // Fallback
        }
      }

      // Read logo image and convert to Base64 data URI
      const logoPath = getBillAssetPath('logo.png');
      let logoDataUri = '';
      if (fsImpl.existsSync(logoPath)) {
        const logoBase64 = fsImpl.readFileSync(logoPath).toString('base64');
        logoDataUri = `data:image/png;base64,${logoBase64}`;
      }

      // Read exact master bill.html file from disk
      const templatePath = getBillAssetPath('bill.html');
      const templateHtml = fsImpl.readFileSync(templatePath, 'utf-8');

      const receiptPayload = {
        ...data,
        payment_id,
        client_name,
        client_phone,
        client_age,
        client_weight,
        client_area,
        client_code,
        package_name,
        amount,
        paid_amount,
        start_date,
        end_date,
        payment_date
      };

      const htmlContent = buildReceiptHtml(templateHtml, receiptPayload, logoDataUri);

      return await printFn(htmlContent);
    } catch (err) {
      return { error: err.message };
    }
  }

  return {
    printReceipt
  };
}

module.exports = { createReceiptService };
