'use strict';
const ROLES = Object.freeze({ OWNER: 'owner', RECEPTION: 'reception' });
const PRIMARY_OWNER_ID = 1;
function normalizeRole(user) {
  if (!user) return user;
  return Object.assign({}, user, { role: user.id === PRIMARY_OWNER_ID ? ROLES.OWNER : ROLES.RECEPTION });
}
module.exports = { ROLES, PRIMARY_OWNER_ID, normalizeRole };
