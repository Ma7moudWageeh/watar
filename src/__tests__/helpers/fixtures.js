export const fixtures = {
  sessionFor(role) {
    if (role === 'owner') {
      return {
        'gym-pro-user': JSON.stringify({
          id: 1,
          username: 'admin',
          full_name: 'Owner Admin',
          role: 'owner'
        })
      };
    }
    return {
      'gym-pro-user': JSON.stringify({
        id: 2,
        username: 'reception',
        full_name: 'Reception Staff',
        role: 'reception'
      })
    };
  },

  apiResults: {
    'clients.getAll': [
      { id: 1, client_code: 'AG-0001', name: 'Ahmed Ali', phone: '01000000001', status: 'active', remaining_debt: 0, weight_kg: 80, date_of_birth: '1995-11-07' },
      { id: 2, client_code: 'AG-0002', name: 'Sara Hassan', phone: '01000000002', status: 'active', remaining_debt: 150, weight_kg: 60, date_of_birth: '1998-05-12' },
      { id: 3, client_code: 'AG-0003', name: 'Mohamed Tarek', phone: '01000000003', status: 'active', remaining_debt: 0, weight_kg: 75, date_of_birth: '1992-03-20' },
      { id: 4, client_code: 'AG-0004', name: 'Omar Khaled', phone: '01000000004', status: 'expiring', remaining_debt: 0, weight_kg: 85, date_of_birth: '1990-08-15' },
      { id: 5, client_code: 'AG-0005', name: 'Mona Youssef', phone: '01000000005', status: 'expiring', remaining_debt: 0, weight_kg: 55, date_of_birth: '1996-12-01' },
      { id: 6, client_code: 'AG-0006', name: 'Khaled Nabil', phone: '01000000006', status: 'expired', remaining_debt: 0, weight_kg: 90, date_of_birth: '1988-02-14' },
      { id: 7, client_code: 'AG-0007', name: 'Nour Adel', phone: '01000000007', status: 'expired', remaining_debt: 0, weight_kg: 65, date_of_birth: '1994-07-22' },
      { id: 8, client_code: 'AG-0008', name: 'Ibrahim Samy', phone: '01000000008', status: 'frozen', remaining_debt: 0, weight_kg: 78, date_of_birth: '1991-09-30' },
      { id: 9, client_code: 'AG-0009', name: 'Dina Magdy', phone: '01000000009', status: 'frozen', remaining_debt: 0, weight_kg: 58, date_of_birth: '1997-10-18' }
    ],
    'clients.getCounts': {
      total: 9,
      active: 3,
      expiring: 2,
      expired: 2,
      frozen: 2,
      debt: 1,
      totalDebtEgp: 150
    },
    'alerts.getCounts': {
      expiringSoon: 2,
      expired: 2,
      todayBirthdays: 1
    },
    'alerts.getExpiringSoon': [
      { id: 4, name: 'Omar Khaled', phone: '01000000004', end_date: '2026-11-10', days_remaining: 3 },
      { id: 5, name: 'Mona Youssef', phone: '01000000005', end_date: '2026-11-12', days_remaining: 5 }
    ],
    'alerts.getExpired': [
      { id: 6, name: 'Khaled Nabil', phone: '01000000006', end_date: '2026-11-01', days_ago: 6 },
      { id: 7, name: 'Nour Adel', phone: '01000000007', end_date: '2026-10-25', days_ago: 13 }
    ],
    'notifications.getTodayBirthdays': [
      { id: 1, name: 'Ahmed Ali', phone: '01000000001', date_of_birth: '1995-11-07' }
    ],
    'packages.getAll': [
      { id: 1, title: 'Monthly Membership', duration_days: 30, default_price: 350, is_active: 1, description: '1 Month standard access' },
      { id: 2, title: 'Quarterly Membership', duration_days: 90, default_price: 900, is_active: 1, description: '3 Months access' }
    ],
    'reports.getFinancialSummary': {
      totalIncome: 12500,
      totalExpenses: 3400,
      netProfit: 9100,
      todayIncome: 700,
      todayExpenses: 150
    },
    'reports.getMonthlyOverview': [
      { month: '2026-10', income: 15000, expenses: 4000, profit: 11000 },
      { month: '2026-11', income: 12500, expenses: 3400, profit: 9100 }
    ],
    'reports.getDailyFinancials': [
      { date: '2026-11-07', income: 700, expenses: 150 }
    ],
    'payments.getRecent': [
      { id: 1, client_id: 1, client_name: 'Ahmed Ali', amount: 350, type: 'subscription', paid_at: '2026-11-07T09:30:00' }
    ],
    'auth.getUsers': [
      { id: 1, full_name: 'Owner Admin', username: 'admin', role: 'owner' },
      { id: 2, full_name: 'Reception Staff', username: 'reception', role: 'reception' }
    ],
    'auth.checkOwnerExists': true,
    'backup.getBackupPath': 'C:\\Users\\Mock\\AppData\\Roaming\\gym-pro\\backups',
    'backup.getTelegramConfig': {
      success: true,
      chatId: '',
      enabled: false,
      verified: false,
      pendingSync: false,
      lastSentDate: null,
      officialBotUsername: 'AlphaSupportingBot'
    },
    'backup.getAutoBackupsList': {
      success: true,
      backups: []
    },
    'settings.getAll': {},
    'settings.getWhatsAppTemplates': {
      success: true,
      templates: {}
    }
  }
};
