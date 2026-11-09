import { useState } from 'react';
import { backupApi } from '../../../services/api';
import { validateFactoryResetPhrase } from '../utils/settingsCalculations';

export function useBackup({ user, isOwner, fetchPackages }) {
  const [backupMsg, setBackupMsg] = useState({ type: '', text: '' });
  const [isRestoreConfirmOpen, setIsRestoreConfirmOpen] = useState(false);
  const [isExportingBackup, setIsExportingBackup] = useState(false);
  const [isRestoringBackup, setIsRestoringBackup] = useState(false);
  const [autoBackupData, setAutoBackupData] = useState({ latestBackup: null, backups: [] });
  const [backupFolderPath, setBackupFolderPath] = useState('');
  const [isOpeningFolder, setIsOpeningFolder] = useState(false);
  const [isFactoryResetOpen, setIsFactoryResetOpen] = useState(false);
  const [factoryResetPhrase, setFactoryResetPhrase] = useState('');
  const [factoryResetError, setFactoryResetError] = useState('');
  const [factoryResetLoading, setFactoryResetLoading] = useState(false);

  const fetchAutoBackups = async () => {
    try {
      if (backupApi.getAutoBackupsList) {
        const res = await backupApi.getAutoBackupsList();
        if (res?.success) {
          setAutoBackupData({
            latestBackup: res.latestBackup,
            backups: res.backups || [],
          });
        }
      }
      if (backupApi.getBackupPath) {
        const pathRes = await backupApi.getBackupPath();
        if (pathRes?.success) {
          setBackupFolderPath(pathRes.path);
        }
      }
    } catch (e) {
      console.warn('Failed to load auto backups list:', e);
    }
  };

  const handleOpenBackupFolder = async () => {
    setIsOpeningFolder(true);
    try {
      if (backupApi.openBackupFolder) {
        await backupApi.openBackupFolder();
      }
    } catch (e) {
      console.error('Failed to open backup folder:', e);
    } finally {
      setIsOpeningFolder(false);
    }
  };

  const handleExportFullBackup = async () => {
    if (!isOwner) return;
    setBackupMsg({ type: '', text: '' });
    setIsExportingBackup(true);
    try {
      const exportFn = backupApi.exportFull || backupApi.create;
      const result = await exportFn({ userRole: user?.role });
      if (result?.canceled) return;
      if (result?.error) {
        setBackupMsg({ type: 'error', text: result.error });
      } else {
        const sizeInfo = result.sizeMB ? ` (${result.sizeMB} MB)` : '';
        setBackupMsg({
          type: 'success',
          text: `Full backup package exported successfully! Saved to: ${result.filePath}${sizeInfo}`,
        });
        fetchAutoBackups();
      }
    } catch (err) {
      setBackupMsg({ type: 'error', text: err.message || 'Failed to export backup.' });
    } finally {
      setIsExportingBackup(false);
    }
  };

  const handleRestoreFullBackup = async () => {
    if (!isOwner) return;
    setIsRestoreConfirmOpen(false);
    setBackupMsg({ type: '', text: '' });
    setIsRestoringBackup(true);
    try {
      const restoreFn = backupApi.restoreFull || backupApi.restore;
      const result = await restoreFn({ userRole: user?.role });
      if (result?.canceled) return;
      if (result?.error) {
        setBackupMsg({ type: 'error', text: result.error });
      } else {
        setBackupMsg({
          type: 'success',
          text: result.message || 'Backup restored successfully! Application is restarting...',
        });
      }
    } catch (err) {
      setBackupMsg({ type: 'error', text: err.message || 'Failed to restore backup.' });
    } finally {
      setIsRestoringBackup(false);
    }
  };

  const handleExportClientsCsv = async () => {
    if (!isOwner) return;
    setBackupMsg({ type: '', text: '' });
    const result = await backupApi.exportClientsCsv({ userRole: user?.role });
    if (result.canceled) return;
    if (result.error) {
      setBackupMsg({ type: 'error', text: result.error });
    } else {
      setBackupMsg({ type: 'success', text: `Clients CSV exported to: ${result.filePath}` });
    }
  };

  const handleExportFinancialsCsv = async () => {
    if (!isOwner) return;
    setBackupMsg({ type: '', text: '' });
    const result = await backupApi.exportFinancialsCsv({ userRole: user?.role });
    if (result.canceled) return;
    if (result.error) {
      setBackupMsg({ type: 'error', text: result.error });
    } else {
      setBackupMsg({ type: 'success', text: `Financials CSV exported to: ${result.filePath}` });
    }
  };

  const handleExportJson = async () => {
    if (!isOwner) return;
    setBackupMsg({ type: '', text: '' });
    const result = await backupApi.exportJson({ userRole: user?.role });
    if (result.canceled) return;
    if (result.error) {
      setBackupMsg({ type: 'error', text: result.error });
    } else {
      setBackupMsg({ type: 'success', text: `JSON exported to: ${result.filePath}` });
    }
  };

  const handleImportJson = async () => {
    if (!isOwner) return;
    if (!window.confirm('Importing JSON will upsert records into the current database. Continue?')) return;
    setBackupMsg({ type: '', text: '' });
    const result = await backupApi.importJson({ userRole: user?.role });
    if (result.canceled) return;
    if (result.error) {
      setBackupMsg({ type: 'error', text: result.error });
    } else {
      const c = result.counts || {};
      setBackupMsg({
        type: 'success',
        text: `Import complete -- clients:${c.clients || 0}, subscriptions:${c.subscriptions || 0}, payments:${c.payments || 0}`,
      });
      fetchPackages();
    }
  };

  const handleFactoryReset = async () => {
    if (!isOwner) return;
    setFactoryResetError('');
    const phraseErr = validateFactoryResetPhrase(factoryResetPhrase);
    if (phraseErr) {
      setFactoryResetError(phraseErr);
      return;
    }
    setFactoryResetLoading(true);
    const result = await backupApi.factoryReset({
      userRole: user?.role,
      confirmationPhrase: factoryResetPhrase,
    });
    setFactoryResetLoading(false);
    if (result.error) {
      setFactoryResetError(result.error);
      return;
    }
    setIsFactoryResetOpen(false);
    setFactoryResetPhrase('');
    setBackupMsg({ type: 'success', text: result.message || 'Application data reset successfully.' });
    fetchPackages();
  };

  return {
    backupMsg,
    setBackupMsg,
    isRestoreConfirmOpen,
    setIsRestoreConfirmOpen,
    isExportingBackup,
    setIsExportingBackup,
    isRestoringBackup,
    setIsRestoringBackup,
    autoBackupData,
    setAutoBackupData,
    backupFolderPath,
    setBackupFolderPath,
    isOpeningFolder,
    setIsOpeningFolder,
    isFactoryResetOpen,
    setIsFactoryResetOpen,
    factoryResetPhrase,
    setFactoryResetPhrase,
    factoryResetError,
    setFactoryResetError,
    factoryResetLoading,
    setFactoryResetLoading,
    fetchAutoBackups,
    handleOpenBackupFolder,
    handleExportFullBackup,
    handleRestoreFullBackup,
    handleExportClientsCsv,
    handleExportFinancialsCsv,
    handleExportJson,
    handleImportJson,
    handleFactoryReset,
  };
}
