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
    'reports.getDashboardMetrics': {
      success: true,
      metrics: {
        activeMembers: 15,
        frozenMembers: 2,
        todayRevenue: 750,
        monthRevenue: 15400,
        expiringSoon: 2
      }
    },
    'alerts.getCounts': {
      success: true,
      expiring_soon_count: 2,
      total_alerts: 4
    },
    'alerts.getExpiringSoon': {
      success: true,
      subscriptions: [
        { id: 1, client_id: 4, client_name: 'Omar Khaled', client_code: 'AG-0004', client_phone: '01000000004', package_title: 'Monthly Membership', end_date: '2026-11-08', days_remaining: 0, status: 'ACTIVE' },
        { id: 2, client_id: 5, client_name: 'Mona Youssef', client_code: 'AG-0005', client_phone: '01000000005', package_title: 'Monthly Membership', end_date: '2026-11-09', days_remaining: 1, status: 'ACTIVE' }
      ]
    },
    'payments.getAll': {
      success: true,
      payments: [
        { id: 1, client_id: 1, client_name: 'Ahmed Ali', package_title: 'Monthly Membership', type: 'subscription', amount: 350, paid_at: '2026-11-07T10:00:00' },
        { id: 2, client_id: 2, client_name: 'Sara Hassan', package_title: 'Quarterly Membership', type: 'subscription', amount: 900, paid_at: '2026-11-06T14:30:00' }
      ]
    },
    'subscriptions.renew': {
      success: true,
      subscription_id: 101,
      start_date: '2026-11-09',
      end_date: '2026-12-08'
    },
    'subscriptions.create': {
      success: true,
      subscription_id: 201,
      end_date: '2026-12-08'
    },
    'print.receipt': {
      success: true
    },
    'packages.getAll': {
      success: true,
      packages: [
        { id: 1, title: 'Monthly Membership', duration_days: 30, default_price: 350, is_active: 1, description: '1 Month standard access' },
        { id: 2, title: 'Quarterly Membership', duration_days: 90, default_price: 900, is_active: 1, description: '3 Months access' }
      ]
    },
    'clients.getAll': {
      success: true,
      clients: [
        { id: 1, client_code: 'AG-0001', name: 'Ahmed Ali', phone: '01000000001', status: 'ACTIVE', remaining_debt: 0, weight_kg: 80, date_of_birth: '1995-11-07' },
        { id: 2, client_code: 'AG-0002', name: 'Sara Hassan', phone: '01000000002', status: 'ACTIVE', remaining_debt: 150, weight_kg: 60, date_of_birth: '1998-05-12' },
        { id: 3, client_code: 'AG-0003', name: 'Mohamed Tarek', phone: '01000000003', status: 'ACTIVE', remaining_debt: 0, weight_kg: 75, date_of_birth: '1992-03-20' },
        { id: 4, client_code: 'AG-0004', name: 'Omar Khaled', phone: '01000000004', status: 'ACTIVE', remaining_debt: 0, weight_kg: 85, date_of_birth: '1990-08-15' },
        { id: 5, client_code: 'AG-0005', name: 'Mona Youssef', phone: '01000000005', status: 'ACTIVE', remaining_debt: 0, weight_kg: 55, date_of_birth: '1996-12-01' }
      ]
    },
    'clients.getStats': {
      success: true,
      counts: { all: 5, active: 5, frozen: 0, expired: 0 },
      total: 5
    },
    'clients.create': {
      success: true,
      id: 6,
      client_code: 'AG-0006'
    },
    'clients.update': {
      success: true
    },
    'clients.delete': {
      success: true
    },
    'clients.getById': {
      success: true,
      client: {
        id: 1,
        name: 'Ahmed Ali',
        phone: '01000000001',
        client_code: 'AG-0001',
        date_of_birth: '1995-11-07',
        height_cm: 180,
        weight_kg: 80,
        area: 'Dokki',
        other_sports: 'Swimming',
        injuries: 'None',
        has_conditions: 0,
        medical_details: '',
        notes: 'VIP Member',
        remaining_debt: 150,
        profile_photo_url: null,
        activeSubscription: {
          id: 10,
          client_id: 1,
          package_id: 1,
          package_title: 'Monthly Membership',
          start_date: '2026-11-01',
          end_date: '2026-11-30',
          price: 350,
          paid_amount: 350,
          status: 'active',
          freeze_reason: null,
          freeze_mode: 'timed',
          freeze_end_date: null
        },
        subscriptionHistory: [
          {
            id: 10,
            client_id: 1,
            package_id: 1,
            package_title: 'Monthly Membership',
            start_date: '2026-11-01',
            end_date: '2026-11-30',
            price: 350,
            paid_amount: 350,
            remaining_amount: 0,
            status: 'active'
          },
          {
            id: 9,
            client_id: 1,
            package_id: 1,
            package_title: 'Monthly Membership',
            start_date: '2026-10-01',
            end_date: '2026-10-31',
            price: 350,
            paid_amount: 200,
            remaining_amount: 150,
            status: 'expired'
          }
        ],
        payments: [
          {
            id: 1,
            package_title: 'Monthly Membership',
            amount: 350,
            type: 'subscription',
            paid_at: '2026-11-01 10:00:00',
            note: 'Cash',
            sub_start_date: '2026-11-01',
            sub_end_date: '2026-11-30'
          }
        ],
        bodyProgress: [
          {
            id: 1,
            logged_at: '2026-11-01',
            weight_kg: 80,
            notes: 'Initial check'
          },
          {
            id: 2,
            logged_at: '2026-10-15',
            weight_kg: 82,
            notes: 'Starting training'
          }
        ]
      }
    },
    'subscriptions.freeze': {
      success: true
    },
    'subscriptions.unfreeze': {
      success: true
    },
    'subscriptions.update': {
      success: true
    },
    'subscriptions.delete': {
      success: true
    },
    'bodyProgress.delete': {
      success: true
    },
    'clients.uploadPhoto': {
      success: true,
      photoUrl: 'data:image/png;base64,mock'
    },
    'clients.deletePhoto': {
      success: true
    },
    'clients.getTodayBirthdays': {
      success: true,
      birthdays: [
        { id: 1, name: 'Ahmed Ali', phone: '01000000001', date_of_birth: '1995-11-07' }
      ]
    },
    'clients.getCounts': {
      total: 5,
      active: 5,
      expiring: 2,
      expired: 0,
      frozen: 0,
      debt: 1,
      totalDebtEgp: 150
    },
    'alerts.getExpired': {
      success: true,
      subscriptions: [
        { id: 6, name: 'Khaled Nabil', phone: '01000000006', end_date: '2026-11-01', days_ago: 6 }
      ]
    },
    'notifications.getTodayBirthdays': {
      success: true,
      birthdays: [
        { id: 1, name: 'Ahmed Ali', phone: '01000000001', date_of_birth: '1995-11-07' }
      ]
    },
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
