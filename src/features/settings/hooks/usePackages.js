import { useState } from 'react';
import { packagesApi } from '../../../services/api';
import { validatePackageForm } from '../utils/settingsCalculations';

export function usePackages({ isOwner }) {
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);

  // Package Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPkg, setEditingPkg] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    duration_days: '',
    default_price: '',
    description: '',
  });
  const [formError, setFormError] = useState('');

  // Package Delete & Feedback states
  const [packageMsg, setPackageMsg] = useState({ type: '', text: '' });
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [pkgToDelete, setPkgToDelete] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [linkedRecordsErrorModal, setLinkedRecordsErrorModal] = useState({ isOpen: false, pkg: null, message: '' });

  const fetchPackages = async () => {
    setLoading(true);
    const result = await packagesApi.getAll();
    if (result.success) {
      setPackages(result.packages);
    }
    setLoading(false);
  };

  const openModal = (pkg = null) => {
    setFormError('');
    if (pkg) {
      setEditingPkg(pkg);
      setFormData({
        title: pkg.title,
        duration_days: pkg.duration_days,
        default_price: pkg.default_price,
        description: pkg.description || '',
      });
    } else {
      setEditingPkg(null);
      setFormData({
        title: '',
        duration_days: '',
        default_price: '',
        description: '',
      });
    }
    setIsModalOpen(true);
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    const payload = {
      title: formData.title.trim(),
      duration_days: parseInt(formData.duration_days, 10),
      default_price: parseFloat(formData.default_price),
      description: formData.description.trim(),
    };

    const validationErr = validatePackageForm(payload);
    if (validationErr) {
      setFormError(validationErr);
      return;
    }

    let result;
    if (editingPkg) {
      result = await packagesApi.update({ id: editingPkg.id, ...payload });
    } else {
      result = await packagesApi.create(payload);
    }

    if (result.error) {
      setFormError(result.error);
    } else {
      setIsModalOpen(false);
      fetchPackages();
    }
  };

  const handleToggle = async (id) => {
    if (!isOwner) return;
    const result = await packagesApi.toggleActive({ id });
    if (result.success) {
      fetchPackages();
    }
  };

  const openDeleteModal = (pkg) => {
    setPkgToDelete(pkg);
    setIsDeleteModalOpen(true);
  };

  const handleConfirmDeletePackage = async () => {
    if (!pkgToDelete || !isOwner) return;
    setDeleteLoading(true);
    try {
      const deleteFn = packagesApi.deletePackage || packagesApi.delete;
      const result = await deleteFn(pkgToDelete.id);

      setDeleteLoading(false);
      setIsDeleteModalOpen(false);

      if (result && result.success) {
        setPackages((prev) => prev.filter((p) => p.id !== pkgToDelete.id));
        setPackageMsg({ type: 'success', text: `Package "${pkgToDelete.title}" deleted successfully.` });
        setPkgToDelete(null);
      } else if (result && result.error === 'CANNOT_DELETE_ACTIVE_RECORDS') {
        setLinkedRecordsErrorModal({
          isOpen: true,
          pkg: pkgToDelete,
          message: result.message || 'Cannot permanently delete this package because it is linked to existing client subscriptions. Please deactivate it instead.',
        });
        setPackageMsg({
          type: 'error',
          text: result.message || 'Cannot delete package linked to active subscriptions. Please deactivate it instead.',
        });
        setPkgToDelete(null);
      } else {
        setPackageMsg({
          type: 'error',
          text: result?.message || result?.error || 'Failed to delete package.',
        });
        setPkgToDelete(null);
      }
    } catch (err) {
      setDeleteLoading(false);
      setIsDeleteModalOpen(false);
      setPackageMsg({ type: 'error', text: err.message || 'Error occurred while deleting package.' });
      setPkgToDelete(null);
    }
  };

  return {
    packages,
    setPackages,
    loading,
    setLoading,
    isModalOpen,
    setIsModalOpen,
    editingPkg,
    setEditingPkg,
    formData,
    setFormData,
    formError,
    setFormError,
    packageMsg,
    setPackageMsg,
    isDeleteModalOpen,
    setIsDeleteModalOpen,
    pkgToDelete,
    setPkgToDelete,
    deleteLoading,
    linkedRecordsErrorModal,
    setLinkedRecordsErrorModal,
    fetchPackages,
    openModal,
    handleFormChange,
    handleSubmit,
    handleToggle,
    openDeleteModal,
    handleConfirmDeletePackage,
  };
}
