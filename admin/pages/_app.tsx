import '../style/globals.css';

import React, { useEffect, Suspense, useCallback } from 'react';
import { useRouter } from 'next/router';
import { AppProps } from 'next/app';
import { SWRConfig } from 'swr';
import { useCurrentUserStore } from 'src/stores';
import dynamic from 'next/dynamic';
import { ToastProvider, SuspenseFallback } from '@components/ui';
import SiteSettingsHead from '@components/SiteSettingsHead';
import { authService } from '@services/auth.service';


const AdminLayout = dynamic(() => import('@layouts/AdminLayout'), {
  ssr: false,
  loading: () => null
});

const Toasty = dynamic(() => import('src/components/common/toasty'), {
  ssr: false,
  loading: () => null
});

function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { setCurrentUser, clearCurrentUser, setLoading } = useCurrentUserStore();

  const checkAuth = useCallback(async () => {
    const token = authService.getToken();
    if (!token) {
      clearCurrentUser();
      if (router.pathname !== '/auth/login') {
        router.push('/auth/login');
      }
      return;
    }

    try {
      const response = await authService.me();
      if (response?.data) {
        setCurrentUser(response.data);
      } else {
        clearCurrentUser();
        if (router.pathname !== '/auth/login') {
          router.push('/auth/login');
        }
      }
    } catch {
      clearCurrentUser();
      if (router.pathname !== '/auth/login') {
        router.push('/auth/login');
      }
    }
  }, [setCurrentUser, clearCurrentUser, router]);

  useEffect(() => {
    setLoading(true);
    checkAuth();
  }, [checkAuth, setLoading]);

  return <>{children}</>;
}

function App({ Component, pageProps }: AppProps) {
  const router = useRouter();
  const isLoginPage = router.pathname === '/auth/login';

  return (
    <SWRConfig
      value={{
        revalidateOnFocus: true,
        revalidateOnReconnect: true,
        shouldRetryOnError: true
      }}
    >
      <ToastProvider>
        <AuthProvider>
          <SiteSettingsHead />
          <Toasty />
          <Suspense fallback={<SuspenseFallback variant="page" />}>
            {isLoginPage ? (
              <Component {...pageProps} />
            ) : (
              <AdminLayout>
                <Component {...pageProps} />
              </AdminLayout>
            )}
          </Suspense>
        </AuthProvider>
      </ToastProvider>
    </SWRConfig>
  );
}

export default App;
