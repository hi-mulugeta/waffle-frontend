import { ShieldAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { createBrowserRouter, Navigate, useNavigate } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { EmptyState } from '@/components/ui/EmptyState';
import { Spinner } from '@/components/ui/Spinner';
import { useMe } from '@/hooks/queries/auth';
import { AdminAnalyticsScreen } from '@/screens/admin/AdminAnalyticsScreen';
import { AdminAuditLogScreen } from '@/screens/admin/AdminAuditLogScreen';
import { AdminDashboardScreen } from '@/screens/admin/AdminDashboardScreen';
import { AdminDevToolsScreen } from '@/screens/admin/AdminDevToolsScreen';
import { AdminHome } from '@/screens/admin/AdminHome';
import { AdminProductCreate } from '@/screens/admin/AdminProductCreate';
import { AdminProductManage } from '@/screens/admin/AdminProductManage';
import { AdminRefunds } from '@/screens/admin/AdminRefunds';
import { AdminTestimonials } from '@/screens/admin/AdminTestimonials';
import { AdminUsersScreen } from '@/screens/admin/AdminUsersScreen';
import { AdminWallets } from '@/screens/admin/AdminWallets';
import { AdminWinners } from '@/screens/admin/AdminWinners';
import { CheckoutScreen } from '@/screens/CheckoutScreen';
import { ContactScreen } from '@/screens/ContactScreen';
import { DrawRevealScreen } from '@/screens/DrawRevealScreen';
import { HomeScreen } from '@/screens/HomeScreen';
import { LoginScreen } from '@/screens/LoginScreen';
import { MyEntriesScreen } from '@/screens/MyEntriesScreen';
import { NotificationsScreen } from '@/screens/NotificationsScreen';
import { PaymentReturnScreen } from '@/screens/PaymentReturnScreen';
import { ProductDetailScreen } from '@/screens/ProductDetailScreen';
import { ProfileScreen } from '@/screens/ProfileScreen';
import { TermsScreen } from '@/screens/TermsScreen';
import { VerifyDetailScreen } from '@/screens/VerifyDetailScreen';
import { VerifyLandingScreen } from '@/screens/VerifyLandingScreen';
import { VerifyScreen } from '@/screens/VerifyScreen';
import { WalletScreen } from '@/screens/WalletScreen';
import { WinDetailScreen } from '@/screens/WinDetailScreen';
import { useAuthStore } from '@/stores/auth';

function ProtectedRoute({ children }: { children: ReactNode }) {
  const token = useAuthStore((s) => s.token);
  useMe(Boolean(token));

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

function AdminRoute({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const token = useAuthStore((s) => s.token);
  const storedUser = useAuthStore((s) => s.user);
  const meQuery = useMe(Boolean(token));

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  const user = meQuery.data ?? storedUser;

  if (!user && meQuery.isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Spinner variant="jebena" label={t('app.loading_app')} />
      </div>
    );
  }

  if (user?.role !== 'admin') {
    return (
      <AppShell title={t('admin.title')} backTo="/">
        <EmptyState
          illustration={
            <ShieldAlert className="h-12 w-12 text-error" aria-hidden="true" />
          }
          title={t('auth.forbidden_title')}
          body={t('auth.forbidden_body')}
          ctaLabel={t('nav.home')}
          onCta={() => navigate('/')}
        />
      </AppShell>
    );
  }

  return <>{children}</>;
}

export const router = createBrowserRouter([
  {
    path: '/login',
    element: <LoginScreen />,
  },
  {
    path: '/',
    element: <HomeScreen />,
  },
  {
    path: '/products/:id',
    element: <ProductDetailScreen />,
  },
  {
    path: '/products/:id/checkout',
    element: (
      <ProtectedRoute>
        <CheckoutScreen />
      </ProtectedRoute>
    ),
  },
  {
    path: '/payments/chapa/return',
    element: (
      <ProtectedRoute>
        <PaymentReturnScreen />
      </ProtectedRoute>
    ),
  },
  {
    path: '/payments/:id/return',
    element: (
      <ProtectedRoute>
        <PaymentReturnScreen />
      </ProtectedRoute>
    ),
  },
  {
    path: '/products/:id/draw',
    element: <DrawRevealScreen />,
  },
  {
    path: '/products/:id/verify',
    element: <VerifyScreen />,
  },
  {
    path: '/verify',
    element: <VerifyLandingScreen />,
  },
  {
    path: '/verify/:productId',
    element: <VerifyDetailScreen />,
  },
  {
    path: '/terms',
    element: <TermsScreen />,
  },
  {
    path: '/contact',
    element: <ContactScreen />,
  },
  {
    path: '/me/wallet',
    element: (
      <ProtectedRoute>
        <WalletScreen />
      </ProtectedRoute>
    ),
  },
  {
    path: '/me/notifications',
    element: (
      <ProtectedRoute>
        <NotificationsScreen />
      </ProtectedRoute>
    ),
  },
  {
    path: '/me/entries',
    element: (
      <ProtectedRoute>
        <MyEntriesScreen />
      </ProtectedRoute>
    ),
  },
  {
    path: '/me/wins/:productId',
    element: (
      <ProtectedRoute>
        <WinDetailScreen />
      </ProtectedRoute>
    ),
  },
  {
    path: '/me',
    element: (
      <ProtectedRoute>
        <ProfileScreen />
      </ProtectedRoute>
    ),
  },
  {
    path: '/admin',
    element: (
      <AdminRoute>
        <AdminHome />
      </AdminRoute>
    ),
  },
  {
    path: '/admin/products/new',
    element: (
      <AdminRoute>
        <AdminProductCreate />
      </AdminRoute>
    ),
  },
  {
    path: '/admin/products/:id',
    element: (
      <AdminRoute>
        <AdminProductManage />
      </AdminRoute>
    ),
  },
  {
    path: '/admin/winners',
    element: (
      <AdminRoute>
        <AdminWinners />
      </AdminRoute>
    ),
  },
  {
    path: '/admin/testimonials',
    element: (
      <AdminRoute>
        <AdminTestimonials />
      </AdminRoute>
    ),
  },
  {
    path: '/admin/wallets',
    element: (
      <AdminRoute>
        <AdminWallets />
      </AdminRoute>
    ),
  },
  {
    path: '/admin/wallets/:userId',
    element: (
      <AdminRoute>
        <AdminWallets />
      </AdminRoute>
    ),
  },
  {
    path: '/admin/refunds',
    element: (
      <AdminRoute>
        <AdminRefunds />
      </AdminRoute>
    ),
  },
  {
    path: '/admin/dashboard',
    element: (
      <AdminRoute>
        <AdminDashboardScreen />
      </AdminRoute>
    ),
  },
  {
    path: '/admin/users',
    element: (
      <AdminRoute>
        <AdminUsersScreen />
      </AdminRoute>
    ),
  },
  {
    path: '/admin/audit-log',
    element: (
      <AdminRoute>
        <AdminAuditLogScreen />
      </AdminRoute>
    ),
  },
  {
    path: '/admin/analytics',
    element: (
      <AdminRoute>
        <AdminAnalyticsScreen />
      </AdminRoute>
    ),
  },
  ...(import.meta.env.DEV
    ? [
        {
          path: '/admin/dev-tools',
          element: (
            <AdminRoute>
              <AdminDevToolsScreen />
            </AdminRoute>
          ),
        },
      ]
    : []),
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
]);
