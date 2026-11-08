'use strict';

function createExpensesRepository(db) {
  return {
    getAll(condition = '1=1', params = []) {
      return db.prepare(`
      SELECT * FROM expenses 
      WHERE ${condition}
      ORDER BY expense_date DESC, id DESC
    `).all(...params);
    },

    create(title, amount, category, description, expenseDate) {
      return db.prepare(`
      INSERT INTO expenses (title, amount, category, description, expense_date)
      VALUES (?, ?, ?, ?, ?)
    `).run(title, amount, category, description, expenseDate);
    },

    delete(id) {
      return db.prepare('DELETE FROM expenses WHERE id = ?').run(id);
    }
  };
}

module.exports = { createExpensesRepository };
