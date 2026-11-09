import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { clientsApi, packagesApi, systemApi } from '../../../services/api';

export function useClientProfileData(id) {
  const navigate = useNavigate();
  const location = useLocation();

  const [client, setClient] = useState(null);
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('subscriptions');

  const [photoUrl, setPhotoUrl] = useState(null);
  const [photoBroken, setPhotoBroken] = useState(false);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [showImageModal, setShowImageModal] = useState(false);
  const fileInputRef = useRef(null);

  const [toastMessage, setToastMessage] = useState('');

  const handleBack = useCallback(() => {
    if (location.state?.from) {
      navigate(location.state.from);
    } else {
      navigate('/clients');
    }
  }, [location.state, navigate]);

  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => setToastMessage(''), 4000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  const fetchClient = useCallback(async () => {
    const res = await clientsApi.getById({ id: parseInt(id, 10) });
    if (res.success) {
      setClient(res.client);
      if (res.client.profile_photo_url) {
        setPhotoUrl(res.client.profile_photo_url);
        setPhotoBroken(false);
      } else {
        setPhotoUrl(null);
        setPhotoBroken(false);
      }
    }
    setLoading(false);
  }, [id]);

  const fetchPackages = useCallback(async () => {
    const res = await packagesApi.getAll();
    if (res.success) setPackages(res.packages.filter(p => p.is_active === 1));
  }, []);

  useEffect(() => {
    fetchClient();
    fetchPackages();
  }, [fetchClient, fetchPackages]);

  const handleFileSelected = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    const filePath = systemApi?.getPathForFile
      ? (systemApi.getPathForFile(file) || file.path || undefined)
      : (file.path || undefined);

    setPhotoUploading(true);
    const res = await clientsApi.uploadPhoto({
      client_id: client?.id,
      filePath: filePath || undefined,
      fromInput: true,
    });
    setPhotoUploading(false);

    if (fileInputRef.current) fileInputRef.current.value = '';

    if (res?.success) {
      const url = res.photoUrl || res.profile_photo_url || res.photoPath;
      if (url) {
        setPhotoUrl(url);
        setPhotoBroken(false);
        setClient(prev => prev ? { ...prev, profile_photo_url: url, photoUrl: url } : prev);
      } else {
        await fetchClient();
      }
    } else if (res?.error) {
      alert(`Failed to upload photo: ${res.error}`);
    }
  };

  const triggerFileInput = (e) => {
    if (e) e.stopPropagation();
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleDeletePhoto = async (e) => {
    if (e) e.stopPropagation();
    if (!window.confirm('Delete profile photo permanently?')) return;
    const res = await clientsApi.deletePhoto(client?.id);
    if (res?.success) {
      setPhotoUrl(null);
      setPhotoBroken(false);
      setClient(prev => prev ? { ...prev, profile_photo_url: null, photoUrl: null, profile_photo: null } : prev);
      setShowImageModal(false);
    } else {
      alert(res?.error || 'Failed to delete photo');
    }
  };

  return {
    client,
    setClient,
    packages,
    loading,
    activeTab,
    setActiveTab,
    photoUrl,
    setPhotoUrl,
    photoBroken,
    setPhotoBroken,
    photoUploading,
    showImageModal,
    setShowImageModal,
    fileInputRef,
    toastMessage,
    setToastMessage,
    handleBack,
    fetchClient,
    fetchPackages,
    handleFileSelected,
    triggerFileInput,
    handleDeletePhoto,
  };
}
