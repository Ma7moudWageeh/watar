import { useState } from 'react';
import { authApi } from '../../../services/api/authApi';

export function useSetupWizard({ login, navigate }) {
  const [formData, setFormData] = useState({
    fullName: '',
    username: '',
    password: '',
    confirmPassword: '',
    masterPin: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [imageError, setImageError] = useState(false);

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.fullName || !formData.username || !formData.password || !formData.masterPin) {
      setError('All fields are required.');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    if (!/^\d{4,6}$/.test(formData.masterPin)) {
      setError('Security PIN must be 4 to 6 numeric digits.');
      return;
    }

    setLoading(true);
    const result = await authApi.setupOwner({
      fullName: formData.fullName,
      username: formData.username,
      password: formData.password,
      masterPin: formData.masterPin,
    });

    if (result.error) {
      setLoading(false);
      setError(result.error);
      return;
    }

    const loginResult = await authApi.login({
      username: formData.username,
      password: formData.password,
    });
    setLoading(false);

    if (loginResult.error) {
      setError(loginResult.error);
      navigate('/login');
      return;
    }

    login(loginResult.user);
    navigate('/dashboard', { replace: true });
  };

  return {
    formData,
    error,
    loading,
    imageError,
    setImageError,
    handleChange,
    handleSubmit,
  };
}
