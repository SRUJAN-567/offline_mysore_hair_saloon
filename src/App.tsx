import { useEffect } from 'react';
import { AuthErrorBanner } from './components/AuthErrorBanner';
import { BannedBanner } from './components/BannedBanner';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { LiveStatusBanner } from './components/LiveStatusBanner';
import { Navbar } from './components/Navbar';
import { OfflineIndicator } from './components/PWAInstallButton';
import { ToastStack } from './components/ToastStack';
import { WhatsAppFloat } from './components/WhatsAppFloat';
import { SalonProvider } from './hooks/useSalonData';
import { AdminAnalytics } from './pages/admin/AdminAnalytics';
import { AdminBookings } from './pages/admin/AdminBookings';
import { AdminCustomers } from './pages/admin/AdminCustomers';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AdminLayout } from './pages/admin/AdminLayout';
import { AdminOffers } from './pages/admin/AdminOffers';
import { AdminServices } from './pages/admin/AdminServices';
import { AdminSettings } from './pages/admin/AdminSettings';
import { AdminStaff } from './pages/admin/AdminStaff';
import { AboutPage } from './pages/public/AboutPage';
import { AppointmentDetailPage } from './pages/public/AppointmentDetailPage';
import { BookingPage } from './pages/public/BookingPage';
import { GalleryPage } from './pages/public/GalleryPage';
import { HomePage } from './pages/public/HomePage';
import { LocationPage } from './pages/public/LocationPage';
import { OffersPage } from './pages/public/OffersPage';
import { ServicesPage } from './pages/public/ServicesPage';
import { useAppStore } from './store/useAppStore';

function RouterView() {
  const currentPath = useAppStore((s) => s.currentPath);
  const cleanPath = currentPath.split('?')[0] || '/';

  if (cleanPath === '/admin' || cleanPath.startsWith('/admin/')) {
    let adminView = <AdminDashboard />;
    if (cleanPath === '/admin/services') adminView = <AdminServices />;
    else if (cleanPath === '/admin/offers') adminView = <AdminOffers />;
    else if (cleanPath === '/admin/bookings') adminView = <AdminBookings />;
    else if (cleanPath === '/admin/customers') adminView = <AdminCustomers />;
    else if (cleanPath === '/admin/staff') adminView = <AdminStaff />;
    else if (cleanPath === '/admin/settings') adminView = <AdminSettings />;
    else if (cleanPath === '/admin/analytics') adminView = <AdminAnalytics />;

    return <AdminLayout>{adminView}</AdminLayout>;
  }

  let publicView = <HomePage />;
  if (cleanPath === '/services') {
    publicView = <ServicesPage />;
  } else if (cleanPath === '/offers') {
    publicView = <OffersPage />;
  } else if (cleanPath === '/book') {
    publicView = <BookingPage />;
  } else if (cleanPath === '/appointments') {
    publicView = <AppointmentDetailPage />;
  } else if (cleanPath.startsWith('/appointments/')) {
    const token = cleanPath.replace('/appointments/', '').split('/')[0];
    publicView = <AppointmentDetailPage token={token} />;
  } else if (cleanPath === '/gallery') {
    publicView = <GalleryPage />;
  } else if (cleanPath === '/location') {
    publicView = <LocationPage />;
  } else if (cleanPath === '/about') {
    publicView = <AboutPage />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-primary)] text-[var(--text-primary)]">
      <LiveStatusBanner />
      <AuthErrorBanner />
      <BannedBanner />
      <Navbar />
      <main className="flex-1">{publicView}</main>
      <Footer />
      <WhatsAppFloat />
    </div>
  );
}

export default function App() {
  useEffect(() => {
    const handlePopState = () => {
      useAppStore.setState({
        currentPath: window.location.pathname + window.location.search,
      });
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  return (
    <ErrorBoundary>
      <SalonProvider>
        <RouterView />
        <ToastStack />
        <OfflineIndicator />
      </SalonProvider>
    </ErrorBoundary>
  );
}
