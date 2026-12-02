import { useState } from 'react';
import { clientsApi, subscriptionsApi, printApi, bodyProgressApi } from '../../../services/api';
import { getTodayStr } from '../../../utils/dateFormat';
import { calcAge } from '../utils/profileCalculations';

export function useProfileMutations({
  client,
  isOwner,
  userRole,
  fetchClient,
  setShowSubModal,
  setSelectedSubToEdit,
  setToastMessage,
  navigate,
}) {
  const [showEditModal, setShowEditModal] = useState(false);
  const [isDebtModalOpen, setIsDebtModalOpen] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [purgeFinancials, setPurgeFinancials] = useState(false);
  const [deletingClient, setDeletingClient] = useState(false);

  const handleConfirmDeleteClient = async () => {
    if (!isOwner || !client) return;
    setDeletingClient(true);
    try {
      const res = await clientsApi.delete({
        clientId: client.id,
        id: client.id,
        userRole,
        purgeFinancials,
      });
      if (res?.success) {
        setShowDeleteModal(false);
        window.dispatchEvent(new Event('dashboard-refresh'));
        navigate('/clients');
      } else {
        alert(res?.error || 'Failed to delete client');
      }
    } catch (err) {
      alert(err.message || 'Failed to delete client');
    } finally {
      setDeletingClient(false);
    }
  };

  const handleSaveClient = async (payload) => {
    const res = await clientsApi.update(payload);
    if (!res.error) {
      setShowEditModal(false);
      await fetchClient();
      window.dispatchEvent(new Event('dashboard-refresh'));
    }
    return res;
  };

  const handleSaveSubscription = async ({
    payload,
    isRenew,
    withPrint,
    pkg,
    planPrice,
    paidAmount,
    remainingAmount,
    computedEndDate,
    formStartDate,
    currentWeight,
  }) => {
    const fn = isRenew ? subscriptionsApi.renew : subscriptionsApi.create;
    const res = await fn(payload);
    if (res.error) return res;

    if (currentWeight !== null && currentWeight !== undefined && Number(currentWeight) > 0) {
      await bodyProgressApi.add({
        client_id: client.id,
        weight_kg: Number(currentWeight),
        recorded_at: getTodayStr(),
        notes: 'Recorded on renewal',
      });
    }

    if (withPrint) {
      printApi.receipt({
        payment_id: res.subscription_id || client.id,
        client_name: client.name,
        client_phone: client.phone,
        client_age: calcAge(client.date_of_birth) ? String(calcAge(client.date_of_birth)) : '',
        client_weight: (currentWeight !== null && currentWeight !== undefined && Number(currentWeight) > 0)
          ? Number(currentWeight)
          : (client.weight_kg || ''),
        client_area: client.area || '',
        client_code: client.client_code || '',
        package_name: pkg ? pkg.title : 'Subscription',
        amount: paidAmount,
        paid_amount: paidAmount,
        paidAmount,
        price: planPrice,
        planPrice,
        remaining_amount: remainingAmount,
        remainingAmount,
        start_date: res.start_date || formStartDate,
        end_date: res.end_date || computedEndDate || '',
        payment_date: new Date().toISOString().split('T')[0],
      });
    }

    if (typeof setShowSubModal === 'function') {
      setShowSubModal(false);
    }
    window.dispatchEvent(new Event('dashboard-refresh'));
    await fetchClient();
    return res;
  };

  const handleSaveEditedSub = async (payload) => {
    const res = await subscriptionsApi.update(payload);
    if (!res?.error) {
      if (typeof setSelectedSubToEdit === 'function') {
        setSelectedSubToEdit(null);
      }
      await fetchClient();
      window.dispatchEvent(new Event('dashboard-refresh'));
      if (typeof setToastMessage === 'function') {
        setToastMessage('Subscription updated and financial balance refreshed.');
      }
    }
    return res;
  };

  const handleDebtSettled = async () => {
    setIsDebtModalOpen(false);
    await fetchClient();
    window.dispatchEvent(new Event('dashboard-refresh'));
    if (typeof setToastMessage === 'function') {
      setToastMessage('Balance settled successfully and ledger updated.');
    }
  };

  return {
    showEditModal,
    setShowEditModal,
    isDebtModalOpen,
    setIsDebtModalOpen,
    showDeleteModal,
    setShowDeleteModal,
    purgeFinancials,
    setPurgeFinancials,
    deletingClient,
    handleConfirmDeleteClient,
    handleSaveClient,
    handleSaveSubscription,
    handleSaveEditedSub,
    handleDebtSettled,
  };
}
