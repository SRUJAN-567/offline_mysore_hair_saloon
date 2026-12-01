import { z } from 'zod';

export type ServiceCategory = 'HAIR' | 'SKIN' | 'NAILS' | 'MASSAGE' | 'PACKAGES';
export type BookingStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED' | 'NO_SHOW';

export const SERVICE_CATEGORIES: ServiceCategory[] = [
  'HAIR',
  'SKIN',
  'NAILS',
  'MASSAGE',
  'PACKAGES',
];

export const BOOKING_STATUSES: BookingStatus[] = [
  'PENDING',
  'CONFIRMED',
  'CANCELLED',
  'COMPLETED',
  'NO_SHOW',
];

export interface SalonSettings {
  id: string;
  name: string;
  tagline: string;
  address: string;
  city: string;
  phone: string;
  whatsapp: string;
  email: string;
  openTime: string;
  closeTime: string;
  timezone: string;
  isOpen: boolean;
  holidays: string[];
  bookingLeadMins: number;
  updatedAt?: unknown;
}

export interface ServiceItem {
  id: string;
  name: string;
  description: string;
  category: ServiceCategory;
  basePricePaise: number;
  offerPricePaise?: number | null;
  durationMins: number;
  isActive: boolean;
  imageUrl: string;
  stylistIds: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StylistItem {
  id: string;
  name: string;
  roleTitle: string;
  bio: string;
  avatarUrl: string;
  specialty: string;
  isActive: boolean;
  commissionPct: number;
  workDays: number[];
  startTime: string;
  endTime: string;
  updatedAt?: unknown;
}

export interface OfferItem {
  id: string;
  title: string;
  description: string;
  discountLabel: string;
  imageUrl: string;
  ctaText: string;
  ctaLink: string;
  validFrom: string;
  validUntil: string;
  isActive: boolean;
  displayOrder: number;
  createdAt?: unknown;
}

export interface GalleryItem {
  id: string;
  title: string;
  category: string;
  imageUrl: string;
  caption: string;
  displayOrder: number;
  isActive: boolean;
}

export interface CustomerProfile {
  id: string;
  uid: string;
  email: string;
  name: string;
  phone: string;
  avatarUrl: string;
  isBanned: boolean;
  banReason: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BookingRecord {
  id: string;
  token: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  serviceId: string;
  serviceName: string;
  stylistId: string;
  stylistName: string;
  dateStr: string;
  slotStartIso: string;
  slotEndIso: string;
  status: BookingStatus;
  pricePaise: number;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BookedSlot {
  id: string;
  userId: string;
  stylistId: string;
  dateStr: string;
  slotStartIso: string;
  slotEndIso: string;
  status: BookingStatus;
  updatedAt?: unknown;
}

export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
  createdAt?: unknown;
}

// Shared Zod validation schemas matching firebase-blueprint.json & firestore.rules
export const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;
export const dateStrRegex = /^\d{4}-\d{2}-\d{2}$/;

export const serviceInputSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  description: z.string().trim().min(4, 'Description must be at least 4 characters').max(400),
  category: z.enum(['HAIR', 'SKIN', 'NAILS', 'MASSAGE', 'PACKAGES']),
  basePriceInr: z.number().min(0).max(100000),
  offerPriceInr: z.number().min(0).max(100000).nullable().optional(),
  durationMins: z.number().int().min(5).max(480),
  isActive: z.boolean(),
  imageUrl: z.string().trim().max(500),
  stylistIds: z.array(z.string().max(128)).max(20),
});

export const stylistInputSchema = z.object({
  name: z.string().trim().min(2).max(80),
  roleTitle: z.string().trim().min(2).max(80),
  bio: z.string().trim().max(400),
  avatarUrl: z.string().trim().max(500),
  specialty: z.string().trim().max(100),
  isActive: z.boolean(),
  commissionPct: z.number().int().min(0).max(100),
  workDays: z.array(z.number().int().min(0).max(6)).max(7),
  startTime: z.string().regex(timeRegex, 'Use HH:MM 24h format'),
  endTime: z.string().regex(timeRegex, 'Use HH:MM 24h format'),
});

export const offerInputSchema = z.object({
  title: z.string().trim().min(2).max(100),
  description: z.string().trim().min(4).max(400),
  discountLabel: z.string().trim().max(40),
  imageUrl: z.string().trim().min(1).max(500),
  ctaText: z.string().trim().max(40),
  ctaLink: z.string().trim().max(200),
  validFrom: z.string().trim().min(8).max(40),
  validUntil: z.string().trim().min(8).max(40),
  isActive: z.boolean(),
  displayOrder: z.number().int().min(0).max(1000),
});

export const settingsInputSchema = z.object({
  name: z.string().trim().min(1).max(60),
  tagline: z.string().trim().max(160),
  address: z.string().trim().min(5).max(240),
  city: z.string().trim().min(1).max(60),
  phone: z.string().trim().min(5).max(30),
  whatsapp: z.string().trim().min(5).max(20),
  email: z.string().trim().email().max(120),
  openTime: z.string().regex(timeRegex, 'Use HH:MM 24h format'),
  closeTime: z.string().regex(timeRegex, 'Use HH:MM 24h format'),
  timezone: z.string().trim().min(1).max(40),
  isOpen: z.boolean(),
  holidays: z.array(z.string().max(20)).max(30),
  bookingLeadMins: z.number().int().min(0).max(1440),
});

export const bookingInputSchema = z.object({
  customerName: z.string().trim().min(1, 'Name is required').max(80),
  customerPhone: z.string().trim().min(6, 'Enter a valid 10-digit mobile number').max(24),
  serviceId: z.string().min(1),
  stylistId: z.string().min(1),
  dateStr: z.string().regex(dateStrRegex),
  slotStartIso: z.string().min(10).max(40),
  notes: z.string().trim().max(300),
});

export const BOOTSTRAPPED_ADMIN_EMAIL = 'srujankaranam07@gmail.com';

export function formatINR(paise: number): string {
  const rupees = Math.round(paise / 100);
  return `₹${rupees.toLocaleString('en-IN')}`;
}

export function isSafeUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getISTDateString(date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}

export function getISTMinutesNow(date = new Date()): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? 0);
  const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? 0);
  return hour * 60 + minute;
}

export function parseHHMMToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function getISTWeekday(date = new Date()): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    weekday: 'long',
  }).format(date);
}

export function computeSalonLiveStatus(settings: SalonSettings): {
  isCurrentlyOpen: boolean;
  label: string;
  detail: string;
} {
  const todayStr = getISTDateString();
  const isHoliday = settings.holidays.includes(todayStr);
  const weekday = getISTWeekday();
  if (!settings.isOpen) {
    return {
      isCurrentlyOpen: false,
      label: 'Closed',
      detail: `Studio paused by management · Wed–Mon ${settings.openTime}–${settings.closeTime} IST`,
    };
  }
  if (weekday === 'Tuesday') {
    return {
      isCurrentlyOpen: false,
      label: 'Closed Tuesdays',
      detail: `Weekly studio off · Opens Wednesday ${settings.openTime} IST`,
    };
  }
  if (isHoliday) {
    return {
      isCurrentlyOpen: false,
      label: 'Closed Today',
      detail: `Studio holiday · Regular hours ${settings.openTime}–${settings.closeTime} IST`,
    };
  }
  const nowMins = getISTMinutesNow();
  const openMins = parseHHMMToMinutes(settings.openTime);
  const closeMins = parseHHMMToMinutes(settings.closeTime);
  const withinHours = nowMins >= openMins && nowMins < closeMins;

  if (withinHours) {
    return {
      isCurrentlyOpen: true,
      label: 'Open Now',
      detail: `${settings.city} Studio · Until ${settings.closeTime} IST`,
    };
  }
  return {
    isCurrentlyOpen: false,
    label: 'Closed Now',
    detail: `Opens at ${settings.openTime} IST · ${settings.city}`,
  };
}

export function formatSlotTime(isoString: string): string {
  try {
    const d = new Date(isoString);
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(d);
  } catch {
    return isoString;
  }
}

export function formatDateHuman(dateStr: string): string {
  try {
    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'UTC',
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    }).format(dt);
  } catch {
    return dateStr;
  }
}
