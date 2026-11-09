import { useState } from 'react';
import { authApi } from '../../../services/api/authApi';

export function useLogin({ login, navigate }) {
  const [formData, setFormData] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [imageError, setImageError] = useState(false);

  const [showReset, setShowReset] = useState(false);
  const [resetStep, setResetStep] = useState(1);
  const [resetData, setResetData] = useState({ username: '', masterPin: '', newPassword: '', confirmPassword: '' });
  const [resetError, setResetError] = useState('');
  const [resetLoading, setResetLoading] = useState(false);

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
    setResetData({ username: '', masterPin: '', newPassword: '', confirmPassword: '' });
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

  const handleVerifyPin = async (e) => {
    e.preventDefault();
    setResetError('');
    if (!resetData.username || !resetData.masterPin) {
      setResetError('Username and Security PIN are required.');
      return;
    }
    setResetLoading(true);
    const result = await authApi.verifyCredentialsPin({
      username: resetData.username,
      pin: resetData.masterPin,
    });
    setResetLoading(false);
    if (result.error) {
      setResetError(result.error);
      return;
    }
    setResetStep(2);
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    setResetError('');
    if (!resetData.newPassword) {
      setResetError('New password is required.');
      return;
    }
    if (resetData.newPassword !== resetData.confirmPassword) {
      setResetError('Passwords do not match.');
      return;
    }
    setResetLoading(true);
    const result = await authApi.resetPassword({
      username: resetData.username,
      pin: resetData.masterPin,
      newPassword: resetData.newPassword,
    });
    if (result.error) {
      setResetLoading(false);
      setResetError(result.error);
      return;
    }

    // Seamless auto-login with new credentials
    const loginResult = await authApi.login({
      username: resetData.username,
      password: resetData.newPassword,
    });
    setResetLoading(false);

    if (loginResult.error) {
      setResetError(loginResult.error);
      return;
    }

    login(loginResult.user || result.user);
    closeReset();
    navigate('/dashboard', { replace: true });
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
    resetError,
    setResetError,
    resetLoading,
    handleLoginChange,
    handleResetChange,
    openReset,
    closeReset,
    handleLoginSubmit,
    handleVerifyPin,
    handleResetSubmit,
  };
}
