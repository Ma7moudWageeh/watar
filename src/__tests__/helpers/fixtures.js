export const fixtures = {
  sessionFor(role) {
    if (role === 'owner') {
      const payload = JSON.stringify({
        id: 1,
        username: 'admin',
        full_name: 'Owner Admin',
        role: 'owner'
      });
      return {
        'watar-user': payload,
        'gym-pro-user': payload
      };
    }
    const staffPayload = JSON.stringify({
      id: 2,
      username: 'reception',
      full_name: 'Reception Staff',
      role: 'reception'
    });
    return {
      'watar-user': staffPayload,
      'gym-pro-user': staffPayload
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
        expiringSoon: 2,
        packageStats: [
          { title: 'Monthly Membership', sales_count: 12, total_revenue: 4200 },
          { title: 'Quarterly Membership', sales_count: 5, total_revenue: 4500 }
        ]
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
    'reports.getSummary': {
      success: true,
      summary: { revenue: 12500, expenses: 3400, netProfit: 9100 }
    },
    'reports.getClientDistribution': {
      success: true,
      distribution: {
        active: { count: 18, percentage: 60 },
        frozen: { count: 3, percentage: 10 },
        expired: { count: 9, percentage: 30 },
        totalClients: 30
      }
    },
    'reports.getHistoricalMonthlyData': {
      success: true,
      data: [
        {
          month: '2026-11',
          totalIncome: 12500,
          totalExpenses: 3400,
          netProfit: 9100,
          subscriptionCount: 15,
          income: 12500,
          expenses: 3400,
          incomeItems: [
            { id: 1, paid_at: '2026-11-07 10:00:00', client_name: 'Ahmed Ali', client_code: 'AG-0001', package_title: 'Monthly Membership', type: 'subscription', amount: 350 }
          ],
          expenseItems: [
            { id: 1, expense_date: '2026-11-05', title: 'Gym Equipment Grease', category: 'Maintenance', description: 'Monthly lubrication', amount: 150 }
          ]
        }
      ]
    },
    'expenses.getAll': {
      success: true,
      expenses: [
        { id: 1, expense_date: '2026-11-05', title: 'Gym Equipment Grease', category: 'Maintenance', description: 'Monthly lubrication', amount: 150 },
        { id: 2, expense_date: '2026-11-01', title: 'Monthly Facility Rent', category: 'Rent', description: 'November 2026 rent', amount: 5000 }
      ]
    },
    'expenses.create': { success: true, expense_id: 3 },
    'expenses.delete': { success: true },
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
    'auth.getUsers': {
      success: true,
      users: [
        { id: 1, full_name: 'Owner Admin', username: 'admin', role: 'owner', created_at: '2026-01-01T00:00:00' },
        { id: 2, full_name: 'Reception Staff', username: 'reception', role: 'reception', created_at: '2026-01-02T00:00:00' }
      ]
    },
    'auth.login': {
      success: true,
      user: { id: 1, full_name: 'Owner Admin', username: 'admin', role: 'owner' }
    },
    'auth.setupOwner': { success: true },
    'auth.verifyCredentialsPin': { success: true },
    'auth.resetPassword': { success: true },
    'auth.createAdmin': {
      success: true,
      user: { id: 3, full_name: 'New Staff', username: 'staff03', role: 'reception', created_at: '2026-01-03T00:00:00' }
    },
    'auth.deleteUser': { success: true },
    'auth.checkOwnerExists': true,
    'packages.create': { success: true, package_id: 3 },
    'packages.update': { success: true },
    'packages.toggleActive': { success: true },
    'packages.deletePackage': { success: true },
    'packages.delete': { success: true },
    'backup.getBackupPath': { success: true, path: 'C:\\Users\\Mock\\AppData\\Roaming\\WATAR\\backups' },
    'backup.getTelegramConfig': {
      success: true,
      chatId: '123456789',
      enabled: true,
      verified: true,
      pendingSync: false,
      lastSentDate: '2026-11-08T10:00:00.000Z',
      officialBotUsername: 'AlphaSupportingBot'
    },
    'backup.saveTelegramConfig': { success: true },
    'backup.testTelegram': { success: true },
    'backup.sendVerificationCode': { success: true },
    'backup.confirmVerificationCode': { success: true },
    'backup.disconnectTelegram': { success: true },
    'backup.exportFull': { success: true },
    'backup.create': { success: true },
    'backup.restoreFull': { success: true },
    'backup.restore': { success: true },
    'backup.exportClientsCsv': { success: true },
    'backup.exportFinancialsCsv': { success: true },
    'backup.exportJson': { success: true },
    'backup.importJson': { success: true },
    'backup.factoryReset': { success: true },
    'backup.openBackupFolder': { success: true },
    'system.openExternal': { success: true },
    'backup.getAutoBackupsList': {
      success: true,
      latestBackup: { date: '2026-11-08 03:00', sizeMB: '1.2' },
      backups: [
        { id: 1, filename: 'watar-backup-2026-11-08.zip', date: '2026-11-08 03:00', sizeMB: '1.2' }
      ]
    },
    'settings.getAll': {},
    'settings.getWhatsAppTemplates': {
      success: true,
      wa_template_birthday: 'Happy Birthday {client_name} from {gym_name}!',
      wa_template_expiring: 'Hi {client_name}, your {package_name} expires in {days_left} days.',
      wa_template_expired: 'Hi {client_name}, your subscription has expired.',
      wa_template_welcome: 'Welcome to {gym_name}, {client_name}!'
    },
    'settings.saveWhatsAppTemplates': { success: true }
  }
};
