import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import firebaseConfig from '../../firebase-applet-config.json';
import { auth, db, googleAuthProvider, handleFirestoreError, OperationType } from '../lib/firebase';
import { ensureInitialStudioSeed, syncCustomerProfile } from '../lib/firestoreApi';
import {
  DEFAULT_GALLERY,
  DEFAULT_OFFERS,
  DEFAULT_SERVICES,
  DEFAULT_SETTINGS,
  DEFAULT_STYLISTS,
} from '../lib/seedData';
import { useAppStore } from '../store/useAppStore';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  type AuditLogEntry,
  type BookedSlot,
  type BookingRecord,
  type CustomerProfile,
  type GalleryItem,
  type OfferItem,
  type SalonSettings,
  type ServiceItem,
  type StylistItem,
} from '../types/salon';

export interface AuthErrorInfo {
  code: string;
  title: string;
  message: string;
  hostname?: string;
  consoleUrl?: string;
}

interface SalonContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  authError: AuthErrorInfo | null;
  clearAuthError: () => void;
  customerProfile: CustomerProfile | null;
  settings: SalonSettings;
  services: ServiceItem[];
  stylists: StylistItem[];
  offers: OfferItem[];
  gallery: GalleryItem[];
  bookedSlots: BookedSlot[];
  myBookings: BookingRecord[];
  allBookings: BookingRecord[];
  allCustomers: CustomerProfile[];
  auditLogs: AuditLogEntry[];
  loadingCatalog: boolean;
  signInWithGoogle: () => Promise<User | null>;
  logout: () => Promise<void>;
}

const SalonContext = createContext<SalonContextValue | null>(null);

export function SalonProvider({ children }: { children: ReactNode }) {
  const addToast = useAppStore((s) => s.addToast);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authError, setAuthError] = useState<AuthErrorInfo | null>(null);
  const [customerProfile, setCustomerProfile] = useState<CustomerProfile | null>(null);

  const [settings, setSettings] = useState<SalonSettings>(DEFAULT_SETTINGS);
  const [services, setServices] = useState<ServiceItem[]>(DEFAULT_SERVICES);
  const [stylists, setStylists] = useState<StylistItem[]>(DEFAULT_STYLISTS);
  const [offers, setOffers] = useState<OfferItem[]>(DEFAULT_OFFERS);
  const [gallery, setGallery] = useState<GalleryItem[]>(DEFAULT_GALLERY);
  const [bookedSlots, setBookedSlots] = useState<BookedSlot[]>([]);

  const [myBookings, setMyBookings] = useState<BookingRecord[]>([]);
  const [allBookings, setAllBookings] = useState<BookingRecord[]>([]);
  const [allCustomers, setAllCustomers] = useState<CustomerProfile[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  const prevBanRef = useRef<boolean | null>(null);
  const adminInitRef = useRef(false);
  const knownBookingIdsRef = useRef<Set<string> | null>(null);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const mapAuthError = useCallback((error: unknown): AuthErrorInfo => {
    const code = (error as { code?: string })?.code || 'auth/unknown';
    const rawMsg = error instanceof Error ? error.message : 'Unable to complete Google sign-in.';
    const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
    const projectId = firebaseConfig.projectId;
    const authSettingsUrl = `https://console.firebase.google.com/project/${projectId}/authentication/settings`;
    const providersUrl = `https://console.firebase.google.com/project/${projectId}/authentication/providers`;

    if (code === 'auth/unauthorized-domain') {
      return {
        code,
        title: 'Deployed Domain Needs Authorization',
        hostname,
        consoleUrl: authSettingsUrl,
        message: `Firebase blocked sign-in because "${hostname}" is not listed under Authentication → Settings → Authorized domains for project ${projectId}.`,
      };
    }
    if (code === 'auth/operation-not-allowed') {
      return {
        code,
        title: 'Google Sign-In Disabled',
        consoleUrl: providersUrl,
        message: 'Enable the Google provider in Firebase Authentication → Sign-in method.',
      };
    }
    if (code === 'auth/popup-blocked') {
      return {
        code,
        title: 'Pop-up Blocked by Browser',
        message: 'Please allow pop-ups for this site in your browser bar and click Sign In again.',
      };
    }
    if (code === 'auth/network-request-failed') {
      return {
        code,
        title: 'Network Error During Sign-In',
        message: 'Check your internet connection or disable strict tracking blockers for accounts.google.com.',
      };
    }
    return {
      code,
      title: 'Google Sign-In Failed',
      message: rawMsg,
    };
  }, []);

  // Complete any standalone redirect sign-in if triggered as a popup-blocked fallback
  useEffect(() => {
    void getRedirectResult(auth).catch((error) => {
      const code = (error as { code?: string })?.code;
      if (code && code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        const mapped = mapAuthError(error);
        setAuthError(mapped);
        addToast({ title: mapped.title, description: mapped.message, variant: 'error' });
      }
    });
  }, [addToast, mapAuthError]);

  // 1. Auth State & Admin Check
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setIsAdmin(false);
        setCustomerProfile(null);
        setMyBookings([]);
        setAllBookings([]);
        setAllCustomers([]);
        setAuditLogs([]);
        prevBanRef.current = null;
        adminInitRef.current = false;
        knownBookingIdsRef.current = null;
        setAuthReady(true);
        return;
      }

      try {
        await syncCustomerProfile(nextUser);
      } catch (err) {
        console.error('Failed to sync customer profile:', err);
      }

      let adminFlag =
        nextUser.email === BOOTSTRAPPED_ADMIN_EMAIL && nextUser.emailVerified === true;
      if (!adminFlag && nextUser.emailVerified) {
        try {
          const adminDoc = await getDoc(doc(db, 'admins', nextUser.uid));
          adminFlag = adminDoc.exists();
        } catch {
          adminFlag = false;
        }
      }
      setIsAdmin(adminFlag);
      setAuthReady(true);

      if (adminFlag && !adminInitRef.current) {
        adminInitRef.current = true;
        void ensureInitialStudioSeed(nextUser).catch((e) =>
          console.error('Seed check skipped:', e)
        );
      }
    });
    return () => unsub();
  }, []);

  // 2. Public Real-Time Subscriptions (Settings, Services, Stylists, Offers, Gallery, BookedSlots)
  useEffect(() => {
    const unsubSettings = onSnapshot(
      doc(db, 'settings', 'salon'),
      (snap) => {
        if (snap.exists()) {
          setSettings({ id: snap.id, ...(snap.data() as Omit<SalonSettings, 'id'>) });
        }
        setLoadingCatalog(false);
      },
      (error) => {
        setLoadingCatalog(false);
        handleFirestoreError(error, OperationType.GET, 'settings/salon');
      }
    );

    const unsubServices = onSnapshot(
      collection(db, 'services'),
      (snap) => {
        if (!snap.empty) {
          const rows = snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<ServiceItem, 'id'>),
          }));
          rows.sort((a, b) => a.name.localeCompare(b.name));
          setServices(rows);
        }
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'services')
    );

    const unsubStylists = onSnapshot(
      collection(db, 'stylists'),
      (snap) => {
        if (!snap.empty) {
          const rows = snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<StylistItem, 'id'>),
          }));
          rows.sort((a, b) => a.name.localeCompare(b.name));
          setStylists(rows);
        }
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'stylists')
    );

    const unsubOffers = onSnapshot(
      collection(db, 'offers'),
      (snap) => {
        if (!snap.empty) {
          const rows = snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<OfferItem, 'id'>),
          }));
          rows.sort((a, b) => a.displayOrder - b.displayOrder);
          setOffers(rows);
        }
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'offers')
    );

    const unsubGallery = onSnapshot(
      collection(db, 'gallery'),
      (snap) => {
        if (!snap.empty) {
          const rows = snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<GalleryItem, 'id'>),
          }));
          rows.sort((a, b) => a.displayOrder - b.displayOrder);
          setGallery(rows);
        }
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'gallery')
    );

    const unsubSlots = onSnapshot(
      collection(db, 'bookedSlots'),
      (snap) => {
        setBookedSlots(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<BookedSlot, 'id'>) }))
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'bookedSlots')
    );

    return () => {
      unsubSettings();
      unsubServices();
      unsubStylists();
      unsubOffers();
      unsubGallery();
      unsubSlots();
    };
  }, []);

  // 3. Authenticated User Profile (Real-Time Ban Enforcement) & Own Bookings
  useEffect(() => {
    if (!authReady || !user) return;

    const unsubProfile = onSnapshot(
      doc(db, 'customers', user.uid),
      (snap) => {
        if (snap.exists()) {
          const data = { id: snap.id, ...(snap.data() as Omit<CustomerProfile, 'id'>) };
          setCustomerProfile(data);
          if (prevBanRef.current === false && data.isBanned) {
            addToast({
              title: "You've been banned",
              description: data.banReason || 'Your studio booking access has been suspended.',
              variant: 'error',
            });
          } else if (prevBanRef.current === true && !data.isBanned) {
            addToast({
              title: 'Access restored',
              description: 'Your studio booking privileges are active again.',
              variant: 'success',
            });
          }
          prevBanRef.current = data.isBanned;
        }
      },
      (error) => handleFirestoreError(error, OperationType.GET, `customers/${user.uid}`)
    );

    const myBookingsQuery = query(
      collection(db, 'bookings'),
      where('userId', '==', user.uid)
    );
    const unsubMyBookings = onSnapshot(
      myBookingsQuery,
      (snap) => {
        const rows = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<BookingRecord, 'id'>),
        }));
        rows.sort((a, b) => b.slotStartIso.localeCompare(a.slotStartIso));
        setMyBookings(rows);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'bookings')
    );

    return () => {
      unsubProfile();
      unsubMyBookings();
    };
  }, [authReady, user, addToast]);

  // 4. Admin Real-Time Subscriptions (All Bookings + Live Alerts, Customers, AuditLogs)
  useEffect(() => {
    if (!authReady || !user || !isAdmin) return;

    const unsubAllBookings = onSnapshot(
      collection(db, 'bookings'),
      (snap) => {
        const rows = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<BookingRecord, 'id'>),
        }));
        rows.sort((a, b) => b.slotStartIso.localeCompare(a.slotStartIso));

        if (knownBookingIdsRef.current !== null) {
          for (const row of rows) {
            if (!knownBookingIdsRef.current.has(row.id) && row.status === 'PENDING') {
              addToast({
                title: `New booking from ${row.customerName}`,
                description: `${row.serviceName} with ${row.stylistName}`,
                variant: 'info',
              });
            }
          }
        }
        knownBookingIdsRef.current = new Set(rows.map((r) => r.id));
        setAllBookings(rows);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'bookings')
    );

    const unsubCustomers = onSnapshot(
      collection(db, 'customers'),
      (snap) => {
        const rows = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CustomerProfile, 'id'>),
        }));
        rows.sort((a, b) => a.name.localeCompare(b.name));
        setAllCustomers(rows);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'customers')
    );

    const auditQuery = query(
      collection(db, 'auditLogs'),
      orderBy('createdAt', 'desc'),
      limit(60)
    );
    const unsubAudit = onSnapshot(
      auditQuery,
      (snap) => {
        setAuditLogs(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<AuditLogEntry, 'id'>),
          }))
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'auditLogs')
    );

    return () => {
      unsubAllBookings();
      unsubCustomers();
      unsubAudit();
    };
  }, [authReady, user, isAdmin, addToast]);

  const signInWithGoogle = async () => {
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleAuthProvider);
      return cred.user;
    } catch (error) {
      const code = (error as { code?: string })?.code || '';
      const isInIframe = typeof window !== 'undefined' && window.self !== window.top;

      if (code === 'auth/popup-blocked' && !isInIframe) {
        try {
          await signInWithRedirect(auth, googleAuthProvider);
          return null;
        } catch (redirectError) {
          const mappedRedirect = mapAuthError(redirectError);
          setAuthError(mappedRedirect);
          addToast({
            title: mappedRedirect.title,
            description: mappedRedirect.message,
            variant: 'error',
          });
          return null;
        }
      }

      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        addToast({
          title: 'Sign-in cancelled',
          description: 'Google sign-in window was closed before completing.',
          variant: 'warning',
        });
        return null;
      }

      const mapped = mapAuthError(error);
      setAuthError(mapped);
      addToast({
        title: mapped.title,
        description: mapped.message,
        variant: 'error',
      });
      return null;
    }
  };

  const logout = async () => {
    setAuthError(null);
    await signOut(auth);
  };

  return (
    <SalonContext.Provider
      value={{
        user,
        authReady,
        isAdmin,
        authError,
        clearAuthError,
        customerProfile,
        settings,
        services,
        stylists,
        offers,
        gallery,
        bookedSlots,
        myBookings,
        allBookings,
        allCustomers,
        auditLogs,
        loadingCatalog,
        signInWithGoogle,
        logout,
      }}
    >
      {children}
    </SalonContext.Provider>
  );
}

export function useSalonData() {
  const ctx = useContext(SalonContext);
  if (!ctx) throw new Error('useSalonData must be used inside SalonProvider');
  return ctx;
}
