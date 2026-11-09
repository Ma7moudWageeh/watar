import { useState, useEffect } from 'react';
import { reportsApi } from '../../../services/api/reportsApi';

export function useHistoricalArchive() {
  const [historicalData, setHistoricalData] = useState([]);
  const [selectedMonth, setSelectedMonth] = useState('');
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('income');
  const [monthDetails, setMonthDetails] = useState(null);

  const fetchMonthDetails = async (month) => {
    try {
      const res = await reportsApi.getHistoricalMonthlyData({ selectedMonth: month });
      if (res.success && res.data.length > 0) {
        setMonthDetails(res.data[0]);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      try {
        const res = await reportsApi.getHistoricalMonthlyData();
        if (res.success) {
          setHistoricalData(res.data);
          if (res.data.length > 0) {
            const lastMonth = res.data[res.data.length - 1].month;
            setSelectedMonth(lastMonth);
            await fetchMonthDetails(lastMonth);
          }
        }
      } catch (e) {
        console.error(e);
      }
      setLoading(false);
    };
    init();
  }, []);

  useEffect(() => {
    if (selectedMonth) {
      fetchMonthDetails(selectedMonth);
    }
  }, [selectedMonth]);

  return {
    historicalData,
    selectedMonth,
    setSelectedMonth,
    loading,
    activeTab,
    setActiveTab,
    monthDetails,
  };
}
