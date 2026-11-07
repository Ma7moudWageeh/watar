'use strict';
module.exports = async function (h) {
  h.schema('after-boot');
  await h.dump('after-boot');
  await h.call('owner exists on fresh db', 'auth:checkOwnerExists');
  await h.call('seeded packages', 'packages:getAll');
  await h.call('clients empty', 'clients:getAll');
  h.tree('userData-after-boot');
};
