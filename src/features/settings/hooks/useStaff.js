import { useState } from 'react';
import { authApi } from '../../../services/api';
import { validateStaffForm } from '../utils/settingsCalculations';

export function useStaff({ user, isOwner }) {
  const [staffList, setStaffList] = useState([]);
  const [staffLoading, setStaffLoading] = useState(false);
  const [isStaffModalOpen, setIsStaffModalOpen] = useState(false);
  const [staffForm, setStaffForm] = useState({ fullName: '', username: '', password: '' });
  const [staffFormError, setStaffFormError] = useState('');
  const [showStaffPassword, setShowStaffPassword] = useState(false);
  const [staffMsg, setStaffMsg] = useState({ type: '', text: '' });

  const fetchStaff = async () => {
    setStaffLoading(true);
    const res = await authApi.getUsers();
    if (res.success) setStaffList(res.users);
    setStaffLoading(false);
  };

  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    setStaffFormError('');
    const error = validateStaffForm(staffForm);
    if (error) {
      setStaffFormError(error);
      return;
    }
    const res = await authApi.createAdmin({
      fullName: staffForm.fullName,
      username: staffForm.username,
      password: staffForm.password,
      requestingRole: user?.role,
    });
    if (res.error) {
      setStaffFormError(res.error);
    } else {
      setIsStaffModalOpen(false);
      setStaffForm({ fullName: '', username: '', password: '' });
      setStaffMsg({ type: 'success', text: 'Staff account created successfully.' });
      fetchStaff();
    }
  };

  const handleDeleteStaff = async (id, username) => {
    if (!window.confirm(`Delete staff account "${username}"? This cannot be undone.`)) return;
    const res = await authApi.deleteUser({ id, requestingRole: user?.role });
    if (res.error) {
      setStaffMsg({ type: 'error', text: res.error });
    } else {
      setStaffMsg({ type: 'success', text: 'Account deleted.' });
      fetchStaff();
    }
  };

  return {
    staffList,
    setStaffList,
    staffLoading,
    isStaffModalOpen,
    setIsStaffModalOpen,
    staffForm,
    setStaffForm,
    staffFormError,
    setStaffFormError,
    showStaffPassword,
    setShowStaffPassword,
    staffMsg,
    setStaffMsg,
    fetchStaff,
    handleCreateAdmin,
    handleDeleteStaff,
  };
}
