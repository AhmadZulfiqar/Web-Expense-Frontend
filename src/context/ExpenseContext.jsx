import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

const ExpenseContext = createContext(null);

const rawEnvUrl = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
const API_URL = rawEnvUrl
  ? rawEnvUrl.endsWith('/api')
    ? rawEnvUrl
    : `${rawEnvUrl}/api`
  : `http://${window.location.hostname || 'localhost'}:5000/api`;
const TOKEN_KEY = 'expense_tracker_token';

const EXPENSE_CATEGORIES = [
  'Food & Dining',
  'Fuel',
  'Bills',
  'Shopping',
  'Transport',
  'Entertainment',
  'Health',
  'Personal',
  'General',
];

const ACCOUNT_TYPES = [
  { label: 'Bank Account', value: 'BANK' },
  { label: 'Digital Wallet (EasyPaisa / JazzCash)', value: 'WALLET' },
  { label: 'Physical Cash', value: 'CASH' },
];

const ACCOUNT_COLORS = [
  { name: 'Indigo', value: '#4f46e5' },
  { name: 'Emerald', value: '#10b981' },
  { name: 'Sky', value: '#0ea5e9' },
  { name: 'Amber', value: '#f59e0b' },
  { name: 'Rose', value: '#f43f5e' },
  { name: 'Violet', value: '#8b5cf6' },
];

const SNAPSHOT_CACHE_KEY = 'spendwise_wallet_snapshots';

const roundCurrency = (num) => Math.round((Number(num) + Number.EPSILON) * 100) / 100;

const buildClientWalletSnapshots = (accountsList = [], deltasById = {}) => {
  const before = (accountsList || []).map((acc) => ({
    accountId: acc._id,
    name: acc.name,
    type: acc.type,
    balance: roundCurrency(acc.balance),
  }));
  const after = before.map((w) => ({
    ...w,
    balance: roundCurrency(w.balance + Number(deltasById[String(w.accountId)] || 0)),
  }));
  return { before, after };
};

const readSnapshotCache = () => {
  try {
    const raw = localStorage.getItem(SNAPSHOT_CACHE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

const cacheWalletSnapshot = (txId, walletSnapshots) => {
  if (!txId || !walletSnapshots?.before?.length) return;
  try {
    const cache = readSnapshotCache();
    cache[String(txId)] = walletSnapshots;
    localStorage.setItem(SNAPSHOT_CACHE_KEY, JSON.stringify(cache));
  } catch {
    // Ignore storage errors
  }
};

const mergeCachedSnapshots = (items = []) => {
  const cache = readSnapshotCache();
  return (items || []).map((item) => {
    if (item?.walletSnapshots?.before?.length) return item;
    const cached = cache[String(item?._id)];
    return cached ? { ...item, walletSnapshots: cached } : item;
  });
};

const formatLocalTime12h = (d = new Date()) => {
  const hours24 = d.getHours();
  const minutes = String(d.getMinutes()).padStart(2, '0');
  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 || 12;
  return `${hours12}:${minutes} ${period}`;
};

const formatCurrency = (amount) => {
  const num = Number(amount || 0);
  const hasDecimals = Math.abs(num % 1) > 0.001;
  return new Intl.NumberFormat('en-PK', {
    style: 'currency',
    currency: 'PKR',
    currencyDisplay: 'code',
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(num);
};

async function apiRequest(path, { method = 'GET', body, token } = {}) {
  const authToken = token ?? localStorage.getItem(TOKEN_KEY);
  const headers = { 'Content-Type': 'application/json' };
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export function ExpenseProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(() =>
    Boolean(localStorage.getItem(TOKEN_KEY))
  );
  const [accounts, setAccounts] = useState([]);
  const [netTotal, setNetTotal] = useState(0);
  const [accountTransactions, setAccountTransactions] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [loans, setLoans] = useState([]);
  const [loanSummary, setLoanSummary] = useState({
    totalToReceive: 0,
    totalToPay: 0,
  });
  const [budgetSummary, setBudgetSummary] = useState({
    monthlyAllowance: 4000,
    monthlyTotal: 0,
    monthlySpent: 0,
    monthlyLeft: 0,
    realSavings: 0,
    previousSavings: 0,
    currentMonthOpeningAllowance: 0,
  });
  const [dataLoading, setDataLoading] = useState(false);

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
    setAccounts([]);
    setNetTotal(0);
    setAccountTransactions([]);
    setExpenses([]);
    setLoans([]);
    setLoanSummary({ totalToReceive: 0, totalToPay: 0 });
    setBudgetSummary({
      monthlyAllowance: 4000,
      monthlyTotal: 0,
      monthlySpent: 0,
      monthlyLeft: 0,
      realSavings: 0,
      previousSavings: 0,
      currentMonthOpeningAllowance: 0,
    });
  }, []);

  const refreshAccounts = useCallback(async () => {
    const data = await apiRequest('/accounts');
    setAccounts(data.accounts || []);
    setNetTotal(Number(data.netTotal || 0));
    return data;
  }, []);

  const refreshAccountTransactions = useCallback(async () => {
    const data = await apiRequest('/accounts/transactions');
    setAccountTransactions(mergeCachedSnapshots(data.transactions || []));
    return data;
  }, []);

  const refreshBudgetSummary = useCallback(async () => {
    const data = await apiRequest('/analytics/budget');
    if (data.budgetSummary) {
      setBudgetSummary(data.budgetSummary);
    }
    return data;
  }, []);

  const refreshLoans = useCallback(async () => {
    const data = await apiRequest('/loans');
    setLoans(data.loans || []);
    setLoanSummary(data.summary || { totalToReceive: 0, totalToPay: 0 });
    return data;
  }, []);

  const refreshExpenses = useCallback(async (filters = {}) => {
    const params = new URLSearchParams();
    if (filters.startDate) params.set('startDate', filters.startDate);
    if (filters.endDate) params.set('endDate', filters.endDate);
    if (filters.accountId && filters.accountId !== 'ALL') {
      params.set('accountId', filters.accountId);
    }
    if (filters.category && filters.category !== 'ALL') {
      params.set('category', filters.category);
    }

    const qs = params.toString();
    const data = await apiRequest(`/expenses${qs ? `?${qs}` : ''}`);
    setExpenses(mergeCachedSnapshots(data.expenses || []));
    return data;
  }, []);

  const loadAllData = useCallback(async () => {
    setDataLoading(true);
    try {
      await Promise.allSettled([
        refreshAccounts(),
        refreshAccountTransactions(),
        refreshExpenses(),
        refreshBudgetSummary(),
        refreshLoans(),
      ]);
    } finally {
      setDataLoading(false);
    }
  }, [
    refreshAccounts,
    refreshAccountTransactions,
    refreshExpenses,
    refreshBudgetSummary,
    refreshLoans,
  ]);

  useEffect(() => {
    let active = true;
    const token = localStorage.getItem(TOKEN_KEY);

    if (!token) {
      return;
    }

    (async () => {
      try {
        const meData = await apiRequest('/auth/me', { token });
        if (!active) return;
        setUser(meData.user);
        await loadAllData();
      } catch (err) {
        if (active && err?.status === 401) {
          clearSession();
        }
      } finally {
        if (active) setAuthLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [clearSession, loadAllData]);

  const register = async ({ name, email, password }) => {
    try {
      const data = await apiRequest('/auth/register', {
        method: 'POST',
        body: { name, email, password },
      });
      localStorage.setItem(TOKEN_KEY, data.token);
      setUser(data.user);
      await loadAllData();
      return { ok: true };
    } catch (error) {
      return { ok: false, error: error.message };
    }
  };

  const login = async ({ email, password }) => {
    try {
      const data = await apiRequest('/auth/login', {
        method: 'POST',
        body: { email, password },
      });
      localStorage.setItem(TOKEN_KEY, data.token);
      setUser(data.user);
      await loadAllData();
      return { ok: true };
    } catch (error) {
      return { ok: false, error: error.message };
    }
  };

  const logout = () => {
    clearSession();
  };

  const createAccount = async ({ name, type, balance, color }) => {
    try {
      await apiRequest('/accounts', {
        method: 'POST',
        body: { name, type, balance: Number(balance || 0), color },
      });
      await Promise.all([refreshAccounts(), refreshBudgetSummary()]);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: error.message };
    }
  };

  const depositToAccount = async (
    accountId,
    { amount, description, category, date, fundSource = 'allowance', time }
  ) => {
    try {
      const numericAmount = Number(amount);
      const clientWalletSnapshots = buildClientWalletSnapshots(accounts, {
        [String(accountId)]: numericAmount,
      });
      const data = await apiRequest(`/accounts/${accountId}/deposit`, {
        method: 'POST',
        body: {
          amount: numericAmount,
          description,
          category,
          date,
          fundSource,
          time: time || formatLocalTime12h(),
          walletSnapshots: clientWalletSnapshots,
        },
      });
      cacheWalletSnapshot(
        data?.transaction?._id,
        data?.transaction?.walletSnapshots?.before?.length
          ? data.transaction.walletSnapshots
          : clientWalletSnapshots
      );
      await Promise.all([
        refreshAccounts(),
        refreshAccountTransactions(),
        refreshBudgetSummary(),
      ]);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: error.message };
    }
  };

  const withdrawFromAccount = async (
    accountId,
    { amount, description, category, date, fundSource = 'allowance', time }
  ) => {
    try {
      const numericAmount = Number(amount);
      const clientWalletSnapshots = buildClientWalletSnapshots(accounts, {
        [String(accountId)]: -numericAmount,
      });
      const data = await apiRequest(`/accounts/${accountId}/withdraw`, {
        method: 'POST',
        body: {
          amount: numericAmount,
          description,
          category,
          date,
          fundSource,
          time: time || formatLocalTime12h(),
          walletSnapshots: clientWalletSnapshots,
        },
      });
      cacheWalletSnapshot(
        data?.transaction?._id,
        data?.transaction?.walletSnapshots?.before?.length
          ? data.transaction.walletSnapshots
          : clientWalletSnapshots
      );
      await Promise.all([
        refreshAccounts(),
        refreshAccountTransactions(),
        refreshBudgetSummary(),
      ]);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: error.message };
    }
  };

  const transferFunds = async ({
    fromAccountId,
    toAccountId,
    amount,
    description,
    date,
    time,
  }) => {
    try {
      const numericAmount = Number(amount);
      const clientWalletSnapshots = buildClientWalletSnapshots(accounts, {
        [String(fromAccountId)]: -numericAmount,
        [String(toAccountId)]: numericAmount,
      });
      const data = await apiRequest('/accounts/transfer', {
        method: 'POST',
        body: {
          fromAccountId,
          toAccountId,
          amount: numericAmount,
          description,
          date,
          time: time || formatLocalTime12h(),
          walletSnapshots: clientWalletSnapshots,
        },
      });
      cacheWalletSnapshot(
        data?.transaction?._id,
        data?.transaction?.walletSnapshots?.before?.length
          ? data.transaction.walletSnapshots
          : clientWalletSnapshots
      );
      await Promise.all([refreshAccounts(), refreshAccountTransactions()]);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: error.message };
    }
  };

  const deleteAccount = async (accountId) => {
    try {
      await apiRequest(`/accounts/${accountId}`, { method: 'DELETE' });
      await Promise.all([refreshAccounts(), refreshBudgetSummary()]);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: error.message };
    }
  };

  const addExpense = async ({
    accountId,
    amount,
    category,
    description,
    date,
    fundSource = 'allowance',
    time,
  }) => {
    try {
      const numericAmount = Number(amount);
      const expenseTime = time || formatLocalTime12h();
      const clientWalletSnapshots = buildClientWalletSnapshots(accounts, {
        [String(accountId)]: -numericAmount,
      });
      const data = await apiRequest('/expenses', {
        method: 'POST',
        body: {
          accountId,
          amount: numericAmount,
          category,
          description,
          date,
          fundSource,
          time: expenseTime,
          walletSnapshots: clientWalletSnapshots,
        },
      });
      cacheWalletSnapshot(
        data?.expense?._id,
        data?.expense?.walletSnapshots?.before?.length
          ? data.expense.walletSnapshots
          : clientWalletSnapshots
      );
      await Promise.all([
        refreshAccounts(),
        refreshExpenses(),
        refreshBudgetSummary(),
      ]);
      return { ok: true, expense: data.expense };
    } catch (error) {
      return { ok: false, error: error.message };
    }
  };

  const updateExpense = async (
    id,
    { accountId, amount, category, description, date, fundSource = 'allowance', time }
  ) => {
    try {
      const numericAmount = Number(amount);
      const body = {
        accountId,
        amount: numericAmount,
        category,
        description,
        date,
        fundSource,
      };
      if (time !== undefined) {
        body.time = time;
      }
      const data = await apiRequest(`/expenses/${id}`, {
        method: 'PUT',
        body,
      });
      const existingExp = expenses.find((e) => String(e._id) === String(id));
      if (data?.expense?.walletSnapshots?.before?.length) {
        cacheWalletSnapshot(id, data.expense.walletSnapshots);
      } else if (existingExp?.walletSnapshots?.before?.length) {
        const updatedAfter = existingExp.walletSnapshots.before.map((w) => ({
          ...w,
          balance:
            String(w.accountId) === String(accountId)
              ? roundCurrency(w.balance - numericAmount)
              : roundCurrency(w.balance),
        }));
        cacheWalletSnapshot(id, {
          before: existingExp.walletSnapshots.before,
          after: updatedAfter,
        });
      }
      await Promise.all([
        refreshAccounts(),
        refreshExpenses(),
        refreshBudgetSummary(),
      ]);
      return { ok: true, expense: data.expense };
    } catch (error) {
      return { ok: false, error: error.message };
    }
  };

  const deleteExpense = async (id) => {
    try {
      await apiRequest(`/expenses/${id}`, { method: 'DELETE' });
      await Promise.all([
        refreshAccounts(),
        refreshExpenses(),
        refreshBudgetSummary(),
      ]);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: error.message };
    }
  };

  const saveBudgetSetup = async ({
    monthlyAllowance,
    previousSavings,
    currentMonthOpeningAllowance,
  }) => {
    try {
      const body = {};
      if (monthlyAllowance !== undefined) {
        body.monthlyAllowance = Number(monthlyAllowance);
      }
      if (previousSavings !== undefined) {
        body.previousSavings = Number(previousSavings);
      }
      if (currentMonthOpeningAllowance !== undefined) {
        body.currentMonthOpeningAllowance = Number(currentMonthOpeningAllowance);
      }

      const data = await apiRequest('/auth/budget-setup', {
        method: 'PATCH',
        body,
      });
      if (data.user) setUser(data.user);
      await refreshBudgetSummary();
      return { ok: true };
    } catch (error) {
      return { ok: false, error: error.message };
    }
  };

  const updateMonthlyAllowance = async (monthlyAllowance) =>
    saveBudgetSetup({ monthlyAllowance });

  const fetchAnalyticsSummary = useCallback(async (period = 'monthly', month = '') => {
    const params = new URLSearchParams({ period });
    if (month) params.set('month', month);
    return apiRequest(`/analytics/summary?${params.toString()}`);
  }, []);

  const createLoan = async ({
    type,
    personName,
    amount,
    walletId,
    fundSource = 'allowance',
    date,
    note,
  }) => {
    try {
      const numericAmount = Number(amount);
      const targetAccountId =
        walletId || accounts.find((acc) => acc.type === 'CASH')?._id || '';
      const clientWalletSnapshots = buildClientWalletSnapshots(
        accounts,
        targetAccountId
          ? { [String(targetAccountId)]: type === 'given' ? -numericAmount : numericAmount }
          : {}
      );
      const data = await apiRequest('/loans', {
        method: 'POST',
        body: {
          type,
          personName,
          amount: numericAmount,
          walletId: walletId || null,
          fundSource,
          date,
          note,
          walletSnapshots: clientWalletSnapshots,
        },
      });
      cacheWalletSnapshot(
        data?.transaction?._id,
        data?.transaction?.walletSnapshots?.before?.length
          ? data.transaction.walletSnapshots
          : clientWalletSnapshots
      );
      await Promise.all([
        refreshAccounts(),
        refreshAccountTransactions(),
        refreshBudgetSummary(),
        refreshLoans(),
      ]);
      return { ok: true, loan: data.loan };
    } catch (error) {
      return { ok: false, error: error.message };
    }
  };

  const repayLoan = async (loanId, { amount, walletId, date, note }) => {
    try {
      const numericAmount = Number(amount);
      const loanObj = loans.find((l) => String(l._id) === String(loanId));
      const resolvedWalletId =
        walletId !== undefined ? walletId : loanObj?.walletId?._id || loanObj?.walletId;
      const targetAccountId =
        resolvedWalletId || accounts.find((acc) => acc.type === 'CASH')?._id || '';
      const deltaSign = loanObj?.type === 'given' ? 1 : -1;
      const clientWalletSnapshots = buildClientWalletSnapshots(
        accounts,
        targetAccountId ? { [String(targetAccountId)]: deltaSign * numericAmount } : {}
      );
      const data = await apiRequest(`/loans/${loanId}/repay`, {
        method: 'POST',
        body: {
          amount: numericAmount,
          walletId: walletId || null,
          date,
          note,
          walletSnapshots: clientWalletSnapshots,
        },
      });
      cacheWalletSnapshot(
        data?.transaction?._id,
        data?.transaction?.walletSnapshots?.before?.length
          ? data.transaction.walletSnapshots
          : clientWalletSnapshots
      );
      await Promise.all([
        refreshAccounts(),
        refreshAccountTransactions(),
        refreshBudgetSummary(),
        refreshLoans(),
      ]);
      return { ok: true, loan: data.loan };
    } catch (error) {
      return { ok: false, error: error.message };
    }
  };

  const deleteLoan = async (loanId) => {
    try {
      await apiRequest(`/loans/${loanId}`, { method: 'DELETE' });
      await refreshLoans();
      return { ok: true };
    } catch (error) {
      return { ok: false, error: error.message };
    }
  };

  const derived = useMemo(() => {
    const cash = roundCurrency(
      accounts
        .filter((acc) => acc.type === 'CASH')
        .reduce((sum, acc) => sum + Number(acc.balance || 0), 0)
    );
    const wallets = accounts.filter((acc) => acc.type !== 'CASH');
    const totalWalletBalance = roundCurrency(
      wallets.reduce((sum, acc) => sum + Number(acc.balance || 0), 0)
    );
    const totalBalance = roundCurrency(netTotal);
    const totalSpent = roundCurrency(
      expenses.reduce((sum, exp) => sum + Number(exp.amount || 0), 0)
    );

    const now = new Date();
    const currentMonthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const thisMonthSpent = roundCurrency(
      expenses
        .filter((exp) => String(exp.date || '').startsWith(currentMonthPrefix))
        .reduce((sum, exp) => sum + Number(exp.amount || 0), 0)
    );

    const categoryMap = {};
    for (const exp of expenses) {
      const cat = exp.category || 'General';
      categoryMap[cat] = roundCurrency((categoryMap[cat] || 0) + Number(exp.amount || 0));
    }

    const categoryTotals = Object.entries(categoryMap)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);

    const getSourceName = (accountField) => {
      if (!accountField) return 'Unknown Account';
      if (typeof accountField === 'object' && accountField.name) {
        return accountField.name;
      }
      const match = accounts.find((a) => a._id === accountField);
      return match?.name || 'Removed Account';
    };

    return {
      cash,
      wallets,
      totalWalletBalance,
      totalBalance,
      totalSpent,
      thisMonthSpent,
      categoryTotals,
      getSourceName,
    };
  }, [accounts, netTotal, expenses]);

  const value = {
    user,
    authLoading,
    dataLoading,
    accounts,
    accountTransactions,
    expenses,
    loans,
    loanSummary,
    budgetSummary,
    categories: EXPENSE_CATEGORIES,
    accountTypes: ACCOUNT_TYPES,
    accountColors: ACCOUNT_COLORS,
    formatCurrency,
    ...derived,
    register,
    login,
    logout,
    refreshAccounts,
    refreshAccountTransactions,
    refreshExpenses,
    refreshBudgetSummary,
    refreshLoans,
    createAccount,
    depositToAccount,
    withdrawFromAccount,
    transferFunds,
    deleteAccount,
    addExpense,
    updateExpense,
    deleteExpense,
    createLoan,
    repayLoan,
    deleteLoan,
    saveBudgetSetup,
    updateMonthlyAllowance,
    fetchAnalyticsSummary,
  };

  return <ExpenseContext.Provider value={value}>{children}</ExpenseContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useExpense() {
  const ctx = useContext(ExpenseContext);
  if (!ctx) {
    throw new Error('useExpense must be used within an ExpenseProvider');
  }
  return ctx;
}
