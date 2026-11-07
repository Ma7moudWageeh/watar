'use strict';

function up(db) {
  const pkgRow = db.prepare('SELECT COUNT(*) AS count FROM packages').get();
  const pkgCount = pkgRow ? pkgRow.count : 0;
  if (pkgCount === 0) {
    const insertPkg = db.prepare('INSERT INTO packages (title, duration_days, default_price) VALUES (?, ?, ?)');
    const insertTransaction = db.transaction(() => {
      insertPkg.run('1 Month', 30, 200);
      insertPkg.run('3 Months', 90, 500);
      insertPkg.run('Annual', 365, 1500);
    });
    insertTransaction();
  }
}

module.exports = {
  id: '008-seed-packages',
  up
};
