import React, { useEffect, useState, useCallback } from 'react';
import { licenseApi, backupApi } from '../services/api';
import { ActivationScreen, LicenseLockScreen } from './LicenseLockScreen';

function isValidLicenseStatus(payload) {
  return Boolean(payload && typeof payload === 'object' && typeof payload.state === 'string');
}

export function AppGate({ children }) {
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
      setAuthError('Enter your license email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await licenseApi.activate({
        email: email.trim(),
        password,
        confirmTransfer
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
          activeDeviceLabel: res.activeDeviceLabel || 'Another PC',
          lastHeartbeatAt: res.lastHeartbeatAt || null,
          transfersUsed: res.transfersUsed ?? 0,
          maxTransfers: res.maxTransfers ?? 2,
          remainingTransfers: res.remainingTransfers ?? 0
        });
        return;
      }

      setTransferPrompt(null);
      if (res?.code === 'TRANSFER_LIMIT_REACHED') {
        setAuthError(res.error || 'Monthly self-transfer limit reached (max 2 transfers per 30 days). Contact support.');
      } else if (res?.offline || res?.code === 'OFFLINE') {
        setAuthError(res.error || 'Internet connection is required to activate this PC.');
      } else if (res?.code === 'INVALID_CREDENTIALS') {
        setAuthError(res.error || 'Invalid license email or password.');
      } else {
        setAuthError(res?.error || 'Activation failed. Please verify your license details.');
      }
    } catch (err) {
      setAuthError(err?.message || 'Activation failed.');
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
        setSyncFeedback('Still offline. Connect to the internet and try again.');
      } else if (res?.error) {
        setSyncFeedback(res.error);
      } else if (res?.ok) {
        setSyncFeedback('License status refreshed.');
      }
    } catch (err) {
      setSyncFeedback(err?.message || 'Unable to reach license server.');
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
        setExportFeedback({ type: 'info', text: 'Backup export canceled.' });
      } else if (res?.success) {
        setExportFeedback({ type: 'success', text: `Full backup exported to ${res.fileName || res.filePath || 'ZIP archive'}.` });
      } else {
        setExportFeedback({ type: 'error', text: res?.error || 'Backup export failed.' });
      }
    } catch (err) {
      setExportFeedback({ type: 'error', text: err?.message || 'Backup export failed.' });
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#111111] text-slate-200 flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <div className="w-7 h-7 border-2 border-[#a3e635] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs uppercase tracking-widest text-slate-400">Verifying license...</p>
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
