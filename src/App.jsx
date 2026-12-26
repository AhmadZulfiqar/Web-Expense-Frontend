import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import LoadingSpinner from './components/LoadingSpinner';
import { useExpense } from './context/ExpenseContext';
import Analytics from './pages/Analytics';
import Dashboard from './pages/Dashboard';
import Expenses from './pages/Expenses';
import Loans from './pages/Loans';
import Login from './pages/Login';
import Profile from './pages/Profile';
import Wallets from './pages/Wallets';

function FullScreenLoader() {
  return (
    <LoadingSpinner
      variant="fullscreen"
      label="Loading SpendWise..."
      sublabel="Verifying your session"
    />
  );
}

function ProtectedRoute() {
  const { user, authLoading } = useExpense();
  if (authLoading) return <FullScreenLoader />;
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return <Layout />;
}

function PublicOnlyLogin() {
  const { user, authLoading } = useExpense();
  if (authLoading) return <FullScreenLoader />;
  if (user) {
    return <Navigate to="/" replace />;
  }
  return <Login />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<PublicOnlyLogin />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/wallets" element={<Wallets />} />
        <Route path="/expenses" element={<Expenses />} />
        <Route path="/loans" element={<Loans />} />
        <Route path="/analytics" element={<Analytics />} />
        <Route path="/profile" element={<Profile />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

