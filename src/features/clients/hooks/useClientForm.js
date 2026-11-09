import { useState, useMemo } from 'react';
import { getClientEffectiveStatus, getTodayStr } from '../../../utils/dateFormat';
import { clientsApi, subscriptionsApi, printApi } from '../../../services/api';
import { calcAge, computeEndDatePreview } from '../utils/clientFilters';
import { confirmDeleteClient } from '../components/DeleteClientDialog';

const EMPTY_CLIENT_FORM = {
  name: '', phone: '', birth_date: '', height_cm: '', weight_kg: '',
  area: '', other_sports: '', injuries: '',
  has_conditions: false, medical_details: '', notes: '',
};

const EMPTY_SUB_FORM = {
  package_id: '', start_date: getTodayStr(),
  price: '', paid_amount: '', note: '',
};

/**
 * Custom hook to manage client add/edit modal form state, initial membership,
 * receipt printing, client deletion, and debt settlement modal targeting.
 */
export function useClientForm({
  packages = [],
  fetchClients,
  fetchStats,
  isOwner = false,
  userRole = '',
}) {
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState(null);
  const [clientFormData, setClientFormData] = useState(EMPTY_CLIENT_FORM);
  const [addInitialMembership, setAddInitialMembership] = useState(false);
  const [subFormData, setSubFormData] = useState(EMPTY_SUB_FORM);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [newlyCreatedClient, setNewlyCreatedClient] = useState(null);
  const [clientToSettle, setClientToSettle] = useState(null);

  const endDatePreview = useMemo(
    () => computeEndDatePreview({
      addInitialMembership,
      packageId: subFormData.package_id,
      packages,
      startDate: subFormData.start_date,
    }),
    [addInitialMembership, subFormData.package_id, packages, subFormData.start_date]
  );

  const openFormModal = (client = null) => {
    setFormError('');
    setAddInitialMembership(false);
    if (client) {
      setEditingClient(client);
      setClientFormData({
        name: client.name || '',
        phone: client.phone || '',
        birth_date: client.date_of_birth || '',
        height_cm: client.height_cm || '',
        weight_kg: client.weight_kg || '',
        area: client.area || '',
        other_sports: client.other_sports || '',
        injuries: client.injuries || '',
        has_conditions: !!client.has_conditions,
        medical_details: client.medical_details || '',
        notes: client.notes || '',
      });
      setSubFormData(EMPTY_SUB_FORM);
    } else {
      setEditingClient(null);
      setClientFormData(EMPTY_CLIENT_FORM);
      const defaultPkg = packages[0];
      setSubFormData({
        package_id: defaultPkg ? defaultPkg.id.toString() : '',
        start_date: new Date().toISOString().split('T')[0],
        price: defaultPkg ? defaultPkg.default_price.toString() : '',
        paid_amount: defaultPkg ? defaultPkg.default_price.toString() : '',
        note: '',
      });
    }
    setIsFormModalOpen(true);
  };

  const handlePackageSelect = (pkgId) => {
    const pkg = packages.find(p => p.id.toString() === pkgId);
    setSubFormData(prev => ({
      ...prev,
      package_id: pkgId,
      price: pkg ? pkg.default_price.toString() : prev.price,
      paid_amount: pkg ? pkg.default_price.toString() : prev.paid_amount,
    }));
  };

  const handleClientSubmit = async (e, printAfter = false) => {
    e.preventDefault();
    setFormError('');

    if (!clientFormData.name.trim() || !clientFormData.phone.trim()) {
      setFormError('Full Name and Phone are required.');
      return;
    }
    if (addInitialMembership && !editingClient) {
      if (!subFormData.package_id || !subFormData.price) {
        setFormError('Please select a package and confirm the price for the initial membership.');
        return;
      }
    }

    setSubmitting(true);
    try {
      let clientId, clientCode;

      if (editingClient) {
        const res = await clientsApi.update({
          id: editingClient.id,
          name: clientFormData.name,
          phone: clientFormData.phone,
          date_of_birth: clientFormData.birth_date || null,
          height_cm: parseFloat(clientFormData.height_cm) || 0,
          weight_kg: parseFloat(clientFormData.weight_kg) || 0,
          area: clientFormData.area || null,
          other_sports: clientFormData.other_sports || null,
          injuries: clientFormData.injuries || null,
          has_conditions: clientFormData.has_conditions ? 1 : 0,
          medical_details: clientFormData.medical_details || null,
          notes: clientFormData.notes || null,
        });
        if (res.error) { setFormError(res.error); return; }
        await fetchClients();
        if (typeof fetchStats === 'function') {
          await fetchStats();
        }
        window.dispatchEvent(new Event('dashboard-refresh'));
        setIsFormModalOpen(false);
        return;
      }

      // Create new client
      const createRes = await clientsApi.create({
        name: clientFormData.name,
        phone: clientFormData.phone,
        birth_date: clientFormData.birth_date || null,
        height_cm: parseFloat(clientFormData.height_cm) || 0,
        weight_kg: parseFloat(clientFormData.weight_kg) || 0,
        area: clientFormData.area || null,
        other_sports: clientFormData.other_sports || null,
        injuries: clientFormData.injuries || null,
        has_conditions: clientFormData.has_conditions ? 1 : 0,
        medical_details: clientFormData.medical_details || null,
        notes: clientFormData.notes || null,
      });

      if (createRes.error) { setFormError(createRes.error); return; }
      clientId = createRes.id;
      clientCode = createRes.client_code;

      // Optional initial membership
      if (addInitialMembership && subFormData.package_id) {
        const pkg = packages.find(p => p.id.toString() === subFormData.package_id);
        const cleanPrice = Number(parseFloat(subFormData.price || 0).toFixed(2));
        const cleanPaid = Number(parseFloat(subFormData.paid_amount !== '' && subFormData.paid_amount !== undefined ? subFormData.paid_amount : cleanPrice).toFixed(2));
        const planPrice = Math.max(0, cleanPrice);
        const paidAmount = Math.max(0, cleanPaid);
        const remainingAmount = Math.max(0, Number((planPrice - paidAmount).toFixed(2)));

        const subRes = await subscriptionsApi.create({
          client_id: clientId,
          package_id: parseInt(subFormData.package_id, 10),
          plan_id: parseInt(subFormData.package_id, 10),
          start_date: subFormData.start_date,
          price: planPrice,
          planPrice: planPrice,
          paid_amount: paidAmount,
          paidAmount: paidAmount,
          remaining_amount: remainingAmount,
          remainingAmount: remainingAmount,
          note: subFormData.note,
        });

        if (subRes.error) {
          setFormError(`Client created but subscription failed: ${subRes.error}`);
          return;
        }

        // Auto-print receipt if requested
        if (printAfter) {
          printApi.receipt({
            payment_id: subRes.subscription_id || clientId,
            client_name: clientFormData.name,
            client_phone: clientFormData.phone,
            client_age: calcAge(clientFormData.birth_date),
            client_weight: clientFormData.weight_kg,
            client_area: clientFormData.area || '',
            client_code: clientCode,
            package_name: pkg ? pkg.title : 'Subscription',
            amount: planPrice,
            price: planPrice,
            planPrice: planPrice,
            paid_amount: paidAmount,
            paidAmount: paidAmount,
            remaining_amount: remainingAmount,
            remainingAmount: remainingAmount,
            start_date: subFormData.start_date,
            end_date: subRes.end_date || endDatePreview || '',
            payment_date: subFormData.start_date,
          });
        }
      }

      // Immediately re-fetch full client list and refreshed stats BEFORE closing modal
      await fetchClients();
      if (typeof fetchStats === 'function') {
        await fetchStats();
      }
      window.dispatchEvent(new Event('dashboard-refresh'));
      setIsFormModalOpen(false);

      const createdClientData = {
        id: clientId,
        name: clientFormData.name,
        phone: clientFormData.phone,
        client_code: clientCode,
        end_date: addInitialMembership ? endDatePreview : null,
        created_at: new Date().toISOString(),
      };
      const effectiveStatus = getClientEffectiveStatus(createdClientData);
      setNewlyCreatedClient({
        ...createdClientData,
        status: effectiveStatus,
        sub_status: effectiveStatus.toLowerCase(),
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    if (!isOwner) return;
    if (!confirmDeleteClient()) return;
    const res = await clientsApi.delete({ id, userRole });
    if (res.success) {
      await fetchClients();
      if (typeof fetchStats === 'function') {
        await fetchStats();
      }
      window.dispatchEvent(new Event('dashboard-refresh'));
    } else {
      alert(res.error || 'Failed to delete client');
    }
  };

  return {
    isFormModalOpen,
    setIsFormModalOpen,
    editingClient,
    setEditingClient,
    clientFormData,
    setClientFormData,
    addInitialMembership,
    setAddInitialMembership,
    subFormData,
    setSubFormData,
    formError,
    setFormError,
    submitting,
    newlyCreatedClient,
    setNewlyCreatedClient,
    clientToSettle,
    setClientToSettle,
    endDatePreview,
    openFormModal,
    handlePackageSelect,
    handleClientSubmit,
    handleDelete,
  };
}
