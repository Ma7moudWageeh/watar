// Scenario 04-clients: covers clients CRUD, search/filter, stats, birthdays, photo helpers, debt settlement, and deletion.
'use strict';

module.exports = async function run(h) {
  const todayStr = h.day(0);
  const parts = todayStr.split('-');
  const todayBday = '1995-' + parts[1] + '-' + parts[2];
  const otherBday = '1990-01-01';

  // 1. Initial empty checks
  await h.call('getAll initial', 'clients:getAll', {});
  await h.call('getStats initial', 'clients:getStats');
  await h.call('getTodayBirthdays initial', 'clients:getTodayBirthdays');
  await h.dump('initial-clients');

  // 2. Client Creation
  // 2a. Full fields client with birthday today
  const c1Res = await h.call('create full fields', 'clients:create', {
    name: 'Mohamed Ahmed',
    phone: '01012345678',
    national_id: '29001011234567',
    gender: 'MALE',
    date_of_birth: todayBday,
    client_code: 'C-1001',
    height_cm: 180,
    weight_kg: 85,
    has_conditions: 1,
    area: 'Downtown',
    other_sports: 'Swimming',
    injuries: 'Knee sprain',
    medical_details: 'Mild asthma',
    emergency_contact: '01099998888',
    notes: 'Prefers morning sessions'
  });
  const c1Id = (c1Res && c1Res.value && c1Res.value.id) ? c1Res.value.id : 1;

  // 2b. Minimal required fields
  const c2Res = await h.call('create minimal fields', 'clients:create', {
    name: 'Sara Ali',
    phone: '01123456789',
    weight_kg: 60,
    date_of_birth: otherBday
  });
  const c2Id = (c2Res && c2Res.value && c2Res.value.id) ? c2Res.value.id : 2;

  // 2c. Duplicate phone client (allowed by schema)
  await h.call('create duplicate phone', 'clients:create', {
    name: 'Duplicate Phone Client',
    phone: '01012345678',
    weight_kg: 70
  });

  // 2d. Missing name (fails NOT NULL constraint)
  await h.call('create missing name', 'clients:create', {
    name: null,
    phone: '01234567890'
  });

  // 2e. Invalid weight string
  await h.call('create invalid weight string', 'clients:create', {
    name: 'Invalid Weight Client',
    phone: '01234567891',
    weight_kg: 'invalid'
  });

  // 2f. Client with initial subscription having partial payment (debt created)
  const cDebtRes = await h.call('create client with partial sub', 'clients:create', {
    name: 'Tamer Hosny',
    phone: '01298765432',
    weight_kg: 78,
    plan_id: 1,
    price: 200,
    paid_amount: 50,
    start_date: h.day(-5)
  });
  const debtClientId = (cDebtRes && cDebtRes.value && cDebtRes.value.id) ? cDebtRes.value.id : 5;
  // Ensure deterministic paid_at timestamp for the initial sub payment
  h.sql("UPDATE payments SET paid_at = ? WHERE client_id = ?", [h.day(-5) + ' 10:00:00', debtClientId]);

  // 2g. Client with initial subscription fully paid
  const cPaidRes = await h.call('create client with paid sub', 'clients:create', {
    name: 'Hassan Omar',
    phone: '01511223344',
    weight_kg: 82,
    plan_id: 2,
    paid_amount: 500,
    start_date: h.day(-10)
  });
  const paidClientId = (cPaidRes && cPaidRes.value && cPaidRes.value.id) ? cPaidRes.value.id : 6;

  await h.dump('after-creates');

  // 3. getAll searches and filters
  await h.call('getAll no args', 'clients:getAll');
  await h.call('getAll empty object', 'clients:getAll', {});
  await h.call('getAll search name', 'clients:getAll', { search: 'Mohamed' });
  await h.call('getAll search phone', 'clients:getAll', { search: '01123456789' });
  await h.call('getAll search code', 'clients:getAll', { search: 'C-1001' });
  await h.call('getAll filter all', 'clients:getAll', { status: 'all' });
  await h.call('getAll filter active', 'clients:getAll', { status: 'active' });
  await h.call('getAll filter frozen', 'clients:getAll', { status: 'frozen' });
  await h.call('getAll filter expired', 'clients:getAll', { status: 'expired' });
  await h.call('getAll filter inactive', 'clients:getAll', { status: 'inactive' });

  // 4. getById
  await h.call('getById c1', 'clients:getById', { id: c1Id });
  await h.call('getById debtClient', 'clients:getById', { id: debtClientId });
  await h.call('getById missing', 'clients:getById', { id: 9999 });

  // 5. update
  await h.call('update c1 valid', 'clients:update', {
    id: c1Id,
    name: 'Mohamed Ahmed Updated',
    weight_kg: 83,
    notes: 'Updated morning client notes'
  });
  await h.call('update c1 empty', 'clients:update', { id: c1Id });
  await h.call('update missing id', 'clients:update', { id: 9999, name: 'Ghost' });

  // 6. getStats
  await h.call('getStats after creates', 'clients:getStats');

  // 7. getPayments
  await h.call('getPayments for debtClient', 'clients:getPayments', { client_id: debtClientId });
  await h.call('getPayments for c2 without payments', 'clients:getPayments', { client_id: c2Id });
  await h.call('getPayments for missing client', 'clients:getPayments', { client_id: 9999 });

  // 8. getTodayBirthdays
  await h.call('getTodayBirthdays check', 'clients:getTodayBirthdays');

  await h.dump('after-reads-and-updates');

  // 9. Photo helpers
  const fakePng = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
  const photoPath = h.tmpFile('test-photo.png', fakePng);

  // 9a. Upload photo to c1
  await h.call('uploadPhoto c1', 'clients:uploadPhoto', { clientId: c1Id, filePath: photoPath });
  h.tree('after-photo');

  // 9b. Remove photo from c1
  await h.call('removePhoto c1', 'clients:removePhoto', { clientId: c1Id });

  // 9c. Upload photo to c2
  await h.call('uploadPhoto c2', 'clients:uploadPhoto', { clientId: c2Id, filePath: photoPath });

  // 9d. Delete photo from c2 using scalar id
  await h.call('deletePhoto c2 scalar', 'clients:deletePhoto', c2Id);

  // 9e. Upload photo missing client id
  await h.call('uploadPhoto missing clientId', 'clients:uploadPhoto', {});

  // 9f. Upload photo fromInput without file (canceled)
  await h.call('uploadPhoto fromInput canceled', 'clients:uploadPhoto', { clientId: c1Id, fromInput: true });

  await h.dump('after-photos');

  // 10. Debt settlement
  // 10a. Settlement amount <= 0
  await h.call('settleDebt zero amount', 'clients:settleDebt', { clientId: debtClientId, amount: 0 });
  await h.call('settleDebt negative amount', 'clients:settleDebt', { clientId: debtClientId, amount: -10 });

  // 10b. Settlement amount exceeds remaining debt (remaining is 150)
  await h.call('settleDebt overpayment', 'clients:settleDebt', { clientId: debtClientId, amount: 500 });

  // 10c. Client without debt
  await h.call('settleDebt client without debt', 'clients:settleDebt', { clientId: c2Id, amount: 50 });

  // 10d. Missing client
  await h.call('settleDebt missing client', 'clients:settleDebt', { clientId: 9999, amount: 50 });

  // 10e. Partial settlement (pay 50 of 150, leaves 100)
  await h.call('settleDebt partial 50', 'clients:settleDebt', {
    clientId: debtClientId,
    amount: 50,
    notes: 'Partial settlement 50 EGP'
  });
  h.sql("UPDATE payments SET paid_at = ? WHERE type = 'debt_settlement' AND client_id = ?", [h.day(-1) + ' 10:00:00', debtClientId]);
  await h.call('getById after partial settle', 'clients:getById', { id: debtClientId });

  // 10f. Exact settlement (pay remaining 100, leaves 0)
  await h.call('settleDebt exact remaining 100', 'clients:settleDebt', {
    clientId: debtClientId,
    amount: 100,
    notes: 'Full balance settlement'
  });
  h.sql("UPDATE payments SET paid_at = ? WHERE type = 'debt_settlement' AND client_id = ? AND amount = 100", [h.day(0) + ' 10:00:00', debtClientId]);
  await h.call('getById after full settle', 'clients:getById', { id: debtClientId });

  await h.dump('after-debt-settlements');

  // 11. Deletion
  // 11a. Reception unauthorized delete
  await h.call('delete client unauthorized reception', 'clients:delete', {
    clientId: c1Id,
    userRole: 'reception'
  });

  // 11b. Missing client id
  await h.call('delete missing clientId', 'clients:delete', { userRole: 'owner' });

  // 11c. Owner delete without purgeFinancials (anonymizes financial links)
  await h.call('delete owner without purgeFinancials', 'clients:delete', {
    clientId: c1Id,
    userRole: 'owner',
    purgeFinancials: false
  });

  // 11d. Owner delete with purgeFinancials (deletes financial links)
  await h.call('delete owner with purgeFinancials', 'clients:delete', {
    clientId: debtClientId,
    userRole: 'owner',
    purgeFinancials: true
  });

  // 11e. Owner delete non-existent client
  await h.call('delete missing client id', 'clients:delete', {
    clientId: 9999,
    userRole: 'owner'
  });

  // 12. Final state
  await h.call('getAll final', 'clients:getAll');
  await h.call('getStats final', 'clients:getStats');
  await h.dump('final-clients');
};
