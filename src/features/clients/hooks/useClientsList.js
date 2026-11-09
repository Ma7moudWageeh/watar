import { useState, useEffect, useCallback, useRef } from 'react';
import { clientsApi, packagesApi } from '../../../services/api';

/**
 * Custom hook to manage fetching and state for clients and packages.
 *
 * @param {string} searchQuery
 */
export function useClientsList(searchQuery = '') {
  const [clients, setClients] = useState([]);
  const [totalClients, setTotalClients] = useState(0);
  const [statusCounts, setStatusCounts] = useState({ all: 0, active: 0, frozen: 0, expired: 0 });
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);

  const searchRef = useRef(searchQuery);
  searchRef.current = searchQuery;

  const fetchStats = useCallback(async () => {
    if (clientsApi?.getStats) {
      const res = await clientsApi.getStats();
      if (res?.success && res.counts) {
        setStatusCounts(res.counts);
        if (res.total !== undefined) {
          setTotalClients(res.total);
        }
      }
    }
  }, []);

  const fetchClients = useCallback(async (showLoading = false) => {
    if (showLoading) setLoading(true);
    try {
      if (clientsApi?.getAll) {
        const result = await clientsApi.getAll({ search: searchRef.current, status: 'all' });
        const clientList = Array.isArray(result) ? result : (result?.clients || []);
        setClients(clientList);

        const total = result?.totalCount !== undefined ? result.totalCount : clientList.length;
        setTotalClients(total);

        if (result?.counts) {
          setStatusCounts(result.counts);
        }
      }
    } catch (err) {
      console.error('Failed to load clients:', err);
    }
    await fetchStats();
    setLoading(false);
  }, [fetchStats]);

  const fetchPackages = useCallback(async () => {
    if (packagesApi?.getAll) {
      const result = await packagesApi.getAll();
      if (result?.success && Array.isArray(result.packages)) {
        setPackages(result.packages.filter((p) => p.is_active === 1));
      }
    }
  }, []);

  const handleDebtSettled = useCallback(async (clientId, settledAmount, newRemainingDebt) => {
    setClients((prevClients) =>
      prevClients.map((client) => {
        if (client.id === clientId) {
          const remaining = newRemainingDebt !== undefined
            ? Math.max(0, newRemainingDebt)
            : Math.max(0, Number(client.remaining_debt || 0) - Number(settledAmount || 0));
          return { ...client, remaining_debt: remaining };
        }
        return client;
      })
    );
    await fetchClients(false);
  }, [fetchClients]);

  // Initial load
  useEffect(() => {
    fetchPackages();
    fetchClients(true);
  }, [fetchPackages, fetchClients]);

  // Window listeners for focus and dashboard-refresh
  useEffect(() => {
    const handleRefresh = () => fetchClients(false);
    window.addEventListener('focus', handleRefresh);
    window.addEventListener('dashboard-refresh', handleRefresh);
    return () => {
      window.removeEventListener('focus', handleRefresh);
      window.removeEventListener('dashboard-refresh', handleRefresh);
    };
  }, [fetchClients]);

  // Debounced search query trigger
  useEffect(() => {
    const id = setTimeout(() => fetchClients(false), 300);
    return () => clearTimeout(id);
  }, [searchQuery, fetchClients]);

  return {
    clients,
    setClients,
    totalClients,
    statusCounts,
    packages,
    loading,
    fetchClients,
    fetchStats,
    fetchPackages,
    handleDebtSettled,
  };
}

export default useClientsList;
