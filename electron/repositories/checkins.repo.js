'use strict';

function createCheckinsRepository(db) {
  return {
    insertCheckin(clientId, notes = 'Regular checkin') {
      return db.prepare(`
        INSERT INTO checkins (client_id, checkin_time, notes)
        VALUES (?, datetime('now', 'localtime'), ?)
      `).run(clientId, notes || 'Regular checkin');
    }
  };
}

module.exports = { createCheckinsRepository };
