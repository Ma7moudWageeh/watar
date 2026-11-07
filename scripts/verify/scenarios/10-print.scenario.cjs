// Scenario 10-print: covers receipt template substitution, DB enrichment, Arabic text, debt indicators, and BrowserWindow print lifecycle.
'use strict';

module.exports = async function run(h) {
  // 1. Seed a client and subscription with payment for enrichment checks
  const clientRes = await h.call('create client for print', 'clients:create', {
    name: 'أحمد محمود العوضي',
    phone: '01012345678',
    date_of_birth: '1995-05-15',
    weight_kg: 82,
    area: 'المعادي',
    client_code: 'C-7001'
  });
  const clientId = (clientRes && clientRes.value && clientRes.value.id) ? clientRes.value.id : 1;

  const subRes = await h.call('create sub for print', 'subscriptions:create', {
    client_id: clientId,
    package_id: 1,
    start_date: h.day(0),
    paid_amount: 200
  });

  await h.dump('seeded-client-for-print');

  // 2. Print receipts matrix
  // 2a. Fully paid receipt with Arabic name
  await h.call('print:receipt fully paid arabic', 'print:receipt', {
    payment_id: 1,
    client_id: clientId,
    client_name: 'أحمد محمود العوضي',
    client_phone: '01012345678',
    client_age: '31',
    client_weight: 82,
    client_area: 'المعادي',
    client_code: 'C-7001',
    package_name: '1 Month Standard',
    price: 200,
    paid_amount: 200,
    remaining_amount: 0,
    start_date: h.day(0),
    end_date: h.day(29),
    payment_date: h.day(0)
  });

  // 2b. Receipt with remaining debt
  await h.call('print:receipt with remaining debt', 'print:receipt', {
    payment_id: 2,
    client_name: 'Tariq Al-Masry',
    client_phone: '01122334455',
    client_age: '28',
    client_weight: '75 kg',
    client_area: 'Nasr City',
    client_code: 'C-7002',
    package_name: '3 Months Intensive',
    price: 500,
    planPrice: 500,
    paid_amount: 200,
    paidAmount: 200,
    remaining_amount: 300,
    remainingAmount: 300,
    start_date: h.day(0),
    end_date: h.day(89),
    payment_date: h.day(0)
  });

  // 2c. Long name and long package title
  await h.call('print:receipt long strings', 'print:receipt', {
    payment_id: 3,
    client_name: 'عبد الرحمن بن محمد بن إبراهيم السعدني الشناوي الكبير',
    client_phone: '+20 100 123 4567',
    client_age: '45',
    client_weight: 95,
    client_area: 'New Cairo Fifth Settlement',
    client_code: 'C-7003',
    package_name: 'VIP Annual All-Inclusive Platinum Membership Package',
    price: 2500,
    paid_amount: 2500,
    remaining_amount: 0,
    start_date: h.day(0),
    end_date: h.day(365),
    payment_date: h.day(0)
  });

  // 2d. Missing optional fields (tests DB enrichment via payment_id = 1)
  await h.call('print:receipt db enrichment', 'print:receipt', {
    payment_id: 1
  });

  // 2e. Empty object (tests fallback defaults)
  await h.call('print:receipt empty defaults', 'print:receipt', {});

  // 2f. Zero amount receipt
  await h.call('print:receipt zero amount', 'print:receipt', {
    payment_id: 'N/A',
    client_name: 'Free Trial Member',
    package_name: 'Trial Pass',
    price: 0,
    paid_amount: 0,
    remaining_amount: 0,
    start_date: h.day(0),
    end_date: h.day(1),
    payment_date: h.day(0)
  });

  await h.dump('final-print-state');
};
