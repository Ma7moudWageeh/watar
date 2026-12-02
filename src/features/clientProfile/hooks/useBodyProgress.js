import { useState } from 'react';
import { bodyProgressApi } from '../../../services/api';

export function useBodyProgress({ fetchClient, setToastMessage }) {
  const [showWeightModal, setShowWeightModal] = useState(false);

  const handleSaveWeight = async (entry) => {
    const res = await bodyProgressApi.add(entry);
    if (res?.error) {
      throw new Error(res.error);
    }
    if (typeof fetchClient === 'function') {
      await fetchClient();
    }
    window.dispatchEvent(new Event('dashboard-refresh'));
    if (typeof setToastMessage === 'function') {
      setToastMessage('Weight entry saved successfully.');
    }
    return res;
  };

  const handleDeleteBodyProgress = async (id) => {
    if (!window.confirm('Delete this entry?')) return;
    await bodyProgressApi.delete({ id });
    if (typeof fetchClient === 'function') {
      await fetchClient();
    }
  };

  return {
    showWeightModal,
    setShowWeightModal,
    handleSaveWeight,
    handleDeleteBodyProgress,
  };
}
