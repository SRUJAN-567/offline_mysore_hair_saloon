import { create } from 'zustand';

export type ThemeMode = 'dark' | 'light';

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: 'success' | 'error' | 'info' | 'warning';
}

export interface BookingDraft {
  step: number;
  serviceId: string;
  stylistId: string;
  dateStr: string;
  slotStartIso: string;
  customerPhone: string;
  notes: string;
}

const BOOKING_DRAFT_KEY = 'offline_booking_draft';
const THEME_STORAGE_KEY = 'offline_theme';

function loadBookingDraft(): BookingDraft {
  try {
    const raw = localStorage.getItem(BOOKING_DRAFT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<BookingDraft>;
      return {
        step: typeof parsed.step === 'number' ? parsed.step : 1,
        serviceId: typeof parsed.serviceId === 'string' ? parsed.serviceId : '',
        stylistId: typeof parsed.stylistId === 'string' ? parsed.stylistId : '',
        dateStr: typeof parsed.dateStr === 'string' ? parsed.dateStr : '',
        slotStartIso: typeof parsed.slotStartIso === 'string' ? parsed.slotStartIso : '',
        customerPhone: typeof parsed.customerPhone === 'string' ? parsed.customerPhone : '',
        notes: typeof parsed.notes === 'string' ? parsed.notes : '',
      };
    }
  } catch {
    // Ignore storage read failures
  }
  return {
    step: 1,
    serviceId: '',
    stylistId: '',
    dateStr: '',
    slotStartIso: '',
    customerPhone: '',
    notes: '',
  };
}

function loadInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Ignore
  }
  return 'dark';
}

interface AppState {
  currentPath: string;
  navigate: (path: string) => void;
  theme: ThemeMode;
  toggleTheme: () => void;
  setTheme: (theme: ThemeMode) => void;
  bookingDraft: BookingDraft;
  updateBookingDraft: (patch: Partial<BookingDraft>) => void;
  resetBookingDraft: () => void;
  toasts: ToastItem[];
  addToast: (toast: Omit<ToastItem, 'id'>) => void;
  removeToast: (id: string) => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  currentPath: typeof window !== 'undefined' ? window.location.pathname + window.location.search : '/',
  navigate: (path: string) => {
    if (typeof window !== 'undefined') {
      if (window.location.pathname + window.location.search !== path) {
        window.history.pushState({}, '', path);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    set({ currentPath: path });
  },
  theme: loadInitialTheme(),
  toggleTheme: () => {
    const next: ThemeMode = get().theme === 'dark' ? 'light' : 'dark';
    get().setTheme(next);
  },
  setTheme: (theme: ThemeMode) => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', theme === 'dark');
      document.documentElement.setAttribute('data-theme', theme);
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore
    }
    set({ theme });
  },
  bookingDraft: loadBookingDraft(),
  updateBookingDraft: (patch: Partial<BookingDraft>) => {
    const next = { ...get().bookingDraft, ...patch };
    try {
      localStorage.setItem(BOOKING_DRAFT_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
    set({ bookingDraft: next });
  },
  resetBookingDraft: () => {
    const empty: BookingDraft = {
      step: 1,
      serviceId: '',
      stylistId: '',
      dateStr: '',
      slotStartIso: '',
      customerPhone: get().bookingDraft.customerPhone,
      notes: '',
    };
    try {
      localStorage.setItem(BOOKING_DRAFT_KEY, JSON.stringify(empty));
    } catch {
      // Ignore
    }
    set({ bookingDraft: empty });
  },
  toasts: [],
  addToast: (toast) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    set((state) => ({ toasts: [...state.toasts, { ...toast, id }] }));
    setTimeout(() => {
      get().removeToast(id);
    }, 4800);
  },
  removeToast: (id) => {
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
  },
}));
