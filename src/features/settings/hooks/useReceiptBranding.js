import { useState } from 'react';
import { settingsApi } from '../../../services/api';

const DEFAULT_BRANDING = {
  gymName: '',
  effectiveGymName: 'Gym Pro',
  gymContact: '',
  paperSize: '80mm',
  logoFilename: '',
  logoDataUri: ''
};

export function useReceiptBranding({ isOwner }) {
  const [branding, setBranding] = useState(DEFAULT_BRANDING);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [logoBusy, setLogoBusy] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const applyServerBranding = (res) => {
    setBranding({
      gymName: res.gymName ?? '',
      effectiveGymName: res.effectiveGymName || res.gymName || 'Gym Pro',
      gymContact: res.gymContact ?? '',
      paperSize: res.paperSize || '80mm',
      logoFilename: res.logoFilename || '',
      logoDataUri: res.logoDataUri || ''
    });
  };

  const fetchReceiptBranding = async () => {
    if (!isOwner) return;
    setLoading(true);
    try {
      const res = await settingsApi.getReceiptBranding();
      if (res && res.success) {
        applyServerBranding(res);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSaveReceiptBranding = async () => {
    if (!isOwner) return;
    setSaving(true);
    setMsg({ type: '', text: '' });
    try {
      const res = await settingsApi.saveReceiptBranding({
        gymName: branding.gymName,
        gymContact: branding.gymContact,
        paperSize: branding.paperSize
      });
      if (res && res.success) {
        applyServerBranding(res);
        setMsg({ type: 'success', text: 'Receipt branding & paper size saved.' });
      } else {
        setMsg({ type: 'error', text: res?.error || 'Failed to save receipt branding.' });
      }
    } catch (err) {
      setMsg({ type: 'error', text: err?.message || 'Failed to save receipt branding.' });
    } finally {
      setSaving(false);
    }
  };

  const handleUploadLogo = async () => {
    if (!isOwner) return;
    setLogoBusy(true);
    setMsg({ type: '', text: '' });
    try {
      const res = await settingsApi.uploadReceiptLogo();
      if (res?.canceled) return;
      if (res && res.success) {
        applyServerBranding(res);
        setMsg({ type: 'success', text: 'Receipt logo uploaded.' });
      } else {
        setMsg({ type: 'error', text: res?.error || 'Failed to upload logo.' });
      }
    } catch (err) {
      setMsg({ type: 'error', text: err?.message || 'Failed to upload logo.' });
    } finally {
      setLogoBusy(false);
    }
  };

  const handleRemoveLogo = async () => {
    if (!isOwner) return;
    setLogoBusy(true);
    setMsg({ type: '', text: '' });
    try {
      const res = await settingsApi.removeReceiptLogo();
      if (res && res.success) {
        applyServerBranding(res);
        setMsg({ type: 'success', text: 'Receipt logo removed.' });
      } else {
        setMsg({ type: 'error', text: res?.error || 'Failed to remove logo.' });
      }
    } catch (err) {
      setMsg({ type: 'error', text: err?.message || 'Failed to remove logo.' });
    } finally {
      setLogoBusy(false);
    }
  };

  return {
    branding,
    setBranding,
    loading,
    saving,
    logoBusy,
    msg,
    fetchReceiptBranding,
    handleSaveReceiptBranding,
    handleUploadLogo,
    handleRemoveLogo
  };
}
