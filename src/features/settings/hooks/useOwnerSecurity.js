import { useState, useEffect, useCallback } from 'react';
import { authApi, backupApi } from '../../../services/api';

export function useOwnerSecurity({ user, isOwner }) {
  const [telegramLinked, setTelegramLinked] = useState(false);
  const [maskedChatId, setMaskedChatId] = useState('');
  const [checkingTelegram, setCheckingTelegram] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otpStep, setOtpStep] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });

  useEffect(() => {
    if (cooldownSeconds <= 0) return undefined;
    const timer = setInterval(() => {
      setCooldownSeconds((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldownSeconds]);

  const refreshTelegramLink = useCallback(async () => {
    if (!isOwner) return;
    setCheckingTelegram(true);
    try {
      const res = await backupApi.getTelegramConfig();
      const linked = Boolean(res?.success && res?.verified && String(res?.chatId || '').trim());
      setTelegramLinked(linked);
    } catch {
      setTelegramLinked(false);
    } finally {
      setCheckingTelegram(false);
    }
  }, [isOwner]);

  const handleRequestOtp = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!isOwner) return;
    setMsg({ type: '', text: '' });

    if (!currentPassword) {
      setMsg({ type: 'error', text: 'Enter your current owner password.' });
      return;
    }
    if (!newPassword || newPassword.length < 6) {
      setMsg({ type: 'error', text: 'New password must be at least 6 characters.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setMsg({ type: 'error', text: 'New password and confirmation do not match.' });
      return;
    }
    if (newPassword === currentPassword) {
      setMsg({ type: 'error', text: 'New password must be different from your current password.' });
      return;
    }

    setLoading(true);
    try {
      const res = await authApi.requestChangePasswordOtp({
        currentPassword,
        newPassword,
        confirmPassword,
        requestingRole: user?.role || 'owner'
      });
      if (res?.success) {
        setOtpStep(true);
        setOtpCode('');
        setCooldownSeconds(res.cooldownSeconds || 60);
        setMaskedChatId(res.maskedChatId || '');
        setMsg({ type: 'success', text: 'A 6-digit verification code was sent to your linked Telegram.' });
      } else {
        if (res?.cooldownSeconds) setCooldownSeconds(res.cooldownSeconds);
        if (res?.code === 'TELEGRAM_NOT_LINKED') setTelegramLinked(false);
        setMsg({ type: 'error', text: res?.error || 'Could not send verification code.' });
      }
    } catch (err) {
      setMsg({ type: 'error', text: err?.message || 'Could not send verification code.' });
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmChangePassword = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!isOwner) return;
    setMsg({ type: '', text: '' });

    if (!/^\d{6}$/.test(otpCode.trim())) {
      setMsg({ type: 'error', text: 'Enter the 6-digit verification code from Telegram.' });
      return;
    }

    setLoading(true);
    try {
      const res = await authApi.confirmChangePassword({
        currentPassword,
        newPassword,
        confirmPassword,
        otpCode: otpCode.trim(),
        requestingRole: user?.role || 'owner'
      });
      if (res?.success) {
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setOtpCode('');
        setOtpStep(false);
        setCooldownSeconds(0);
        setMsg({ type: 'success', text: 'Owner password updated successfully. Confirmation alert sent to Telegram.' });
      } else {
        if (res?.code === 'OTP_LOCKED' || res?.code === 'OTP_EXPIRED' || res?.code === 'NO_ACTIVE_OTP') {
          setOtpStep(false);
          setOtpCode('');
        }
        setMsg({ type: 'error', text: res?.error || 'Failed to update owner password.' });
      }
    } catch (err) {
      setMsg({ type: 'error', text: err?.message || 'Failed to update owner password.' });
    } finally {
      setLoading(false);
    }
  };

  const cancelOtpStep = () => {
    setOtpStep(false);
    setOtpCode('');
    setMsg({ type: '', text: '' });
  };

  return {
    telegramLinked,
    maskedChatId,
    checkingTelegram,
    currentPassword,
    setCurrentPassword,
    newPassword,
    setNewPassword,
    confirmPassword,
    setConfirmPassword,
    otpStep,
    otpCode,
    setOtpCode,
    cooldownSeconds,
    loading,
    msg,
    refreshTelegramLink,
    handleRequestOtp,
    handleConfirmChangePassword,
    cancelOtpStep
  };
}
