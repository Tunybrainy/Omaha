import { StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router-dom';
import { applyBrandTheme } from '@/lib/brand-theme';
import { queryClient } from '@/app/query-client';
import { AuthProvider } from '@/app/AuthProvider';
import { router } from '@/app/router';
import { Toaster } from '@/components/ui/Toaster';
import { PageLoader } from '@/components/ui/Spinner';
import './index.css';

applyBrandTheme();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Suspense fallback={<PageLoader />}>
          <RouterProvider router={router} />
        </Suspense>
        <Toaster />
      </AuthProvider>
    </QueryClientProvider>
  </StrictMode>,
);
