import { useState, useEffect } from 'react';
import { reportsApi, paymentsApi, expensesApi, printApi } from '../../../services/api';

export const EXPENSE_CATEGORIES = [
  'Rent',
  'Salaries',
  'Maintenance',
  'Utilities',
  'Equipment',
  'Miscellaneous',
];

export function useReports({ user, isOwner }) {
  const [timeframe, setTimeframe] = useState('month');
  const [customMonth, setCustomMonth] = useState('');
  const [activeTab, setActiveTab] = useState('payments');

  const [summary, setSummary] = useState({ revenue: 0, expenses: 0, netProfit: 0 });
  const [payments, setPayments] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [distribution, setDistribution] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);

  // Modal states
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [expenseFormData, setExpenseFormData] = useState({
    title: '',
    amount: '',
    category: 'Rent',
    expense_date: new Date().toISOString().split('T')[0],
    notes: '',
  });
  const [expenseError, setExpenseError] = useState('');

  const fetchData = async () => {
    if (!isOwner) return;
    setLoading(true);

    const [sumRes, payRes, expRes, distRes, dashMetricsRes] = await Promise.all([
      reportsApi.getSummary({ timeframe, customMonth }),
      paymentsApi.getAll({ timeframe }),
      expensesApi.getAll({ timeframe }),
      reportsApi.getClientDistribution(),
      reportsApi.getDashboardMetrics({ timeframe, customMonth }),
    ]);

    if (sumRes?.success) setSummary(sumRes.summary);
    if (payRes?.success) setPayments(payRes.payments);
    if (expRes?.success) setExpenses(expRes.expenses);
    if (distRes?.success) setDistribution(distRes.distribution);
    if (dashMetricsRes?.success) setMetrics(dashMetricsRes.metrics);

    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, [timeframe, isOwner]);

  const handleExpenseSubmit = async (e) => {
    e.preventDefault();
    setExpenseError('');

    if (!expenseFormData.title || !expenseFormData.amount) {
      setExpenseError('Title and Amount are required.');
      return;
    }

    const result = await expensesApi.create({
      title: expenseFormData.title,
      amount: parseFloat(expenseFormData.amount),
      category: expenseFormData.category,
      notes: expenseFormData.notes,
      expense_date: expenseFormData.expense_date,
    });

    if (result.error) {
      setExpenseError(result.error);
    } else {
      setIsExpenseModalOpen(false);
      setExpenseFormData({
        title: '',
        amount: '',
        category: 'Rent',
        expense_date: new Date().toISOString().split('T')[0],
        notes: '',
      });
      fetchData();
    }
  };

  const handleExpenseDelete = async (id) => {
    if (!isOwner) return;
    if (window.confirm('Delete this expense record?')) {
      const result = await expensesApi.delete({ id, userRole: user?.role });
      if (result.success) {
        fetchData();
      } else {
        alert(result.error || 'Failed to delete expense');
      }
    }
  };

  const handlePrintReceipt = (payment) => {
    printApi.receipt({
      payment_id: payment.id,
      client_name: payment.client_name,
      client_code: payment.client_code,
      package_name: payment.package_title || payment.type,
      paid_amount: payment.amount,
      payment_date: payment.paid_at?.split(' ')[0],
    });
  };

  return {
    timeframe,
    setTimeframe,
    customMonth,
    setCustomMonth,
    activeTab,
    setActiveTab,
    summary,
    payments,
    expenses,
    distribution,
    metrics,
    loading,
    isExpenseModalOpen,
    setIsExpenseModalOpen,
    expenseFormData,
    setExpenseFormData,
    expenseError,
    categories: EXPENSE_CATEGORIES,
    fetchData,
    handleExpenseSubmit,
    handleExpenseDelete,
    handlePrintReceipt,
  };
}
