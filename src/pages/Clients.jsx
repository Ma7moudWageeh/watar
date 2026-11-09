import React, { useState, useEffect, useContext, useMemo, useRef } from 'react';
import { AuthContext } from '../context/AuthContext';
import {
  Search, Plus, Edit2, Trash2, User, X, Printer,
  ChevronRight, Calendar, AlertCircle, CheckSquare, Square,
  Users, Activity, Snowflake, MessageCircle, Cake
} from 'lucide-react';
import { formatDateDDMMYYYY, getAvatarGlowClass, getClientEffectiveStatus, getTodayStr, addDays, isClientBirthdayToday } from '../utils/dateFormat';
import DateInput from '../components/DateInput';
import SettleDebtModal from '../components/modals/SettleDebtModal';
import { openClientWhatsApp } from '../utils/whatsapp';
import { WhatsAppContextualButtons } from '../components/common/WhatsAppButton';
import { clientsApi, packagesApi, subscriptionsApi, printApi } from '../services/api';
import {
  calcAge,
  getInitials,
  calculateDebtCount,
  calculateTotalDebt,
  calculateBirthdaysCount,
  calculateKpiCounts,
  filterAndSortClientsList,
  computeEndDatePreview,
} from '../features/clients/utils/clientFilters';
import { useClientsList } from '../features/clients/hooks/useClientsList';
import { useClientFilters, readStoredViewState } from '../features/clients/hooks/useClientFilters';
import { KpiFilterTabs } from '../features/clients/components/KpiFilterTabs';
import { ClientsTable } from '../features/clients/components/ClientsTable';
import { AddClientModal } from '../features/clients/components/AddClientModal';
import { EditClientModal } from '../features/clients/components/EditClientModal';
import { confirmDeleteClient } from '../features/clients/components/DeleteClientDialog';

const EMPTY_CLIENT_FORM = {
  name: '', phone: '', birth_date: '', height_cm: '', weight_kg: '',
  area: '', other_sports: '', injuries: '',
  has_conditions: false, medical_details: '', notes: '',
};

const EMPTY_SUB_FORM = {
  package_id: '', start_date: getTodayStr(),
  price: '', paid_amount: '', note: '',
};

// ══════════════════════════════════════════════════════════════════════════════
const Clients = () => {
  const { user } = useContext(AuthContext);
  const isOwner = user?.role?.toLowerCase() === 'owner';
  const canViewFinancials = isOwner;
  const {
    activeTab,
    setActiveTab,
    searchQuery,
    handleSearchChange,
    handleOpenClient,
    restoreScroll,
  } = useClientFilters({ isOwner });

  const {
    clients,
    setClients,
    totalClients,
    statusCounts,
    packages,
    loading,
    fetchClients,
    fetchStats,
    handleDebtSettled,
  } = useClientsList(searchQuery);

  useEffect(() => {
    restoreScroll(loading, clients);
  }, [loading, clients, restoreScroll]);

  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState(null);
  const [clientFormData, setClientFormData] = useState(EMPTY_CLIENT_FORM);
  const [addInitialMembership, setAddInitialMembership] = useState(false);
  const [subFormData, setSubFormData] = useState(EMPTY_SUB_FORM);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [newlyCreatedClient, setNewlyCreatedClient] = useState(null); // for post-create WA welcome
  const [clientToSettle, setClientToSettle] = useState(null);

  const debtCount = useMemo(() => calculateDebtCount(clients), [clients]);

  const totalDebt = useMemo(() => calculateTotalDebt(clients, canViewFinancials), [clients, canViewFinancials]);

  const birthdaysCount = useMemo(() => calculateBirthdaysCount(clients), [clients]);

  const displayedClients = useMemo(
    () => filterAndSortClientsList(clients, { searchQuery, activeTab }),
    [clients, activeTab, searchQuery]
  );

  const { totalCount, activeCount, frozenCount, expiredCount } = useMemo(
    () => calculateKpiCounts({ clients, statusCounts, totalClients }),
    [clients, statusCounts, totalClients]
  );

  const endDatePreview = useMemo(
    () => computeEndDatePreview({
      addInitialMembership,
      packageId: subFormData.package_id,
      packages,
      startDate: subFormData.start_date,
    }),
    [addInitialMembership, subFormData.package_id, packages, subFormData.start_date]
  );

  // ── open form ──────────────────────────────────────────────────────────────
  const openFormModal = (client = null) => {
    setFormError('');
    setAddInitialMembership(false);
    if (client) {
      setEditingClient(client);
      setClientFormData({
        name: client.name || '',
        phone: client.phone || '',
        birth_date: client.date_of_birth || '',
        height_cm: client.height_cm || '',
        weight_kg: client.weight_kg || '',
        area: client.area || '',
        other_sports: client.other_sports || '',
        injuries: client.injuries || '',
        has_conditions: !!client.has_conditions,
        medical_details: client.medical_details || '',
        notes: client.notes || '',
      });
      setSubFormData(EMPTY_SUB_FORM);
    } else {
      setEditingClient(null);
      setClientFormData(EMPTY_CLIENT_FORM);
      const defaultPkg = packages[0];
      setSubFormData({
        package_id: defaultPkg ? defaultPkg.id.toString() : '',
        start_date: new Date().toISOString().split('T')[0],
        price: defaultPkg ? defaultPkg.default_price.toString() : '',
        paid_amount: defaultPkg ? defaultPkg.default_price.toString() : '',
        note: '',
      });
    }
    setIsFormModalOpen(true);
  };

  // ── package select ─────────────────────────────────────────────────────────
  const handlePackageSelect = (pkgId) => {
    const pkg = packages.find(p => p.id.toString() === pkgId);
    setSubFormData(prev => ({
      ...prev,
      package_id: pkgId,
      price: pkg ? pkg.default_price.toString() : prev.price,
      paid_amount: pkg ? pkg.default_price.toString() : prev.paid_amount,
    }));
  };

  // ── submit ─────────────────────────────────────────────────────────────────
  const handleClientSubmit = async (e, printAfter = false) => {
    e.preventDefault();
    setFormError('');

    if (!clientFormData.name.trim() || !clientFormData.phone.trim()) {
      setFormError('Full Name and Phone are required.');
      return;
    }
    if (addInitialMembership && !editingClient) {
      if (!subFormData.package_id || !subFormData.price) {
        setFormError('Please select a package and confirm the price for the initial membership.');
        return;
      }
    }

    setSubmitting(true);
    try {
      let clientId, clientCode;

      if (editingClient) {
        const res = await clientsApi.update({
          id: editingClient.id,
          name: clientFormData.name,
          phone: clientFormData.phone,
          date_of_birth: clientFormData.birth_date || null,
          height_cm: parseFloat(clientFormData.height_cm) || 0,
          weight_kg: parseFloat(clientFormData.weight_kg) || 0,
          area: clientFormData.area || null,
          other_sports: clientFormData.other_sports || null,
          injuries: clientFormData.injuries || null,
          has_conditions: clientFormData.has_conditions ? 1 : 0,
          medical_details: clientFormData.medical_details || null,
          notes: clientFormData.notes || null,
        });
        if (res.error) { setFormError(res.error); return; }
        await fetchClients();
        if (typeof fetchStats === 'function') {
          await fetchStats();
        }
        window.dispatchEvent(new Event('dashboard-refresh'));
        setIsFormModalOpen(false);
        return;
      }

      // Create new client
      const createRes = await clientsApi.create({
        name: clientFormData.name,
        phone: clientFormData.phone,
        birth_date: clientFormData.birth_date || null,
        height_cm: parseFloat(clientFormData.height_cm) || 0,
        weight_kg: parseFloat(clientFormData.weight_kg) || 0,
        area: clientFormData.area || null,
        other_sports: clientFormData.other_sports || null,
        injuries: clientFormData.injuries || null,
        has_conditions: clientFormData.has_conditions ? 1 : 0,
        medical_details: clientFormData.medical_details || null,
        notes: clientFormData.notes || null,
      });

      if (createRes.error) { setFormError(createRes.error); return; }
      clientId = createRes.id;
      clientCode = createRes.client_code;

      // Optional initial membership
      if (addInitialMembership && subFormData.package_id) {
        const pkg = packages.find(p => p.id.toString() === subFormData.package_id);
        const cleanPrice = Number(parseFloat(subFormData.price || 0).toFixed(2));
        const cleanPaid = Number(parseFloat(subFormData.paid_amount !== '' && subFormData.paid_amount !== undefined ? subFormData.paid_amount : cleanPrice).toFixed(2));
        const planPrice = Math.max(0, cleanPrice);
        const paidAmount = Math.max(0, cleanPaid);
        const remainingAmount = Math.max(0, Number((planPrice - paidAmount).toFixed(2)));

        const subRes = await subscriptionsApi.create({
          client_id: clientId,
          package_id: parseInt(subFormData.package_id, 10),
          plan_id: parseInt(subFormData.package_id, 10),
          start_date: subFormData.start_date,
          price: planPrice,
          planPrice: planPrice,
          paid_amount: paidAmount,
          paidAmount: paidAmount,
          remaining_amount: remainingAmount,
          remainingAmount: remainingAmount,
          note: subFormData.note,
        });

        if (subRes.error) {
          setFormError(`Client created but subscription failed: ${subRes.error}`);
          return;
        }

        // Auto-print receipt if requested
        if (printAfter) {
          printApi.receipt({
            payment_id: subRes.subscription_id || clientId,
            client_name: clientFormData.name,
            client_phone: clientFormData.phone,
            client_age: calcAge(clientFormData.birth_date),
            client_weight: clientFormData.weight_kg,
            client_area: clientFormData.area || '',
            client_code: clientCode,
            package_name: pkg ? pkg.title : 'Subscription',
            amount: planPrice,
            price: planPrice,
            planPrice: planPrice,
            paid_amount: paidAmount,
            paidAmount: paidAmount,
            remaining_amount: remainingAmount,
            remainingAmount: remainingAmount,
            start_date: subFormData.start_date,
            end_date: subRes.end_date || endDatePreview || '',
            payment_date: subFormData.start_date,
          });
        }
      }

      // Immediately re-fetch full client list and refreshed stats BEFORE closing modal
      await fetchClients();
      if (typeof fetchStats === 'function') {
        await fetchStats();
      }
      window.dispatchEvent(new Event('dashboard-refresh'));
      setIsFormModalOpen(false);

      const createdClientData = {
        id: clientId,
        name: clientFormData.name,
        phone: clientFormData.phone,
        client_code: clientCode,
        end_date: addInitialMembership ? endDatePreview : null,
        created_at: new Date().toISOString(),
      };
      const effectiveStatus = getClientEffectiveStatus(createdClientData);
      setNewlyCreatedClient({
        ...createdClientData,
        status: effectiveStatus,
        sub_status: effectiveStatus.toLowerCase(),
      });
    } finally {
      setSubmitting(false);
    }
  };

  // ── delete ─────────────────────────────────────────────────────────────────
  const handleDelete = async (e, id) => {
    e.stopPropagation();
    if (!isOwner) return;
    if (!confirmDeleteClient()) return;
    const res = await clientsApi.delete({ id, userRole: user.role });
    if (res.success) {
      await fetchClients();
      if (typeof fetchStats === 'function') {
        await fetchStats();
      }
      window.dispatchEvent(new Event('dashboard-refresh'));
    } else {
      alert(res.error || 'Failed to delete client');
    }
  };

  // ──────────────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-6">
      {/* Post-create WhatsApp welcome banner */}
      {newlyCreatedClient && (
        <div className={`flex items-center justify-between p-4 border rounded-xl text-sm ${
          newlyCreatedClient.status === 'EXPIRED'
            ? 'bg-rose-500/10 border-rose-500/30'
            : 'bg-emerald-500/10 border-emerald-500/30'
        }`}>
          <div className={`flex items-center gap-2 ${
            newlyCreatedClient.status === 'EXPIRED' ? 'text-rose-400' : 'text-emerald-400'
          }`}>
            <MessageCircle className="w-4 h-4 flex-shrink-0" />
            <span>
              <span className="font-bold">{newlyCreatedClient.name}</span> was added successfully.
            </span>
          </div>
          <div className="flex items-center gap-2">
            {newlyCreatedClient.phone && (
              <button
                onClick={() => openClientWhatsApp({
                  client: newlyCreatedClient,
                  contextOverride: newlyCreatedClient.status === 'EXPIRED' ? 'EXPIRED' : 'WELCOME',
                })}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-white text-xs font-bold rounded-lg transition-colors ${
                  newlyCreatedClient.status === 'EXPIRED'
                    ? 'bg-rose-500 hover:bg-rose-600'
                    : 'bg-[#25D366] hover:bg-[#1da854]'
                }`}
              >
                <MessageCircle className="w-3.5 h-3.5" />
                {newlyCreatedClient.status === 'EXPIRED'
                  ? 'Send Expired Notice via WhatsApp'
                  : 'Send Welcome Message via WhatsApp'}
              </button>
            )}
            <button
              onClick={() => setNewlyCreatedClient(null)}
              className="p-1 text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
      {/* Page header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-black font-display text-white uppercase tracking-wider">Clients</h1>
          <p className="text-slate-400 mt-1 uppercase tracking-widest text-xs font-bold">Total registered athletes: {totalCount}</p>
        </div>
        <button
          onClick={() => openFormModal()}
          className="flex items-center px-5 py-2.5 bg-[#CCFF00] hover:bg-[#b8e600] active:scale-95 text-black rounded-xl transition-all font-black uppercase tracking-wider text-sm"
        >
          <Plus className="w-5 h-5 mr-1" /> Add Client
        </button>
      </div>

      {/* KPI Cards Grid */}
      <KpiFilterTabs
        isOwner={isOwner}
        canViewFinancials={canViewFinancials}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        totalCount={totalCount}
        activeCount={activeCount}
        frozenCount={frozenCount}
        expiredCount={expiredCount}
        debtCount={debtCount}
        totalDebt={totalDebt}
        birthdaysCount={birthdaysCount}
      />

      {/* Table card */}
      <ClientsTable
        isOwner={isOwner}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        displayedClients={displayedClients}
        totalCount={totalCount}
        loading={loading}
        onOpenClient={handleOpenClient}
        onEditClient={(client) => openFormModal(client)}
        onDeleteClient={handleDelete}
        onSettleDebt={(client) => setClientToSettle(client)}
      />

      {/* ═══════════════════ ADD CLIENT MODAL ═══════════════════ */}
      <AddClientModal
        isOpen={isFormModalOpen && !editingClient}
        onClose={() => setIsFormModalOpen(false)}
        clientFormData={clientFormData}
        setClientFormData={setClientFormData}
        addInitialMembership={addInitialMembership}
        setAddInitialMembership={setAddInitialMembership}
        subFormData={subFormData}
        setSubFormData={setSubFormData}
        packages={packages}
        handlePackageSelect={handlePackageSelect}
        endDatePreview={endDatePreview}
        formError={formError}
        submitting={submitting}
        onSubmit={handleClientSubmit}
      />

      {/* ═══════════════════ EDIT CLIENT MODAL ═══════════════════ */}
      <EditClientModal
        isOpen={isFormModalOpen && !!editingClient}
        onClose={() => setIsFormModalOpen(false)}
        clientFormData={clientFormData}
        setClientFormData={setClientFormData}
        formError={formError}
        submitting={submitting}
        onSubmit={handleClientSubmit}
      />

      {/* ═══════════════════ QUICK SETTLE DEBT MODAL ═══════════════════ */}
      {clientToSettle && (
        <SettleDebtModal
          client={clientToSettle}
          onClose={() => setClientToSettle(null)}
          onSettled={handleDebtSettled}
        />
      )}

    </div>
  );
};

export default Clients;
