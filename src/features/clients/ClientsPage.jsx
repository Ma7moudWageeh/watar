import React, { useContext, useMemo, useEffect } from 'react';
import { AuthContext } from '../../context/AuthContext';
import SettleDebtModal from '../../components/modals/SettleDebtModal';
import {
  calculateDebtCount,
  calculateTotalDebt,
  calculateBirthdaysCount,
  calculateKpiCounts,
  filterAndSortClientsList,
} from './utils/clientFilters';
import { useClientsList } from './hooks/useClientsList';
import { useClientFilters } from './hooks/useClientFilters';
import { useClientForm } from './hooks/useClientForm';
import { KpiFilterTabs } from './components/KpiFilterTabs';
import { ClientsTable } from './components/ClientsTable';
import { AddClientModal } from './components/AddClientModal';
import { EditClientModal } from './components/EditClientModal';
import { ClientWelcomeBanner } from './components/ClientWelcomeBanner';
import { ClientsHeader } from './components/ClientsHeader';

const ClientsPage = () => {
  const { user } = useContext(AuthContext);
  const isOwner = user?.role?.toLowerCase() === 'owner';
  const canViewFinancials = isOwner;

  const {
    activeTab, setActiveTab, searchQuery,
    handleSearchChange, handleOpenClient, restoreScroll,
  } = useClientFilters({ isOwner });

  const {
    clients, totalClients, statusCounts, packages,
    loading, fetchClients, fetchStats, handleDebtSettled,
  } = useClientsList(searchQuery);

  useEffect(() => {
    restoreScroll(loading, clients);
  }, [loading, clients, restoreScroll]);

  const {
    isFormModalOpen, setIsFormModalOpen, editingClient,
    clientFormData, setClientFormData, addInitialMembership, setAddInitialMembership,
    subFormData, setSubFormData, formError, submitting,
    newlyCreatedClient, setNewlyCreatedClient, clientToSettle, setClientToSettle,
    endDatePreview, openFormModal, handlePackageSelect, handleClientSubmit, handleDelete,
  } = useClientForm({ packages, fetchClients, fetchStats, isOwner, userRole: user?.role });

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

  return (
    <div className="space-y-6">
      {/* Post-create WhatsApp welcome banner */}
      <ClientWelcomeBanner client={newlyCreatedClient} onDismiss={() => setNewlyCreatedClient(null)} />

      {/* Page header */}
      <ClientsHeader totalCount={totalCount} onAddClient={() => openFormModal()} />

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

      {/* Add Client Modal */}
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

      {/* Edit Client Modal */}
      <EditClientModal
        isOpen={isFormModalOpen && !!editingClient}
        onClose={() => setIsFormModalOpen(false)}
        clientFormData={clientFormData}
        setClientFormData={setClientFormData}
        formError={formError}
        submitting={submitting}
        onSubmit={handleClientSubmit}
      />

      {/* Quick Settle Debt Modal */}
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

export default ClientsPage;
