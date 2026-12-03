import { useState, useEffect } from 'react';
import { authApi } from '../../../services/api/authApi';

export function useLogin({ login, navigate }) {
  const [formData, setFormData] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [imageError, setImageError] = useState(false);

  const [showReset, setShowReset] = useState(false);
  const [resetStep, setResetStep] = useState(1);
  const [resetData, setResetData] = useState({ otpCode: '', newPassword: '', confirmPassword: '' });
  const [resetCooldown, setResetCooldown] = useState(0);
  const [resetMaskedChatId, setResetMaskedChatId] = useState('');
  const [resetError, setResetError] = useState('');
  const [resetLoading, setResetLoading] = useState(false);

  useEffect(() => {
    if (resetCooldown <= 0) return undefined;
    const timer = setInterval(() => {
      setResetCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resetCooldown]);

  const handleLoginChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleResetChange = (e) => {
    setResetData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const openReset = () => {
    setShowReset(true);
    setResetStep(1);
    setResetError('');
  };

  const closeReset = () => {
    setShowReset(false);
    setResetStep(1);
    setResetError('');
    setResetCooldown(0);
    setResetMaskedChatId('');
    setResetData({ otpCode: '', newPassword: '', confirmPassword: '' });
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!formData.username || !formData.password) {
      setError('Username and password are required.');
      return;
    }
    setLoading(true);
    const result = await authApi.login({
      username: formData.username,
      password: formData.password,
    });
    setLoading(false);
    if (result.error) {
      setError(result.error);
    } else {
      login(result.user);
      navigate('/dashboard');
    }
  };

  const handleSendRecoveryOtp = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setResetError('');
    setResetLoading(true);
    try {
      const res = await authApi.requestPasswordResetOtp();
      if (res?.success) {
        setResetStep(2);
        setResetCooldown(res.cooldownSeconds || 60);
        setResetMaskedChatId(res.maskedChatId || '');
      } else {
        if (res?.cooldownSeconds) setResetCooldown(res.cooldownSeconds);
        setResetError(res?.error || 'Could not send recovery code to Telegram.');
      }
    } catch (err) {
      setResetError(err?.message || 'Could not send recovery code to Telegram.');
    } finally {
      setResetLoading(false);
    }
  };

  const handleResetSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setResetError('');

    const cleanOtp = (resetData.otpCode || '').trim();
    if (!/^\d{6}$/.test(cleanOtp)) {
      setResetError('Enter the 6-digit recovery code sent to your Telegram.');
      return;
    }
    if (!resetData.newPassword || resetData.newPassword.length < 6) {
      setResetError('New password must be at least 6 characters.');
      return;
    }
    if (resetData.newPassword !== resetData.confirmPassword) {
      setResetError('Passwords do not match.');
      return;
    }

    setResetLoading(true);
    try {
      const result = await authApi.confirmPasswordReset({
        otpCode: cleanOtp,
        newPassword: resetData.newPassword,
        confirmPassword: resetData.confirmPassword,
      });
      if (!result?.success) {
        setResetLoading(false);
        setResetError(result?.error || 'Failed to reset owner password.');
        return;
      }

      if (result.user) {
        login(result.user);
      }
      setResetLoading(false);
      closeReset();
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setResetLoading(false);
      setResetError(err?.message || 'Failed to reset owner password.');
    }
  };

  return {
    formData,
    error,
    loading,
    imageError,
    setImageError,
    showReset,
    resetStep,
    setResetStep,
    resetData,
    resetCooldown,
    resetMaskedChatId,
    resetError,
    setResetError,
    resetLoading,
    handleLoginChange,
    handleResetChange,
    openReset,
    closeReset,
    handleLoginSubmit,
    handleSendRecoveryOtp,
    handleResetSubmit,
  };
}
