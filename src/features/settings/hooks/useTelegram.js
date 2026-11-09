import { useState } from 'react';
import { backupApi, systemApi } from '../../../services/api';

export function useTelegram({ isOwner }) {
  const [telegramConfig, setTelegramConfig] = useState({
    chatId: '',
    enabled: false,
    verified: false,
    pendingSync: false,
    lastSentDate: null,
  });
  const [isTestingTelegram, setIsTestingTelegram] = useState(false);
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [isConfirmingCode, setIsConfirmingCode] = useState(false);
  const [isDisconnecting, setIsDisconnecting] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [telegramMsg, setTelegramMsg] = useState({ type: '', text: '' });

  const fetchTelegramConfig = async () => {
    try {
      if (backupApi.getTelegramConfig) {
        const res = await backupApi.getTelegramConfig();
        if (res?.success) {
          setTelegramConfig({
            chatId: res.chatId || '',
            enabled: !!res.enabled,
            verified: !!res.verified,
            pendingSync: !!res.pendingSync,
            lastSentDate: res.lastSentDate || null,
          });
        }
      }
    } catch (e) {
      console.warn('Failed to load Telegram config:', e);
    }
  };

  const handleOpenOfficialBot = async () => {
    try {
      if (systemApi.openExternal) {
        await systemApi.openExternal('https://t.me/AlphaSupportingBot');
      } else {
        window.open('https://t.me/AlphaSupportingBot', '_blank');
      }
    } catch (e) {
      console.error('Failed to open official Telegram bot:', e);
    }
  };

  const handleSendVerificationCode = async () => {
    if (!isOwner) return;
    if (!telegramConfig.chatId?.trim()) {
      setTelegramMsg({ type: 'error', text: 'Please enter your Account Link Code (Chat ID) first.' });
      return;
    }
    setIsSendingCode(true);
    setTelegramMsg({ type: '', text: '' });
    try {
      const res = await backupApi.sendVerificationCode(telegramConfig.chatId.trim());
      if (res?.success) {
        setOtpSent(true);
        setTelegramMsg({ type: 'success', text: 'A 6-digit code was sent to your Telegram. Enter it below:' });
      } else {
        setTelegramMsg({ type: 'error', text: res?.error || 'Failed to dispatch verification code.' });
      }
    } catch (err) {
      setTelegramMsg({ type: 'error', text: err.message || 'An error occurred while sending verification code.' });
    } finally {
      setIsSendingCode(false);
    }
  };

  const handleConfirmVerificationCode = async () => {
    if (!isOwner) return;
    if (!otpCode?.trim() || otpCode.trim().length !== 6) {
      setTelegramMsg({ type: 'error', text: 'Please enter the 6-digit verification code.' });
      return;
    }
    setIsConfirmingCode(true);
    setTelegramMsg({ type: '', text: '' });
    try {
      const res = await backupApi.confirmVerificationCode(otpCode.trim());
      if (res?.success) {
        setTelegramConfig((prev) => ({
          ...prev,
          verified: true,
          enabled: true,
          chatId: res.chatId || prev.chatId,
        }));
        setOtpSent(false);
        setOtpCode('');
        setTelegramMsg({ type: 'success', text: 'Telegram account verified successfully!' });
        setTimeout(() => setTelegramMsg({ type: '', text: '' }), 5000);
      } else {
        setTelegramMsg({ type: 'error', text: res?.error || 'Invalid or expired verification code.' });
      }
    } catch (err) {
      setTelegramMsg({ type: 'error', text: err.message || 'Verification failed.' });
    } finally {
      setIsConfirmingCode(false);
    }
  };

  const handleDisconnectTelegram = async () => {
    if (!isOwner) return;
    setIsDisconnecting(true);
    setTelegramMsg({ type: '', text: '' });
    try {
      const res = await backupApi.disconnectTelegram();
      if (res?.success) {
        setTelegramConfig((prev) => ({
          ...prev,
          verified: false,
          enabled: false,
        }));
        setOtpSent(false);
        setOtpCode('');
        setTelegramMsg({ type: 'success', text: 'Telegram account disconnected.' });
        setTimeout(() => setTelegramMsg({ type: '', text: '' }), 4000);
      } else {
        setTelegramMsg({ type: 'error', text: res?.error || 'Failed to disconnect.' });
      }
    } catch (err) {
      setTelegramMsg({ type: 'error', text: err.message || 'Failed to disconnect.' });
    } finally {
      setIsDisconnecting(false);
    }
  };

  const handleToggleAutoSync = async () => {
    if (!isOwner || !telegramConfig.verified) return;
    const newEnabled = !telegramConfig.enabled;
    setTelegramConfig((prev) => ({ ...prev, enabled: newEnabled }));
    try {
      await backupApi.saveTelegramConfig({ enabled: newEnabled });
    } catch (err) {
      console.warn('Failed to save auto-sync toggle:', err);
    }
  };

  const handleTestTelegramBackup = async () => {
    if (!isOwner) return;
    if (!telegramConfig.verified) {
      setTelegramMsg({ type: 'error', text: 'Telegram account is not verified. Please complete verification first.' });
      return;
    }
    if (!telegramConfig.chatId?.trim()) {
      setTelegramMsg({ type: 'error', text: 'Please enter your Account Link Code (Chat ID) first.' });
      return;
    }
    setIsTestingTelegram(true);
    setTelegramMsg({ type: '', text: '' });
    try {
      const res = await backupApi.testTelegram(telegramConfig);
      if (res?.success) {
        setTelegramConfig((prev) => ({ ...prev, lastSentDate: res.lastSentDate }));
        setTelegramMsg({
          type: 'success',
          text: `Cloud backup sent successfully! (${res.sizeMB} MB)`,
        });
      } else {
        setTelegramMsg({ type: 'error', text: res?.error || 'Failed to send backup to Telegram.' });
      }
    } catch (err) {
      setTelegramMsg({ type: 'error', text: err.message || 'An error occurred while sending backup.' });
    } finally {
      setIsTestingTelegram(false);
    }
  };

  return {
    telegramConfig,
    setTelegramConfig,
    isTestingTelegram,
    isSendingCode,
    isConfirmingCode,
    isDisconnecting,
    otpSent,
    setOtpSent,
    otpCode,
    setOtpCode,
    telegramMsg,
    setTelegramMsg,
    fetchTelegramConfig,
    handleOpenOfficialBot,
    handleSendVerificationCode,
    handleConfirmVerificationCode,
    handleDisconnectTelegram,
    handleToggleAutoSync,
    handleTestTelegramBackup,
  };
}
