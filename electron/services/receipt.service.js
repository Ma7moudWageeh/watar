'use strict';

const fs = require('fs');
const { getBillAssetPath, getPrintingAssetPath } = require('../core/resourcePaths');
const { buildReceiptHtml, calcAge } = require('../printing/receiptTemplate');
const { printHtml } = require('../printing/printWindow');

function createReceiptService(deps = {}) {
  const { repos, fsAdapter, printWindowAdapter, receiptBrandingService } = deps;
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

      let branding = { paperSize: '80mm' };
      let customLogoUri = '';
      if (receiptBrandingService && typeof receiptBrandingService.getReceiptBranding === 'function') {
        try {
          const brandingRes = await receiptBrandingService.getReceiptBranding();
          if (brandingRes && brandingRes.success) {
            branding = {
              gymName: brandingRes.gymName,
              gymContact: brandingRes.gymContact,
              paperSize: brandingRes.paperSize,
              logoFilename: brandingRes.logoFilename
            };
            customLogoUri = brandingRes.logoDataUri || '';
          }
        } catch {
          // Fallback cleanly to default branding
        }
      }

      // Resolve custom logo first, falling back to 1-bit WATAR monochrome logo, then legacy bill logo
      let logoDataUri = customLogoUri;
      if (!logoDataUri) {
        const watarLogoPath = getPrintingAssetPath('watar-receipt-1bit.png');
        const fallbackLogoPath = fsImpl.existsSync(watarLogoPath) ? watarLogoPath : getBillAssetPath('logo.png');
        if (fsImpl.existsSync(fallbackLogoPath)) {
          const logoBase64 = fsImpl.readFileSync(fallbackLogoPath).toString('base64');
          logoDataUri = `data:image/png;base64,${logoBase64}`;
        }
      }

      // Read exact master bill.html file from disk
      const templatePath = getBillAssetPath('bill.html');
      const templateHtml = fsImpl.existsSync(templatePath) ? fsImpl.readFileSync(templatePath, 'utf-8') : '';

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

      const htmlContent = buildReceiptHtml(templateHtml, receiptPayload, logoDataUri, branding);

      return await printFn(htmlContent, { paperSize: branding.paperSize });
    } catch (err) {
      return { error: err.message };
    }
  }

  return {
    printReceipt
  };
}

module.exports = { createReceiptService };
