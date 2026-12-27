import { lazy, Suspense, useEffect } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { RouterProvider, useRouter } from './components/RouterLink.tsx';
import { I18nProvider, useI18n } from './context/I18nContext.tsx';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { DataProvider } from './context/DataContext.tsx';
import { ToastProvider, SkeletonLoader } from './components/ui/index.tsx';
import { PublicLayout } from './components/Layout.tsx';
import { HomePage } from './components/HomePage.tsx';
import { AuthPage } from './components/AuthPages.tsx';
import { pickText } from './lib/i18nHelpers.ts';

// Code-split secondary routes for faster initial load
const HackathonsCatalogPage = lazy(() =>
  import('./components/HackathonsPages.tsx').then((m) => ({ default: m.HackathonsCatalogPage })),
);
const HackathonDetailPage = lazy(() =>
  import('./components/HackathonsPages.tsx').then((m) => ({ default: m.HackathonDetailPage })),
);
const CategoriesPage = lazy(() =>
  import('./components/PublicInfoPages.tsx').then((m) => ({ default: m.CategoriesPage })),
);
const TeamsPublicPage = lazy(() =>
  import('./components/PublicInfoPages.tsx').then((m) => ({ default: m.TeamsPublicPage })),
);
const LeaderboardPage = lazy(() =>
  import('./components/PublicInfoPages.tsx').then((m) => ({ default: m.LeaderboardPage })),
);
const OrganizersPublicPage = lazy(() =>
  import('./components/PublicInfoPages.tsx').then((m) => ({ default: m.OrganizersPublicPage })),
);
const PricingPage = lazy(() =>
  import('./components/PublicInfoPages.tsx').then((m) => ({ default: m.PricingPage })),
);
const AboutPage = lazy(() =>
  import('./components/PublicInfoPages.tsx').then((m) => ({ default: m.AboutPage })),
);
const LegalPage = lazy(() =>
  import('./components/PublicInfoPages.tsx').then((m) => ({ default: m.LegalPage })),
);
const UserDashboard = lazy(() =>
  import('./components/UserDashboard.tsx').then((m) => ({ default: m.UserDashboard })),
);
const OrganizerDashboard = lazy(() =>
  import('./components/OrganizerDashboard.tsx').then((m) => ({ default: m.OrganizerDashboard })),
);
const JudgePortal = lazy(() =>
  import('./components/JudgePortal.tsx').then((m) => ({ default: m.JudgePortal })),
);
const AdminDashboard = lazy(() =>
  import('./components/AdminDashboard.tsx').then((m) => ({ default: m.AdminDashboard })),
);
const VerifyCertificatePage = lazy(() =>
  import('./components/VerifyCertificatePage.tsx').then((m) => ({ default: m.VerifyCertificatePage })),
);
const VolunteeringPage = lazy(() =>
  import('./components/VolunteeringPage.tsx').then((m) => ({ default: m.VolunteeringPage })),
);
const PublicProfilePage = lazy(() =>
  import('./components/PublicProfilePage.tsx').then((m) => ({ default: m.PublicProfilePage })),
);

function RouteLoading({ fullScreen = false }: { fullScreen?: boolean }) {
  const { lang } = useI18n();
  return (
    <div
      role="status"
      className={
        fullScreen
          ? 'min-h-screen bg-[#07050F] flex items-center justify-center p-6'
          : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12'
      }
    >
      <div className={fullScreen ? 'w-full max-w-md space-y-4 text-center' : 'space-y-4'}>
        {fullScreen && (
          <div className="neon-logo text-xl justify-center">
            <span className="neon-logo-bars" aria-hidden="true">
              <i />
              <i />
            </span>
            <span>HackArena</span>
          </div>
        )}
        <SkeletonLoader rows={fullScreen ? 2 : 3} />
        {fullScreen && (
          <p className="text-xs font-mono text-[#00F0FF]/80">
            {pickText(lang, {
              ru: 'Проверка прав доступа...',
              en: 'Checking permissions...',
              uz: 'Ruxsatlar tekshirilmoqda...',
            })}
          </p>
        )}
      </div>
    </div>
  );
}

function AppRoutes() {
  const { path, navigate } = useRouter();
  const { authReady, firebaseUser, workspaces, defaultWorkspace } = useAuth();
  const cleanPath = path.replace(/\/+$/, '') || '/';

  const area = cleanPath.match(/^\/(dashboard|admin|judge|organizer)(?=\/|$)/)?.[0];
  const redirect =
    area && authReady && !workspaces.includes(area)
      ? !firebaseUser
        ? '/login'
        : workspaces.length
          ? defaultWorkspace
          : '/login'
      : null;

  useEffect(() => {
    if (redirect) navigate(redirect);
  }, [redirect, navigate]);

  if (area && (!authReady || redirect)) {
    return <RouteLoading fullScreen />;
  }

  // Dashboard workspaces (custom Cyberpunk Neon sidebar shell)
  if (cleanPath === '/dashboard' || cleanPath.startsWith('/dashboard/')) {
    return (
      <Suspense fallback={<RouteLoading fullScreen />}>
        <UserDashboard subPath={cleanPath.replace('/dashboard', '').replace(/^\//, '')} />
      </Suspense>
    );
  }
  if (cleanPath === '/organizer' || cleanPath.startsWith('/organizer/')) {
    return (
      <Suspense fallback={<RouteLoading fullScreen />}>
        <OrganizerDashboard subPath={cleanPath.replace('/organizer', '').replace(/^\//, '')} />
      </Suspense>
    );
  }
  if (cleanPath === '/judge') {
    return (
      <Suspense fallback={<RouteLoading fullScreen />}>
        <JudgePortal />
      </Suspense>
    );
  }
  if (cleanPath === '/admin' || cleanPath.startsWith('/admin/')) {
    return (
      <Suspense fallback={<RouteLoading fullScreen />}>
        <AdminDashboard subPath={cleanPath.replace('/admin', '').replace(/^\//, '')} />
      </Suspense>
    );
  }

  // Public & Auth routes wrapped in PublicLayout
  let page = <HomePage />;
  if (cleanPath === '/hackathons') {
    page = <HackathonsCatalogPage />;
  } else if (cleanPath.startsWith('/hackathons/')) {
    page = <HackathonDetailPage slug={cleanPath.replace('/hackathons/', '')} />;
  } else if (cleanPath === '/categories') {
    page = <CategoriesPage />;
  } else if (cleanPath === '/teams') {
    page = <TeamsPublicPage />;
  } else if (cleanPath === '/leaderboard') {
    page = <LeaderboardPage />;
  } else if (cleanPath === '/organizers') {
    page = <OrganizersPublicPage />;
  } else if (cleanPath === '/pricing') {
    page = <PricingPage />;
  } else if (cleanPath === '/about') {
    page = <AboutPage />;
  } else if (cleanPath === '/terms') {
    page = <LegalPage type="terms" />;
  } else if (cleanPath === '/privacy') {
    page = <LegalPage type="privacy" />;
  } else if (cleanPath === '/login') {
    page = <AuthPage mode="login" />;
  } else if (cleanPath === '/register') {
    page = <AuthPage mode="register" />;
  } else if (cleanPath === '/forgot-password') {
    page = <AuthPage mode="forgot" />;
  } else if (cleanPath === '/verify-email') {
    page = <AuthPage mode="verify" />;
  } else if (cleanPath === '/volunteering') {
    page = <VolunteeringPage />;
  } else if (cleanPath.startsWith('/profile/')) {
    page = (
      <PublicProfilePage
        username={decodeURIComponent(cleanPath.slice('/profile/'.length))}
      />
    );
  } else if (cleanPath === '/verify') {
    page = <VerifyCertificatePage />;
  } else if (cleanPath.startsWith('/verify/')) {
    page = (
      <VerifyCertificatePage
        certificateId={decodeURIComponent(cleanPath.slice('/verify/'.length))}
      />
    );
  }

  return (
    <PublicLayout>
      <Suspense fallback={<RouteLoading />}>{page}</Suspense>
    </PublicLayout>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <I18nProvider>
        <ToastProvider>
          <AuthProvider>
            <DataProvider>
              <RouterProvider>
                <AppRoutes />
              </RouterProvider>
            </DataProvider>
          </AuthProvider>
        </ToastProvider>
      </I18nProvider>
    </ErrorBoundary>
  );
}
