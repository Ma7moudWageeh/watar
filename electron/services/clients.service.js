'use strict';

const { createPhotoStorage } = require('../integrations/fs/photoStorage');
const { withTransaction } = require('../core/db/transaction');
const { generateSequentialCode } = require('../domain/clientCode');
const { calculatePlanPricing } = require('../domain/money');

function createClientsService(deps) {
  const { db, repos, clock, photoStorage: injectedPhotoStorage } = deps;
  const photos = injectedPhotoStorage || createPhotoStorage();

  function computeClientStatus(clientId) {
    const now = clock ? clock.now() : new Date();
    const today = now.toISOString().split('T')[0];

    const frozen = repos.clients.findLatestFrozenSub(clientId);
    if (frozen) {
      return {
        sub_status: 'frozen',
        computed_status: 'FROZEN',
        latest_end_date: frozen.end_date,
        days_left: null,
        days_since_expiry: null,
        freeze_reason: frozen.freeze_reason || null,
      };
    }

    const active = repos.clients.findActiveSub(clientId, today);
    if (active) {
      return {
        sub_status: 'active',
        computed_status: 'ACTIVE',
        latest_end_date: active.end_date,
        days_left: active.days_left,
        days_since_expiry: null,
        freeze_reason: null,
      };
    }

    const lastExpired = repos.clients.findLatestExpiredSub(clientId, today);
    if (lastExpired) {
      const daysSince = lastExpired.days_since_expiry !== null ? lastExpired.days_since_expiry : 0;
      const isWithin30 = daysSince >= 0 && daysSince <= 30;
      return {
        sub_status: isWithin30 ? 'expired' : 'inactive',
        computed_status: isWithin30 ? 'EXPIRED' : 'INACTIVE',
        latest_end_date: lastExpired.end_date,
        days_left: lastExpired.days_left,
        days_since_expiry: daysSince,
        freeze_reason: null,
      };
    }

    return {
      sub_status: null,
      computed_status: 'NO_PLAN',
      latest_end_date: null,
      days_left: null,
      days_since_expiry: null,
      freeze_reason: null,
    };
  }

  async function getAll(args = {}) {
    const { search = '', status = 'all' } = (args && typeof args === 'object') ? args : {};
    try {
      db.syncAllSubscriptionStatuses(db);
    } catch (syncErr) {
      console.error('[clients:getAll] Status sync warning:', syncErr.message);
    }

    try {
      const params = [];
      let searchClause = '';
      if (search && search.trim()) {
        searchClause = ' WHERE (c.name LIKE ? OR c.phone LIKE ? OR c.client_code LIKE ?)';
        params.push(`%${search.trim()}%`, `%${search.trim()}%`, `%${search.trim()}%`);
      }

      let clients = [];
      try {
        clients = repos.clients.findAllWithSubscription(searchClause, params);
      } catch (primaryErr) {
        console.error('[clients:getAll] Primary query failed, falling back to basic query:', primaryErr.message);
        const fallbackSearchClause = search && search.trim()
          ? 'WHERE (name LIKE ? OR phone LIKE ? OR client_code LIKE ?)'
          : '';
        clients = repos.clients.findAllBasic(fallbackSearchClause, params);
      }

      if (!Array.isArray(clients)) clients = [];

      const enriched = clients.map((c) => {
        let statusInfo = {
          sub_status: c.status || 'active',
          computed_status: String(c.status || 'active').toUpperCase(),
          latest_end_date: c.end_date || c.subscription_end || null,
          days_left: null,
          days_since_expiry: null,
          freeze_reason: null,
        };

        try {
          statusInfo = computeClientStatus(c.id);
        } catch (e) {}

        const isFrozen = Boolean(
          statusInfo.sub_status === 'frozen' ||
          statusInfo.computed_status === 'FROZEN' ||
          String(c.status || '').toLowerCase() === 'frozen' ||
          String(c.subscription_status || '').toLowerCase() === 'frozen' ||
          c.is_frozen === 1 ||
          c.is_frozen === true ||
          c.subscription_is_frozen === 1 ||
          c.subscription_is_frozen === true
        );

        const effectiveSubStatus = isFrozen ? 'frozen' : (statusInfo.sub_status || c.status || 'active');
        const effectiveComputedStatus = isFrozen ? 'FROZEN' : statusInfo.computed_status;

        let photoUrl = null;
        try {
          photoUrl = photos.photoToDataUrl(c.profile_photo);
        } catch (e) {}

        const createdAt = c.registered_at || c.created_at || null;
        return {
          ...c,
          remaining_debt: Number(c.remaining_debt || 0),
          created_at: createdAt,
          registered_at: createdAt,
          status: effectiveSubStatus,
          is_frozen: isFrozen ? 1 : 0,
          subscription_status: c.subscription_status || effectiveSubStatus,
          subscription_is_frozen: isFrozen ? 1 : 0,
          sub_status: effectiveSubStatus,
          computed_status: effectiveComputedStatus,
          latest_end_date: statusInfo.latest_end_date || c.end_date,
          end_date: statusInfo.latest_end_date || c.end_date || c.subscription_end,
          days_left: isFrozen ? null : statusInfo.days_left,
          days_since_expiry: isFrozen ? null : statusInfo.days_since_expiry,
          freeze_reason: statusInfo.freeze_reason,
          profile_photo_url: photoUrl,
          photoUrl,
        };
      });

      let filteredClients = enriched;
      if (status !== 'all') {
        filteredClients = enriched.filter((c) => {
          if (status === 'active') return c.sub_status === 'active' || c.computed_status === 'ACTIVE';
          if (status === 'frozen') return c.sub_status === 'frozen' || c.computed_status === 'FROZEN';
          if (status === 'expired') return c.sub_status === 'expired' || c.computed_status === 'EXPIRED';
          if (status === 'inactive') return c.sub_status === 'inactive' || c.computed_status === 'INACTIVE';
          return true;
        });
      }

      let totalCount = enriched.length;
      try {
        const totalCountRow = repos.clients.countAll();
        if (totalCountRow && totalCountRow.count !== undefined) {
          totalCount = totalCountRow.count;
        }
      } catch (e) {}

      // Counts for KPI cards - expired strictly within 30 days
      const activeCount = enriched.filter((c) => c.sub_status === 'active' || c.computed_status === 'ACTIVE').length;
      const frozenCount = enriched.filter((c) => c.sub_status === 'frozen' || c.computed_status === 'FROZEN').length;
      const expiredCount = enriched.filter((c) => c.sub_status === 'expired' || c.computed_status === 'EXPIRED').length;

      return {
        success: true,
        clients: filteredClients,
        totalCount: totalCount,
        counts: {
          all: enriched.length,
          active: activeCount,
          frozen: frozenCount,
          expired: expiredCount,
        }
      };
    } catch (err) {
      console.error('[clients:getAll] Fatal error, returning safe emergency fallback:', err.message);
      try {
        const rawClients = repos.clients.findAllRaw();
        return {
          success: true,
          clients: Array.isArray(rawClients) ? rawClients : [],
          totalCount: Array.isArray(rawClients) ? rawClients.length : 0,
          counts: {
            all: Array.isArray(rawClients) ? rawClients.length : 0,
            active: Array.isArray(rawClients) ? rawClients.length : 0,
            frozen: 0,
            expired: 0,
          }
        };
      } catch (fatalErr) {
        console.error('[clients:getAll] Absolute fatal failure:', fatalErr.message);
        return {
          success: true,
          clients: [],
          totalCount: 0,
          counts: { all: 0, active: 0, frozen: 0, expired: 0 }
        };
      }
    }
  }

  async function getStats() {
    try {
      db.syncAllSubscriptionStatuses(db);
    } catch (syncErr) {
      console.error('[clients:getStats] Status sync warning:', syncErr.message);
    }
    try {
      const clients = repos.clients.findStatsClients() || [];
      let active = 0;
      let frozen = 0;
      let expired = 0;

      for (const c of clients) {
        let statusInfo = { sub_status: c.status || 'active', computed_status: 'ACTIVE' };
        try {
          statusInfo = computeClientStatus(c.id);
        } catch (e) {}
        const isFrozen = Boolean(
          statusInfo.sub_status === 'frozen' ||
          statusInfo.computed_status === 'FROZEN' ||
          String(c.status || '').toLowerCase() === 'frozen' ||
          c.is_frozen === 1
        );
        if (isFrozen) {
          frozen++;
        } else if (statusInfo.computed_status === 'ACTIVE') {
          active++;
        } else if (statusInfo.computed_status === 'EXPIRED') {
          expired++;
        }
      }

      return {
        success: true,
        total: clients.length,
        active,
        frozen,
        expired,
        counts: {
          all: clients.length,
          active,
          frozen,
          expired,
        }
      };
    } catch (err) {
      console.error('[clients:getStats] Error calculating stats:', err.message);
      return {
        success: true,
        total: 0,
        active: 0,
        frozen: 0,
        expired: 0,
        counts: { all: 0, active: 0, frozen: 0, expired: 0 }
      };
    }
  }

  async function getById({ id } = {}) {
    db.syncAllSubscriptionStatuses(db);
    try {
      const client = repos.clients.findById(id);
      if (!client) return { error: 'Client not found' };

      client.profile_photo_url = photos.photoToDataUrl(client.profile_photo);
      client.photoUrl = client.profile_photo_url;

      const statusInfo = computeClientStatus(id);
      client.client_status = statusInfo.sub_status;
      client.sub_status = statusInfo.sub_status;
      client.computed_status = statusInfo.computed_status;
      client.latest_end_date = statusInfo.latest_end_date;
      client.days_since_expiry = statusInfo.days_since_expiry;
      client.days_left = statusInfo.days_left;
      client.created_at = client.registered_at || client.created_at || null;
      client.registered_at = client.created_at;

      // Prefer frozen, then active with valid end_date
      let activeSubscription = repos.clients.findFrozenSubById(id);

      const isFrozen = Boolean(
        statusInfo.sub_status === 'frozen' ||
        statusInfo.computed_status === 'FROZEN' ||
        String(client.status || '').toLowerCase() === 'frozen' ||
        client.is_frozen === 1 ||
        (activeSubscription && activeSubscription.status === 'frozen')
      );

      client.is_frozen = isFrozen ? 1 : 0;
      if (isFrozen) {
        client.status = 'frozen';
        client.sub_status = 'frozen';
        client.client_status = 'frozen';
        client.computed_status = 'FROZEN';
      }

      if (!activeSubscription) {
        activeSubscription = repos.clients.findActiveSubById(id);
      }

      // If profile is expired, still surface the most recent sub for display context
      if (!activeSubscription && statusInfo.sub_status === 'expired') {
        activeSubscription = repos.clients.findMostRecentSubById(id);
      }

      const subscriptionHistory = repos.clients.findSubscriptionHistory(id);
      const bodyProgress = repos.clients.findBodyProgress(id);
      const payments = repos.clients.findPayments(id);

      return {
        success: true,
        client: {
          ...client,
          activeSubscription,
          subscriptionHistory,
          bodyProgress,
          payments
        }
      };
    } catch (err) {
      return { error: err.message };
    }
  }

  async function getPayments({ client_id } = {}) {
    try {
      const payments = repos.clients.findPaymentsByClient(client_id);
      return { success: true, payments };
    } catch (err) {
      return { error: err.message };
    }
  }

  async function getTodayBirthdays() {
    try {
      const rows = repos.clients.findClientsWithBirthDate();
      const now = clock ? clock.now() : new Date();
      const todayMonth = now.getMonth() + 1;
      const todayDay = now.getDate();

      const birthdays = rows.filter((row) => {
        try {
          let normalized = String(row.date_of_birth).trim();
          // Handle DD/MM/YYYY format
          const ddmmyyyy = normalized.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
          if (ddmmyyyy) {
            normalized = `${ddmmyyyy[3]}-${ddmmyyyy[2].padStart(2, '0')}-${ddmmyyyy[1].padStart(2, '0')}`;
          }
          const parsed = new Date(normalized);
          if (isNaN(parsed.getTime())) return false;
          return (parsed.getMonth() + 1) === todayMonth && parsed.getDate() === todayDay;
        } catch {
          return false;
        }
      }).map((row) => ({
        ...row,
        client_id: row.id,
        client_name: row.name,
        client_phone: row.phone,
      }));

      return { success: true, birthdays };
    } catch (err) {
      return { success: false, error: err.message, birthdays: [] };
    }
  }

  async function create(data = {}) {
    try {
      return withTransaction(db, () => {
        // 1. Resolve client code defensively
        let clientCode = data.client_code;
        if (!clientCode || typeof clientCode !== 'string' || clientCode.trim() === '') {
          clientCode = generateSequentialCode(repos.clients.getExistingClientCodes(), (code) => repos.clients.hasClientCode(code));
        } else {
          clientCode = clientCode.trim();
          if (repos.clients.hasClientCode(clientCode)) {
            clientCode = generateSequentialCode(repos.clients.getExistingClientCodes(), (code) => repos.clients.hasClientCode(code));
          }
        }

        const planId = data.plan_id ?? data.planId ?? data.package_id ?? data.packageId;

        if (planId) {
          // 1. Fetch chosen plan details
          const plan = repos.clients.findPlanById(planId);
          if (!plan) throw new Error('Selected membership plan does not exist');

          // 2. Resolve financial numbers defensively
          const { planPrice, paidAmount, remainingAmount } = calculatePlanPricing({
            price: data.price,
            planPrice: data.planPrice,
            defaultPrice: plan.price ?? plan.default_price,
            paidAmount: data.paid_amount ?? data.paidAmount
          });

          // 3. Compute Dates
          const now = clock ? clock.now() : new Date();
          const startDate = data.start_date || now.toISOString().split('T')[0];
          const durationDays = plan.duration_days || 30;
          let endDate;
          if (data.end_date) {
            endDate = data.end_date;
          } else {
            const endDateObj = new Date(startDate);
            endDateObj.setDate(endDateObj.getDate() + (durationDays - 1));
            endDate = endDateObj.toISOString().split('T')[0];
          }

          // Normalize status defensively to lowercase matching SQLite constraint
          const rawStatus = data.status || 'active';
          const safeStatus = ['active', 'frozen', 'expired'].includes(String(rawStatus).toLowerCase())
            ? String(rawStatus).toLowerCase()
            : 'active';

          // 4. Insert client with remaining_debt initialized
          const clientParams = [
            data.name || data.full_name,
            data.phone,
            data.national_id || null,
            data.gender || 'MALE',
            data.birth_date || data.date_of_birth || null,
            data.birth_date || data.date_of_birth || null,
            safeStatus,
            startDate,
            endDate,
            remainingAmount,
            clientCode,
            data.height_cm || 0,
            data.weight_kg || 0,
            data.has_conditions ? 1 : 0,
            data.area || null,
            data.other_sports || null,
            data.injuries || null,
            data.medical_details || null,
            data.emergency_contact || null,
            data.notes || null
          ];
          const clientInsert = repos.clients.insertClientWithPlan(clientParams);
          const clientId = clientInsert.lastInsertRowid;

          // 5. Insert subscription record with financial breakdown
          const subInsert = repos.clients.insertSubscription(
            clientId,
            plan.id,
            startDate,
            endDate,
            durationDays,
            planPrice,
            paidAmount,
            remainingAmount
          );
          const subscriptionId = subInsert.lastInsertRowid;

          // 6. Record payment and cash collected into transactions
          if (paidAmount > 0) {
            repos.clients.insertPayment(
              clientId,
              subscriptionId,
              paidAmount,
              'subscription',
              `New Member Subscription - Paid: ${paidAmount} EGP, Due: ${remainingAmount} EGP`
            );

            try {
              const txDate = (clock ? clock.now() : new Date()).toISOString().split('T')[0];
              repos.clients.insertTransaction(
                clientId,
                'INCOME',
                paidAmount,
                'MEMBERSHIP',
                txDate,
                `New Member Subscription - Paid: ${paidAmount} EGP, Due: ${remainingAmount} EGP`
              );
            } catch (e) {}
          }

          // Return complete client entity
          const newClient = repos.clients.findById(clientId);
          return {
            success: true,
            id: clientId,
            client_code: clientCode,
            client: {
              ...newClient,
              planName: plan.title || plan.name,
              planPrice,
              paidAmount,
              remainingAmount
            }
          };
        } else {
          const rawStatus = data.status || 'active';
          const safeStatus = ['active', 'frozen', 'expired'].includes(String(rawStatus).toLowerCase())
            ? String(rawStatus).toLowerCase()
            : 'active';

          const clientParams = [
            data.name || data.full_name,
            data.phone,
            data.national_id || null,
            data.gender || null,
            data.birth_date || data.date_of_birth || null,
            data.birth_date || data.date_of_birth || null,
            clientCode,
            data.height_cm || 0,
            data.weight_kg || 0,
            data.has_conditions ? 1 : 0,
            data.area || null,
            data.other_sports || null,
            data.injuries || null,
            data.medical_details || null,
            data.emergency_contact || null,
            data.notes || null,
            Number(data.remaining_debt ?? data.remainingAmount ?? data.remaining_amount ?? 0),
            safeStatus
          ];

          const clientInsert = repos.clients.insertClientWithoutPlan(clientParams);
          const clientId = clientInsert.lastInsertRowid;
          const newClient = repos.clients.findById(clientId);
          return {
            success: true,
            id: clientId,
            client_code: clientCode,
            client: newClient
          };
        }
      });
    } catch (err) {
      return { success: false, error: err.message };
    }
  }

  async function update(clientData) {
    try {
      const { id, ...data } = clientData;

      const fields = [];
      const values = [];

      const updatableFields = [
        'name', 'phone', 'date_of_birth', 'gender', 'national_id',
        'emergency_contact', 'notes', 'height_cm', 'weight_kg', 'has_conditions',
        'area', 'other_sports', 'injuries', 'medical_details', 'profile_photo'
      ];

      for (const field of updatableFields) {
        if (data[field] !== undefined) {
          fields.push(`${field} = ?`);
          values.push(data[field]);
        }
      }

      if (fields.length === 0) return { success: true };

      repos.clients.updateClient(id, fields, values);
      return { success: true };
    } catch (err) {
      return { error: err.message };
    }
  }

  return {
    computeClientStatus,
    getAll,
    getStats,
    getById,
    getPayments,
    getTodayBirthdays,
    create,
    update
  };
}

module.exports = { createClientsService };
