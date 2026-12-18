import React, { useEffect, useState, useCallback } from 'react';
import { licenseApi, backupApi } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { ActivationScreen, LicenseLockScreen } from './LicenseLockScreen';

function isValidLicenseStatus(payload) {
  return Boolean(payload && typeof payload === 'object' && typeof payload.state === 'string');
}

export function AppGate({ children }) {
  const { t } = useLanguage();
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [transferPrompt, setTransferPrompt] = useState(null);
  const [authError, setAuthError] = useState('');

  const [syncing, setSyncing] = useState(false);
  const [syncFeedback, setSyncFeedback] = useState('');

  const [exporting, setExporting] = useState(false);
  const [exportFeedback, setExportFeedback] = useState(null);

  const loadStatus = useCallback(async () => {
    try {
      if (!licenseApi || typeof licenseApi.getStatus !== 'function') {
        setStatus({ state: 'ACTIVE', allowAppAccess: true });
        return;
      }
      const res = await licenseApi.getStatus();
      setStatus(isValidLicenseStatus(res) ? res : { state: 'ACTIVE', allowAppAccess: true });
    } catch {
      setStatus({ state: 'ACTIVE', allowAppAccess: true });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    loadStatus();

    const unsubscribe = typeof licenseApi?.onStatusChanged === 'function'
      ? licenseApi.onStatusChanged((nextStatus) => {
          if (active && isValidLicenseStatus(nextStatus)) {
            setStatus(nextStatus);
            setLoading(false);
          }
        })
      : null;

    return () => {
      active = false;
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, [loadStatus]);

  const handleActivate = async (e, confirmTransfer = false) => {
    if (e && e.preventDefault) e.preventDefault();
    setAuthError('');
    if (!email.trim() || !password) {
      setAuthError(t('auth.gate.errCredentialsRequired'));
      return;
    }

    setSubmitting(true);
    try {
      const res = await licenseApi.activate({
        email: email.trim(),
        password,
        confirmTransfer,
      });

      if (res && res.success) {
        setTransferPrompt(null);
        setPassword('');
        if (isValidLicenseStatus(res.status)) {
          setStatus(res.status);
        } else {
          await loadStatus();
        }
        return;
      }

      if (res?.code === 'TRANSFER_REQUIRED') {
        setTransferPrompt({
          activeDeviceLabel: res.activeDeviceLabel || t('auth.gate.transferAnotherPc'),
          lastHeartbeatAt: res.lastHeartbeatAt || null,
          transfersUsed: res.transfersUsed ?? 0,
          maxTransfers: res.maxTransfers ?? 2,
          remainingTransfers: res.remainingTransfers ?? 0,
        });
        return;
      }

      setTransferPrompt(null);
      if (res?.code === 'TRANSFER_LIMIT_REACHED') {
        setAuthError(res.error || t('auth.gate.errTransferLimit'));
      } else if (res?.offline || res?.code === 'OFFLINE') {
        setAuthError(res.error || t('auth.gate.errOffline'));
      } else if (res?.code === 'INVALID_CREDENTIALS') {
        setAuthError(res.error || t('auth.gate.errInvalidCredentials'));
      } else {
        setAuthError(res?.error || t('auth.gate.errActivationFailed'));
      }
    } catch (err) {
      setAuthError(err?.message || t('auth.gate.errActivationFailed'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSyncOnline = async () => {
    setSyncing(true);
    setSyncFeedback('');
    try {
      const res = await licenseApi.heartbeat({ force: true, reason: 'manual_gate_sync' });
      if (res && isValidLicenseStatus(res.status)) {
        setStatus(res.status);
      } else {
        await loadStatus();
      }
      if (res?.offline) {
        setSyncFeedback(t('auth.gate.errSyncOffline'));
      } else if (res?.error) {
        setSyncFeedback(res.error);
      } else if (res?.ok) {
        setSyncFeedback(t('auth.gate.syncRefreshed'));
      }
    } catch (err) {
      setSyncFeedback(err?.message || t('auth.gate.errSyncUnreachable'));
    } finally {
      setSyncing(false);
    }
  };

  const handleExportBackup = async () => {
    setExporting(true);
    setExportFeedback(null);
    try {
      const res = await backupApi.exportFull({ userRole: 'owner' });
      if (res?.canceled) {
        setExportFeedback({ type: 'info', text: t('auth.gate.backupCanceled') });
      } else if (res?.success) {
        const target = res.fileName || res.filePath || t('auth.gate.backupFallbackTarget');
        setExportFeedback({ type: 'success', text: t('auth.gate.backupSuccess', { target }) });
      } else {
        setExportFeedback({ type: 'error', text: res?.error || t('auth.gate.backupFailed') });
      }
    } catch (err) {
      setExportFeedback({ type: 'error', text: err?.message || t('auth.gate.backupFailed') });
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#111111] text-white flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <div className="w-7 h-7 border-2 border-[#CCFF00] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs uppercase tracking-widest text-[#868989]">{t('auth.gate.verifyingLicense')}</p>
        </div>
      </div>
    );
  }

  if (status?.allowAppAccess) {
    return <>{children}</>;
  }

  const state = status?.state || 'NO_LICENSE';
  if (state === 'NO_LICENSE' || state === 'INVALID_SIGNATURE') {
    return (
      <ActivationScreen
        state={state}
        email={email}
        setEmail={setEmail}
        password={password}
        setPassword={setPassword}
        submitting={submitting}
        transferPrompt={transferPrompt}
        setTransferPrompt={setTransferPrompt}
        authError={authError}
        onActivate={handleActivate}
      />
    );
  }

  return (
    <LicenseLockScreen
      state={state}
      syncing={syncing}
      syncFeedback={syncFeedback}
      exporting={exporting}
      exportFeedback={exportFeedback}
      onSyncOnline={handleSyncOnline}
      onExportBackup={handleExportBackup}
    />
  );
}

export default AppGate;
