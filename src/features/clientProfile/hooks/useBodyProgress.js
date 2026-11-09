import { useState } from 'react';
import { bodyProgressApi } from '../../../services/api';

export function useBodyProgress({ fetchClient }) {
  const [showWeightModal, setShowWeightModal] = useState(false);

  const handleDeleteBodyProgress = async (id) => {
    if (!window.confirm('Delete this entry?')) return;
    await bodyProgressApi.delete({ id });
    if (typeof fetchClient === 'function') {
      fetchClient();
    }
  };

  return {
    showWeightModal,
    setShowWeightModal,
    handleDeleteBodyProgress,
  };
}
