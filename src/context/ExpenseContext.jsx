import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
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
  'Personal Dining',
  'Social Dining',
  'Office Meals (Self)',
  'Office Meals (Family)',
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

const DEFAULT_BUDGET_SUMMARY = {
  netBalance: 0,
  monthlyAllowance: 4000,
  previousSavings: 0,
  realSavings: 0,
  currentMonthTotal: 0,
  monthlyTotal: 0,
  monthlySpent: 0,
  monthlyWithdrawn: 0,
  monthlyDeposited: 0,
  monthlyLeft: 0,
  combinedAvailable: 0,
};

const cloneState = (val) => JSON.parse(JSON.stringify(val));

const recomputeOptimisticBudget = ({
  nextAccounts = [],
  nextExpenses = [],
  nextAccountTransactions = [],
  prevBudget = DEFAULT_BUDGET_SUMMARY,
  overridePreviousSavings,
}) => {
  const netBalance = roundCurrency(
    nextAccounts.reduce((sum, acc) => sum + Number(acc.balance || 0), 0)
  );
  const now = new Date();
  const monthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const inCurrentMonth = (dateVal) => String(dateVal || '').startsWith(monthPrefix);

  const monthlySpent = roundCurrency(
    nextExpenses
      .filter((e) => inCurrentMonth(e.date))
      .reduce((sum, e) => sum + Number(e.amount || 0), 0)
  );

  const monthlyWithdrawn = roundCurrency(
    nextAccountTransactions
      .filter(
        (t) =>
          inCurrentMonth(t.date) &&
          ['WITHDRAWAL', 'WITHDRAW', 'CASH_WITHDRAW'].includes(
            String(t.type || '').toUpperCase()
          )
      )
      .reduce((sum, t) => sum + Number(t.amount || 0), 0)
  );

  const monthlyDeposited = roundCurrency(
    nextAccountTransactions
      .filter(
        (t) =>
          inCurrentMonth(t.date) &&
          ['DEPOSIT', 'CASH_ADD'].includes(String(t.type || '').toUpperCase())
      )
      .reduce((sum, t) => sum + Number(t.amount || 0), 0)
  );

  const previousSavings = roundCurrency(
    overridePreviousSavings !== undefined
      ? Number(overridePreviousSavings || 0)
      : Number(prevBudget?.previousSavings || 0)
  );
  const monthlyLeft = roundCurrency(netBalance - previousSavings);
  const currentMonthTotal = roundCurrency(Math.max(0, monthlyLeft) + monthlySpent);
  const realSavings = roundCurrency(Math.min(previousSavings, Math.max(0, netBalance)));
  const combinedAvailable = roundCurrency(Math.max(0, netBalance));

  return {
    ...prevBudget,
    netBalance,
    previousSavings,
    realSavings,
    currentMonthTotal,
    monthlyTotal: currentMonthTotal,
    monthlySpent,
    monthlyWithdrawn,
    monthlyDeposited,
    monthlyLeft,
    combinedAvailable,
  };
};

const recomputeLoanSummary = (nextLoans = []) => {
  let totalToReceive = 0;
  let totalToPay = 0;
  for (const loan of nextLoans) {
    if (loan.status === 'settled') continue;
    const remaining = roundCurrency(
      Math.max(0, Number(loan.amount || 0) - Number(loan.paidAmount || 0))
    );
    if (loan.type === 'given') {
      totalToReceive = roundCurrency(totalToReceive + remaining);
    } else if (loan.type === 'taken') {
      totalToPay = roundCurrency(totalToPay + remaining);
    }
  }
  return { totalToReceive, totalToPay };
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
  const [budgetSummary, setBudgetSummary] = useState(DEFAULT_BUDGET_SUMMARY);
  const [dataLoading, setDataLoading] = useState(false);
  const [pendingSyncCount, setPendingSyncCount] = useState(0);
  const [syncError, setSyncError] = useState('');
  const syncTimerRef = useRef(null);

  const clearSyncError = useCallback(() => {
    if (syncTimerRef.current) {
      clearTimeout(syncTimerRef.current);
      syncTimerRef.current = null;
    }
    setSyncError('');
  }, []);

  const showSyncError = useCallback((message) => {
    if (syncTimerRef.current) {
      clearTimeout(syncTimerRef.current);
    }
    setSyncError(message || 'Changes could not be saved and were reverted.');
    syncTimerRef.current = setTimeout(() => {
      setSyncError('');
      syncTimerRef.current = null;
    }, 5500);
  }, []);

  const captureSnapshot = useCallback(
    () =>
      cloneState({
        accounts,
        netTotal,
        accountTransactions,
        expenses,
        budgetSummary,
        loans,
        loanSummary,
      }),
    [accounts, netTotal, accountTransactions, expenses, budgetSummary, loans, loanSummary]
  );

  const restoreSnapshot = useCallback(
    (snapshot, errorMessage) => {
      if (!snapshot) return;
      setAccounts(snapshot.accounts || []);
      setNetTotal(Number(snapshot.netTotal || 0));
      setAccountTransactions(snapshot.accountTransactions || []);
      setExpenses(snapshot.expenses || []);
      setBudgetSummary(snapshot.budgetSummary || DEFAULT_BUDGET_SUMMARY);
      setLoans(snapshot.loans || []);
      setLoanSummary(snapshot.loanSummary || { totalToReceive: 0, totalToPay: 0 });
      showSyncError(errorMessage);
    },
    [showSyncError]
  );

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
    setAccounts([]);
    setNetTotal(0);
    setAccountTransactions([]);
    setExpenses([]);
    setLoans([]);
    setLoanSummary({ totalToReceive: 0, totalToPay: 0 });
    setBudgetSummary(DEFAULT_BUDGET_SUMMARY);
    setPendingSyncCount(0);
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

  const loginWithGoogle = async (idToken) => {
    try {
      const data = await apiRequest('/auth/google', {
        method: 'POST',
        body: { idToken },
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
    const snapshot = captureSnapshot();
    const tempId = `temp_${Date.now()}`;
    const numBalance = roundCurrency(Number(balance || 0));
    const optimisticAccount = {
      _id: tempId,
      name: String(name || '').trim(),
      type,
      balance: numBalance,
      color: color || '#4f46e5',
      isPendingSync: true,
    };
    const nextAccounts = [...accounts, optimisticAccount];
    const nextNet = roundCurrency(
      nextAccounts.reduce((s, a) => s + Number(a.balance || 0), 0)
    );
    setAccounts(nextAccounts);
    setNetTotal(nextNet);
    setBudgetSummary((prev) =>
      recomputeOptimisticBudget({
        nextAccounts,
        nextExpenses: expenses,
        nextAccountTransactions: accountTransactions,
        prevBudget: prev,
      })
    );

    setPendingSyncCount((c) => c + 1);
    try {
      const data = await apiRequest('/accounts', {
        method: 'POST',
        body: { name, type, balance: numBalance, color },
      });
      if (data?.account) {
        setAccounts((prev) =>
          prev.map((a) =>
            a._id === tempId ? { ...data.account, isPendingSync: false } : a
          )
        );
      }
      await Promise.all([refreshAccounts(), refreshBudgetSummary()]);
      return { ok: true };
    } catch (error) {
      restoreSnapshot(snapshot, error.message);
      return { ok: false, error: error.message };
    } finally {
      setPendingSyncCount((c) => Math.max(0, c - 1));
    }
  };

  const depositToAccount = async (accountId, payload, legacyNote = '') => {
    const opts =
      typeof payload === 'object' && payload !== null
        ? payload
        : { amount: payload, note: legacyNote };
    const {
      amount,
      kind = '',
      note = '',
      description,
      category,
      date,
      fundSource = 'allowance',
      time,
    } = opts;
    const trimmedKind = typeof kind === 'string' ? kind.trim() : '';
    const trimmedNote = typeof note === 'string' ? note.trim() : '';
    const snapshot = captureSnapshot();
    const numericAmount = roundCurrency(Number(amount));
    const txTime = time || formatLocalTime12h();
    const tempId = `temp_${Date.now()}`;
    const clientWalletSnapshots = buildClientWalletSnapshots(accounts, {
      [String(accountId)]: numericAmount,
    });
    const targetAcc = accounts.find((a) => String(a._id) === String(accountId));
    const nextAccounts = accounts.map((a) =>
      String(a._id) === String(accountId)
        ? { ...a, balance: roundCurrency(Number(a.balance || 0) + numericAmount) }
        : a
    );
    const nextNet = roundCurrency(
      nextAccounts.reduce((s, a) => s + Number(a.balance || 0), 0)
    );
    const optimisticTx = {
      _id: tempId,
      accountId: targetAcc
        ? { _id: targetAcc._id, name: targetAcc.name, type: targetAcc.type }
        : accountId,
      type: 'DEPOSIT',
      amount: numericAmount,
      fundSource,
      category: category || 'Deposit',
      kind: trimmedKind,
      note: trimmedNote,
      description:
        (typeof description === 'string' && description.trim()) ||
        trimmedNote ||
        `Deposit to ${targetAcc?.name || 'Account'}`,
      date: date || new Date().toISOString(),
      time: txTime,
      createdAt: new Date().toISOString(),
      walletSnapshots: clientWalletSnapshots,
      isPendingSync: true,
    };
    const nextTxs = [optimisticTx, ...accountTransactions];

    setAccounts(nextAccounts);
    setNetTotal(nextNet);
    setAccountTransactions(nextTxs);
    setBudgetSummary((prev) =>
      recomputeOptimisticBudget({
        nextAccounts,
        nextExpenses: expenses,
        nextAccountTransactions: nextTxs,
        prevBudget: prev,
      })
    );

    setPendingSyncCount((c) => c + 1);
    try {
      const data = await apiRequest(`/accounts/${accountId}/deposit`, {
        method: 'POST',
        body: {
          amount: numericAmount,
          kind: trimmedKind,
          note: trimmedNote,
          description:
            (typeof description === 'string' && description.trim()) || trimmedNote,
          category,
          date,
          fundSource,
          time: txTime,
          walletSnapshots: clientWalletSnapshots,
        },
      });
      cacheWalletSnapshot(
        data?.transaction?._id,
        data?.transaction?.walletSnapshots?.before?.length
          ? data.transaction.walletSnapshots
          : clientWalletSnapshots
      );
      if (data?.transaction) {
        setAccountTransactions((prev) =>
          prev.map((t) =>
            t._id === tempId ? { ...data.transaction, isPendingSync: false } : t
          )
        );
      }
      await Promise.all([
        refreshAccounts(),
        refreshAccountTransactions(),
        refreshBudgetSummary(),
      ]);
      return { ok: true };
    } catch (error) {
      restoreSnapshot(snapshot, error.message);
      return { ok: false, error: error.message };
    } finally {
      setPendingSyncCount((c) => Math.max(0, c - 1));
    }
  };

  const withdrawFromAccount = async (accountId, payload, legacyNote = '') => {
    const opts =
      typeof payload === 'object' && payload !== null
        ? payload
        : { amount: payload, note: legacyNote };
    const {
      amount,
      kind = '',
      note = '',
      description,
      category,
      date,
      fundSource = 'allowance',
      time,
    } = opts;
    const trimmedKind = typeof kind === 'string' ? kind.trim() : '';
    const trimmedNote = typeof note === 'string' ? note.trim() : '';
    const snapshot = captureSnapshot();
    const numericAmount = roundCurrency(Number(amount));
    const txTime = time || formatLocalTime12h();
    const tempId = `temp_${Date.now()}`;
    const clientWalletSnapshots = buildClientWalletSnapshots(accounts, {
      [String(accountId)]: -numericAmount,
    });
    const targetAcc = accounts.find((a) => String(a._id) === String(accountId));
    const nextAccounts = accounts.map((a) =>
      String(a._id) === String(accountId)
        ? { ...a, balance: roundCurrency(Number(a.balance || 0) - numericAmount) }
        : a
    );
    const nextNet = roundCurrency(
      nextAccounts.reduce((s, a) => s + Number(a.balance || 0), 0)
    );
    const optimisticTx = {
      _id: tempId,
      accountId: targetAcc
        ? { _id: targetAcc._id, name: targetAcc.name, type: targetAcc.type }
        : accountId,
      type: 'WITHDRAWAL',
      amount: numericAmount,
      fundSource: 'allowance',
      category: category || 'Withdrawal',
      kind: trimmedKind,
      note: trimmedNote,
      description:
        (typeof description === 'string' && description.trim()) ||
        trimmedNote ||
        `Withdrawal from ${targetAcc?.name || 'Account'}`,
      date: date || new Date().toISOString(),
      time: txTime,
      createdAt: new Date().toISOString(),
      walletSnapshots: clientWalletSnapshots,
      isPendingSync: true,
    };
    const nextTxs = [optimisticTx, ...accountTransactions];

    setAccounts(nextAccounts);
    setNetTotal(nextNet);
    setAccountTransactions(nextTxs);
    setBudgetSummary((prev) =>
      recomputeOptimisticBudget({
        nextAccounts,
        nextExpenses: expenses,
        nextAccountTransactions: nextTxs,
        prevBudget: prev,
      })
    );

    setPendingSyncCount((c) => c + 1);
    try {
      const data = await apiRequest(`/accounts/${accountId}/withdraw`, {
        method: 'POST',
        body: {
          amount: numericAmount,
          kind: trimmedKind,
          note: trimmedNote,
          description:
            (typeof description === 'string' && description.trim()) || trimmedNote,
          category,
          date,
          fundSource,
          time: txTime,
          walletSnapshots: clientWalletSnapshots,
        },
      });
      cacheWalletSnapshot(
        data?.transaction?._id,
        data?.transaction?.walletSnapshots?.before?.length
          ? data.transaction.walletSnapshots
          : clientWalletSnapshots
      );
      if (data?.transaction) {
        setAccountTransactions((prev) =>
          prev.map((t) =>
            t._id === tempId ? { ...data.transaction, isPendingSync: false } : t
          )
        );
      }
      await Promise.all([
        refreshAccounts(),
        refreshAccountTransactions(),
        refreshBudgetSummary(),
      ]);
      return { ok: true };
    } catch (error) {
      restoreSnapshot(snapshot, error.message);
      return { ok: false, error: error.message };
    } finally {
      setPendingSyncCount((c) => Math.max(0, c - 1));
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
    const snapshot = captureSnapshot();
    const numericAmount = roundCurrency(Number(amount));
    const txTime = time || formatLocalTime12h();
    const tempId = `temp_${Date.now()}`;
    const clientWalletSnapshots = buildClientWalletSnapshots(accounts, {
      [String(fromAccountId)]: -numericAmount,
      [String(toAccountId)]: numericAmount,
    });
    const fromAcc = accounts.find((a) => String(a._id) === String(fromAccountId));
    const toAcc = accounts.find((a) => String(a._id) === String(toAccountId));
    const nextAccounts = accounts.map((a) => {
      if (String(a._id) === String(fromAccountId)) {
        return { ...a, balance: roundCurrency(Number(a.balance || 0) - numericAmount) };
      }
      if (String(a._id) === String(toAccountId)) {
        return { ...a, balance: roundCurrency(Number(a.balance || 0) + numericAmount) };
      }
      return a;
    });
    const optimisticTx = {
      _id: tempId,
      accountId: fromAcc
        ? { _id: fromAcc._id, name: fromAcc.name, type: fromAcc.type }
        : fromAccountId,
      toAccountId: toAcc
        ? { _id: toAcc._id, name: toAcc.name, type: toAcc.type }
        : toAccountId,
      type: 'TRANSFER',
      amount: numericAmount,
      category: 'Transfer',
      description:
        description?.trim() ||
        `Transfer from ${fromAcc?.name || 'Source'} to ${toAcc?.name || 'Destination'}`,
      date: date || new Date().toISOString(),
      time: txTime,
      createdAt: new Date().toISOString(),
      walletSnapshots: clientWalletSnapshots,
      isPendingSync: true,
    };

    setAccounts(nextAccounts);
    setAccountTransactions((prev) => [optimisticTx, ...prev]);

    setPendingSyncCount((c) => c + 1);
    try {
      const data = await apiRequest('/accounts/transfer', {
        method: 'POST',
        body: {
          fromAccountId,
          toAccountId,
          amount: numericAmount,
          description,
          date,
          time: txTime,
          walletSnapshots: clientWalletSnapshots,
        },
      });
      cacheWalletSnapshot(
        data?.transaction?._id,
        data?.transaction?.walletSnapshots?.before?.length
          ? data.transaction.walletSnapshots
          : clientWalletSnapshots
      );
      if (data?.transaction) {
        setAccountTransactions((prev) =>
          prev.map((t) =>
            t._id === tempId ? { ...data.transaction, isPendingSync: false } : t
          )
        );
      }
      await Promise.all([refreshAccounts(), refreshAccountTransactions()]);
      return { ok: true };
    } catch (error) {
      restoreSnapshot(snapshot, error.message);
      return { ok: false, error: error.message };
    } finally {
      setPendingSyncCount((c) => Math.max(0, c - 1));
    }
  };

  const deleteAccount = async (accountId) => {
    const snapshot = captureSnapshot();
    const nextAccounts = accounts.filter((a) => String(a._id) !== String(accountId));
    const nextNet = roundCurrency(
      nextAccounts.reduce((s, a) => s + Number(a.balance || 0), 0)
    );
    setAccounts(nextAccounts);
    setNetTotal(nextNet);
    setBudgetSummary((prev) =>
      recomputeOptimisticBudget({
        nextAccounts,
        nextExpenses: expenses,
        nextAccountTransactions: accountTransactions,
        prevBudget: prev,
      })
    );

    setPendingSyncCount((c) => c + 1);
    try {
      await apiRequest(`/accounts/${accountId}`, { method: 'DELETE' });
      await Promise.all([refreshAccounts(), refreshBudgetSummary()]);
      return { ok: true };
    } catch (error) {
      restoreSnapshot(snapshot, error.message);
      return { ok: false, error: error.message };
    } finally {
      setPendingSyncCount((c) => Math.max(0, c - 1));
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
    const snapshot = captureSnapshot();
    const numericAmount = roundCurrency(Number(amount));
    const expenseTime = time || formatLocalTime12h();
    const tempId = `temp_${Date.now()}`;
    const clientWalletSnapshots = buildClientWalletSnapshots(accounts, {
      [String(accountId)]: -numericAmount,
    });
    const targetAcc = accounts.find((a) => String(a._id) === String(accountId));
    const nextAccounts = accounts.map((a) =>
      String(a._id) === String(accountId)
        ? { ...a, balance: roundCurrency(Number(a.balance || 0) - numericAmount) }
        : a
    );
    const nextNet = roundCurrency(
      nextAccounts.reduce((s, a) => s + Number(a.balance || 0), 0)
    );
    const optimisticExpense = {
      _id: tempId,
      accountId: targetAcc
        ? { _id: targetAcc._id, name: targetAcc.name, type: targetAcc.type }
        : accountId,
      type: 'EXPENSE',
      amount: numericAmount,
      category: category || 'General',
      description: description?.trim() || '',
      date: date || new Date().toISOString(),
      fundSource,
      time: expenseTime,
      createdAt: new Date().toISOString(),
      walletSnapshots: clientWalletSnapshots,
      isPendingSync: true,
    };
    const nextExpenses = [optimisticExpense, ...expenses];

    setAccounts(nextAccounts);
    setNetTotal(nextNet);
    setExpenses(nextExpenses);
    setBudgetSummary((prev) =>
      recomputeOptimisticBudget({
        nextAccounts,
        nextExpenses,
        nextAccountTransactions: accountTransactions,
        prevBudget: prev,
      })
    );

    setPendingSyncCount((c) => c + 1);
    try {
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
      if (data?.expense) {
        setExpenses((prev) =>
          prev.map((e) =>
            e._id === tempId ? { ...data.expense, isPendingSync: false } : e
          )
        );
      }
      await Promise.all([
        refreshAccounts(),
        refreshExpenses(),
        refreshBudgetSummary(),
      ]);
      return { ok: true, expense: data.expense };
    } catch (error) {
      restoreSnapshot(snapshot, error.message);
      return { ok: false, error: error.message };
    } finally {
      setPendingSyncCount((c) => Math.max(0, c - 1));
    }
  };

  const updateExpense = async (
    id,
    { accountId, amount, category, description, date, fundSource = 'allowance', time }
  ) => {
    const snapshot = captureSnapshot();
    const numericAmount = roundCurrency(Number(amount));
    const existingExp = expenses.find((e) => String(e._id) === String(id));
    const oldAccountId = existingExp?.accountId?._id || existingExp?.accountId;
    const oldAmount = Number(existingExp?.amount || 0);
    const sameAccount = String(oldAccountId) === String(accountId);

    const nextAccounts = accounts.map((a) => {
      if (sameAccount && String(a._id) === String(accountId)) {
        const delta = roundCurrency(numericAmount - oldAmount);
        return { ...a, balance: roundCurrency(Number(a.balance || 0) - delta) };
      }
      if (!sameAccount && String(a._id) === String(oldAccountId)) {
        return { ...a, balance: roundCurrency(Number(a.balance || 0) + oldAmount) };
      }
      if (!sameAccount && String(a._id) === String(accountId)) {
        return { ...a, balance: roundCurrency(Number(a.balance || 0) - numericAmount) };
      }
      return a;
    });
    const nextNet = roundCurrency(
      nextAccounts.reduce((s, a) => s + Number(a.balance || 0), 0)
    );
    const targetAcc = nextAccounts.find((a) => String(a._id) === String(accountId));

    let updatedSnapshots = existingExp?.walletSnapshots || null;
    if (existingExp?.walletSnapshots?.before?.length) {
      updatedSnapshots = {
        before: existingExp.walletSnapshots.before,
        after: existingExp.walletSnapshots.before.map((w) => ({
          ...w,
          balance:
            String(w.accountId) === String(accountId)
              ? roundCurrency(w.balance - numericAmount)
              : roundCurrency(w.balance),
        })),
      };
    }

    const nextExpenses = expenses.map((e) =>
      String(e._id) === String(id)
        ? {
            ...e,
            accountId: targetAcc
              ? { _id: targetAcc._id, name: targetAcc.name, type: targetAcc.type }
              : accountId,
            amount: numericAmount,
            category: category || e.category,
            description: description !== undefined ? description : e.description,
            date: date || e.date,
            fundSource,
            time: time !== undefined ? time : e.time,
            walletSnapshots: updatedSnapshots,
          }
        : e
    );

    setAccounts(nextAccounts);
    setNetTotal(nextNet);
    setExpenses(nextExpenses);
    setBudgetSummary((prev) =>
      recomputeOptimisticBudget({
        nextAccounts,
        nextExpenses,
        nextAccountTransactions: accountTransactions,
        prevBudget: prev,
      })
    );

    setPendingSyncCount((c) => c + 1);
    try {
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
      if (data?.expense?.walletSnapshots?.before?.length) {
        cacheWalletSnapshot(id, data.expense.walletSnapshots);
      } else if (updatedSnapshots?.before?.length) {
        cacheWalletSnapshot(id, updatedSnapshots);
      }
      await Promise.all([
        refreshAccounts(),
        refreshExpenses(),
        refreshBudgetSummary(),
      ]);
      return { ok: true, expense: data.expense };
    } catch (error) {
      restoreSnapshot(snapshot, error.message);
      return { ok: false, error: error.message };
    } finally {
      setPendingSyncCount((c) => Math.max(0, c - 1));
    }
  };

  const deleteExpense = async (id) => {
    const snapshot = captureSnapshot();
    const targetExp = expenses.find((e) => String(e._id) === String(id));
    const linkedAccId = targetExp?.accountId?._id || targetExp?.accountId;
    const refundAmt = Number(targetExp?.amount || 0);

    const nextAccounts = accounts.map((a) =>
      String(a._id) === String(linkedAccId)
        ? { ...a, balance: roundCurrency(Number(a.balance || 0) + refundAmt) }
        : a
    );
    const nextNet = roundCurrency(
      nextAccounts.reduce((s, a) => s + Number(a.balance || 0), 0)
    );
    const nextExpenses = expenses.filter((e) => String(e._id) !== String(id));

    setAccounts(nextAccounts);
    setNetTotal(nextNet);
    setExpenses(nextExpenses);
    setBudgetSummary((prev) =>
      recomputeOptimisticBudget({
        nextAccounts,
        nextExpenses,
        nextAccountTransactions: accountTransactions,
        prevBudget: prev,
      })
    );

    setPendingSyncCount((c) => c + 1);
    try {
      await apiRequest(`/expenses/${id}`, { method: 'DELETE' });
      await Promise.all([
        refreshAccounts(),
        refreshExpenses(),
        refreshBudgetSummary(),
      ]);
      return { ok: true };
    } catch (error) {
      restoreSnapshot(snapshot, error.message);
      return { ok: false, error: error.message };
    } finally {
      setPendingSyncCount((c) => Math.max(0, c - 1));
    }
  };

  const saveBudgetSetup = async ({
    monthlyAllowance,
    previousSavings,
    currentMonthOpeningAllowance,
  }) => {
    const snapshot = captureSnapshot();
    if (previousSavings !== undefined) {
      setBudgetSummary((prev) =>
        recomputeOptimisticBudget({
          nextAccounts: accounts,
          nextExpenses: expenses,
          nextAccountTransactions: accountTransactions,
          prevBudget: prev,
          overridePreviousSavings: Number(previousSavings),
        })
      );
    }

    setPendingSyncCount((c) => c + 1);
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
      restoreSnapshot(snapshot, error.message);
      return { ok: false, error: error.message };
    } finally {
      setPendingSyncCount((c) => Math.max(0, c - 1));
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
    const snapshot = captureSnapshot();
    const numericAmount = roundCurrency(Number(amount));
    const tempId = `temp_${Date.now()}`;
    const targetAcc =
      accounts.find((a) => String(a._id) === String(walletId)) ||
      accounts.find((a) => a.type === 'CASH');
    const targetAccountId = targetAcc?._id || '';
    const delta = type === 'given' ? -numericAmount : numericAmount;
    const clientWalletSnapshots = buildClientWalletSnapshots(
      accounts,
      targetAccountId ? { [String(targetAccountId)]: delta } : {}
    );
    const nextAccounts = targetAccountId
      ? accounts.map((a) =>
          String(a._id) === String(targetAccountId)
            ? { ...a, balance: roundCurrency(Number(a.balance || 0) + delta) }
            : a
        )
      : accounts;
    const nextNet = roundCurrency(
      nextAccounts.reduce((s, a) => s + Number(a.balance || 0), 0)
    );
    const optimisticLoan = {
      _id: tempId,
      type,
      personName: String(personName || '').trim(),
      amount: numericAmount,
      paidAmount: 0,
      status: 'pending',
      walletId: targetAcc
        ? { _id: targetAcc._id, name: targetAcc.name, type: targetAcc.type }
        : null,
      fundSource,
      date: date || new Date().toISOString(),
      note: note?.trim() || '',
      repayments: [],
      createdAt: new Date().toISOString(),
      isPendingSync: true,
    };
    const nextLoans = [optimisticLoan, ...loans];

    setAccounts(nextAccounts);
    setNetTotal(nextNet);
    setLoans(nextLoans);
    setLoanSummary(recomputeLoanSummary(nextLoans));
    setBudgetSummary((prev) =>
      recomputeOptimisticBudget({
        nextAccounts,
        nextExpenses: expenses,
        nextAccountTransactions: accountTransactions,
        prevBudget: prev,
      })
    );

    setPendingSyncCount((c) => c + 1);
    try {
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
      if (data?.loan) {
        setLoans((prev) =>
          prev.map((l) =>
            l._id === tempId ? { ...data.loan, isPendingSync: false } : l
          )
        );
      }
      await Promise.all([
        refreshAccounts(),
        refreshAccountTransactions(),
        refreshBudgetSummary(),
        refreshLoans(),
      ]);
      return { ok: true, loan: data.loan };
    } catch (error) {
      restoreSnapshot(snapshot, error.message);
      return { ok: false, error: error.message };
    } finally {
      setPendingSyncCount((c) => Math.max(0, c - 1));
    }
  };

  const repayLoan = async (loanId, { amount, walletId, date, note }) => {
    const snapshot = captureSnapshot();
    const numericAmount = roundCurrency(Number(amount));
    const loanObj = loans.find((l) => String(l._id) === String(loanId));
    const resolvedWalletId =
      walletId !== undefined ? walletId : loanObj?.walletId?._id || loanObj?.walletId;
    const targetAccountId =
      resolvedWalletId || accounts.find((acc) => acc.type === 'CASH')?._id || '';
    const deltaSign = loanObj?.type === 'given' ? 1 : -1;
    const delta = deltaSign * numericAmount;
    const clientWalletSnapshots = buildClientWalletSnapshots(
      accounts,
      targetAccountId ? { [String(targetAccountId)]: delta } : {}
    );

    const nextAccounts = targetAccountId
      ? accounts.map((a) =>
          String(a._id) === String(targetAccountId)
            ? { ...a, balance: roundCurrency(Number(a.balance || 0) + delta) }
            : a
        )
      : accounts;
    const nextNet = roundCurrency(
      nextAccounts.reduce((s, a) => s + Number(a.balance || 0), 0)
    );
    const nextLoans = loans.map((l) => {
      if (String(l._id) !== String(loanId)) return l;
      const nextPaid = roundCurrency(Number(l.paidAmount || 0) + numericAmount);
      const nextStatus = nextPaid >= Number(l.amount || 0) ? 'settled' : 'partial';
      return {
        ...l,
        paidAmount: nextPaid,
        status: nextStatus,
        repayments: [
          ...(l.repayments || []),
          {
            amount: numericAmount,
            walletId: targetAccountId || null,
            date: date || new Date().toISOString(),
            note: note?.trim() || '',
          },
        ],
      };
    });

    setAccounts(nextAccounts);
    setNetTotal(nextNet);
    setLoans(nextLoans);
    setLoanSummary(recomputeLoanSummary(nextLoans));
    setBudgetSummary((prev) =>
      recomputeOptimisticBudget({
        nextAccounts,
        nextExpenses: expenses,
        nextAccountTransactions: accountTransactions,
        prevBudget: prev,
      })
    );

    setPendingSyncCount((c) => c + 1);
    try {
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
      restoreSnapshot(snapshot, error.message);
      return { ok: false, error: error.message };
    } finally {
      setPendingSyncCount((c) => Math.max(0, c - 1));
    }
  };

  const deleteLoan = async (loanId) => {
    const snapshot = captureSnapshot();
    const nextLoans = loans.filter((l) => String(l._id) !== String(loanId));
    setLoans(nextLoans);
    setLoanSummary(recomputeLoanSummary(nextLoans));

    setPendingSyncCount((c) => c + 1);
    try {
      await apiRequest(`/loans/${loanId}`, { method: 'DELETE' });
      await refreshLoans();
      return { ok: true };
    } catch (error) {
      restoreSnapshot(snapshot, error.message);
      return { ok: false, error: error.message };
    } finally {
      setPendingSyncCount((c) => Math.max(0, c - 1));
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
    pendingSyncCount,
    isSyncing: pendingSyncCount > 0,
    syncError,
    clearSyncError,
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
    loginWithGoogle,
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
