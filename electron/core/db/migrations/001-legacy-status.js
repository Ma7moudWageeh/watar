'use strict';

function up(db) {
  try {
    db.prepare("UPDATE subscriptions SET status = 'expired' WHERE UPPER(status) = 'OVERDUE'").run();
  } catch (e) {}

  try {
    db.prepare("UPDATE clients SET status = 'expired' WHERE UPPER(status) = 'OVERDUE'").run();
  } catch (e) {}
}

module.exports = {
  id: '001-legacy-status',
  up
};
