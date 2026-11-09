import { useState } from 'react';
import { subscriptionsApi, printApi } from '../../../services/api';
import { calcAge } from '../utils/profileCalculations';

export function useSubscriptionActions({
  client,
  fetchClient,
  canDeleteSub,
  userRole,
  setToastMessage,
}) {
  const [showSubModal, setShowSubModal] = useState(false);
  const [showFreezeModal, setShowFreezeModal] = useState(false);
  const [freezeReason, setFreezeReason] = useState('');
  const [freezeMode, setFreezeMode] = useState('timed');
  const [freezeDays, setFreezeDays] = useState('7');
  const [freezeError, setFreezeError] = useState('');
  const [freezing, setFreezing] = useState(false);

  const [selectedSubToEdit, setSelectedSubToEdit] = useState(null);
  const [selectedSubToVoid, setSelectedSubToVoid] = useState(null);
  const [voidingSub, setVoidingSub] = useState(false);

  const handleFreeze = async () => {
    setFreezeError('');
    if (freezeMode === 'timed') {
      const days = parseInt(freezeDays, 10);
      if (!days || days < 1) {
        setFreezeError('Enter a valid number of freeze days.');
        return;
      }
    }
    setFreezing(true);
    const res = await subscriptionsApi.freeze({
      subscription_id: client?.activeSubscription?.id,
      clientId: client?.id,
      reason: freezeReason,
      mode: freezeMode,
      freeze_days: freezeMode === 'timed' ? parseInt(freezeDays, 10) : undefined,
    });
    setFreezing(false);
    if (res.error) {
      setFreezeError(res.error);
      return;
    }
    setShowFreezeModal(false);
    window.dispatchEvent(new Event('dashboard-refresh'));
    fetchClient();
  };

  const handleUnfreeze = async () => {
    const res = await subscriptionsApi.unfreeze({
      subscription_id: client?.activeSubscription?.id,
      clientId: client?.id,
    });
    if (res.error) {
      alert(res.error);
    } else {
      window.dispatchEvent(new Event('dashboard-refresh'));
      fetchClient();
    }
  };

  const handleOpenEditSub = (subscription) => {
    setSelectedSubToEdit(subscription);
  };

  const handleDeleteSub = (subscriptionId) => {
    if (!canDeleteSub) {
      alert('Unauthorized: Only gym owners can delete subscriptions');
      return;
    }
    const targetSub = typeof subscriptionId === 'object' && subscriptionId !== null
      ? subscriptionId
      : (client?.subscriptionHistory?.find(s => s.id === subscriptionId) || { id: subscriptionId });
    setSelectedSubToVoid(targetSub);
  };

  const handleConfirmVoidSubscription = async () => {
    if (!selectedSubToVoid || !client) return;
    if (!canDeleteSub) {
      alert('Unauthorized: Only gym owners can delete subscriptions');
      return;
    }
    setVoidingSub(true);
    try {
      const res = await subscriptionsApi.delete({
        clientId: client.id,
        subscriptionId: selectedSubToVoid.id,
        userRole,
      });
      if (res?.success) {
        setSelectedSubToVoid(null);
        await fetchClient();
        window.dispatchEvent(new Event('dashboard-refresh'));
        if (typeof setToastMessage === 'function') {
          setToastMessage('Subscription deleted and financial records updated.');
        }
      } else {
        alert(res?.error || 'Failed to delete subscription');
      }
    } catch (err) {
      alert(err.message || 'Failed to delete subscription');
    } finally {
      setVoidingSub(false);
    }
  };

  const handleReprintPayment = (payment) => {
    printApi.receipt({
      payment_id: payment.id,
      client_name: client.name,
      client_phone: client.phone,
      client_age: calcAge(client.date_of_birth) ? String(calcAge(client.date_of_birth)) : '',
      client_weight: client.weight_kg || '',
      client_area: client.area || '',
      client_code: client.client_code || '',
      package_name: payment.package_title || 'Subscription',
      amount: payment.amount,
      paid_amount: payment.amount,
      start_date: payment.sub_start_date || '',
      end_date: payment.sub_end_date || '',
      payment_date: payment.paid_at ? payment.paid_at.split(' ')[0] : '',
    });
  };

  return {
    showSubModal,
    setShowSubModal,
    showFreezeModal,
    setShowFreezeModal,
    freezeReason,
    setFreezeReason,
    freezeMode,
    setFreezeMode,
    freezeDays,
    setFreezeDays,
    freezeError,
    setFreezeError,
    freezing,
    selectedSubToEdit,
    setSelectedSubToEdit,
    selectedSubToVoid,
    setSelectedSubToVoid,
    voidingSub,
    handleFreeze,
    handleUnfreeze,
    handleOpenEditSub,
    handleDeleteSub,
    handleConfirmVoidSubscription,
    handleReprintPayment,
  };
}
