import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  DEFAULT_GALLERY,
  DEFAULT_OFFERS,
  DEFAULT_SERVICES,
  DEFAULT_SETTINGS,
  DEFAULT_STYLISTS,
} from './seedData';
import type {
  BookingStatus,
  CustomerProfile,
  GalleryItem,
  OfferItem,
  SalonSettings,
  ServiceItem,
  StylistItem,
} from '../types/salon';

function makeSafeId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${rand}`;
}

export async function writeAuditLog(params: {
  actorId: string;
  actorEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
}): Promise<void> {
  const id = makeSafeId('log');
  try {
    await setDoc(doc(db, 'auditLogs', id), {
      actorId: params.actorId,
      actorEmail: params.actorEmail.slice(0, 160),
      action: params.action.slice(0, 60),
      targetType: params.targetType.slice(0, 40),
      targetId: params.targetId.slice(0, 128),
      summary: params.summary.slice(0, 300),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `auditLogs/${id}`);
  }
}

function resolveUserEmail(user: User): string {
  const fromProvider = user.providerData?.find((p) => p.email)?.email;
  return (user.email || fromProvider || '').slice(0, 160);
}

export async function syncCustomerProfile(
  user: User,
  phoneOverride?: string
): Promise<CustomerProfile | null> {
  const path = `customers/${user.uid}`;
  const resolvedEmail = resolveUserEmail(user);
  try {
    const ref = doc(db, 'customers', user.uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const payload = {
        uid: user.uid,
        email: resolvedEmail,
        name: (user.displayName || 'Guest').slice(0, 80),
        phone: (phoneOverride || '').slice(0, 24),
        avatarUrl: (user.photoURL || '').slice(0, 500),
        isBanned: false,
        banReason: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(ref, payload);
      return {
        id: user.uid,
        uid: payload.uid,
        email: payload.email,
        name: payload.name,
        phone: payload.phone,
        avatarUrl: payload.avatarUrl,
        isBanned: false,
        banReason: '',
      };
    }

    const existing = snap.data() as Omit<CustomerProfile, 'id'>;
    const patch: Record<string, unknown> = {
      name: (user.displayName || existing.name || 'Guest').slice(0, 80),
      email: (resolvedEmail || existing.email || '').slice(0, 160),
      avatarUrl: (user.photoURL || existing.avatarUrl || '').slice(0, 500),
      updatedAt: serverTimestamp(),
    };
    if (phoneOverride && phoneOverride.trim().length > 0) {
      patch.phone = phoneOverride.trim().slice(0, 24);
    }
    await updateDoc(ref, patch);
    return {
      id: snap.id,
      ...existing,
      name: String(patch.name),
      email: String(patch.email),
      avatarUrl: String(patch.avatarUrl),
      phone: phoneOverride && phoneOverride.trim() ? phoneOverride.trim() : existing.phone,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function ensureInitialStudioSeed(actor: User): Promise<boolean> {
  try {
    const settingsSnap = await getDoc(doc(db, 'settings', 'salon'));
    const servicesSnap = await getDocs(collection(db, 'services'));
    if (settingsSnap.exists() && !servicesSnap.empty) {
      return false;
    }

    const batch = writeBatch(db);
    if (!settingsSnap.exists()) {
      batch.set(doc(db, 'settings', 'salon'), {
        name: DEFAULT_SETTINGS.name,
        tagline: DEFAULT_SETTINGS.tagline,
        address: DEFAULT_SETTINGS.address,
        city: DEFAULT_SETTINGS.city,
        phone: DEFAULT_SETTINGS.phone,
        whatsapp: DEFAULT_SETTINGS.whatsapp,
        email: DEFAULT_SETTINGS.email,
        openTime: DEFAULT_SETTINGS.openTime,
        closeTime: DEFAULT_SETTINGS.closeTime,
        timezone: DEFAULT_SETTINGS.timezone,
        isOpen: DEFAULT_SETTINGS.isOpen,
        holidays: DEFAULT_SETTINGS.holidays,
        bookingLeadMins: DEFAULT_SETTINGS.bookingLeadMins,
        updatedAt: serverTimestamp(),
      });
    }

    if (servicesSnap.empty) {
      for (const sty of DEFAULT_STYLISTS) {
        batch.set(doc(db, 'stylists', sty.id), {
          name: sty.name,
          roleTitle: sty.roleTitle,
          bio: sty.bio,
          avatarUrl: sty.avatarUrl,
          specialty: sty.specialty,
          isActive: sty.isActive,
          commissionPct: sty.commissionPct,
          workDays: sty.workDays,
          startTime: sty.startTime,
          endTime: sty.endTime,
          updatedAt: serverTimestamp(),
        });
      }
      for (const svc of DEFAULT_SERVICES) {
        batch.set(doc(db, 'services', svc.id), {
          name: svc.name,
          description: svc.description,
          category: svc.category,
          basePricePaise: svc.basePricePaise,
          offerPricePaise: svc.offerPricePaise ?? null,
          durationMins: svc.durationMins,
          isActive: svc.isActive,
          imageUrl: svc.imageUrl,
          stylistIds: svc.stylistIds,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const off of DEFAULT_OFFERS) {
        batch.set(doc(db, 'offers', off.id), {
          title: off.title,
          description: off.description,
          discountLabel: off.discountLabel,
          imageUrl: off.imageUrl,
          ctaText: off.ctaText,
          ctaLink: off.ctaLink,
          validFrom: off.validFrom,
          validUntil: off.validUntil,
          isActive: off.isActive,
          displayOrder: off.displayOrder,
          createdAt: serverTimestamp(),
        });
      }
      for (const gal of DEFAULT_GALLERY) {
        batch.set(doc(db, 'gallery', gal.id), {
          title: gal.title,
          category: gal.category,
          imageUrl: gal.imageUrl,
          caption: gal.caption,
          displayOrder: gal.displayOrder,
          isActive: gal.isActive,
        });
      }
    }

    await batch.commit();
    await writeAuditLog({
      actorId: actor.uid,
      actorEmail: actor.email || '',
      action: 'INITIAL_STUDIO_SEED',
      targetType: 'SalonSettings',
      targetId: 'salon',
      summary: 'Initialized Mysore studio catalog, stylists, offers, and settings.',
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/salon');
  }
}

export async function syncUploadedStudioCatalogAdmin(actor: User): Promise<void> {
  try {
    const [existingServicesSnap, existingOffersSnap] = await Promise.all([
      getDocs(collection(db, 'services')),
      getDocs(collection(db, 'offers')),
    ]);
    const existingServiceCreatedAt = new Map<string, unknown>();
    for (const d of existingServicesSnap.docs) {
      existingServiceCreatedAt.set(d.id, d.data().createdAt);
    }
    const existingOfferCreatedAt = new Map<string, unknown>();
    for (const d of existingOffersSnap.docs) {
      existingOfferCreatedAt.set(d.id, d.data().createdAt);
    }

    const batch = writeBatch(db);
    batch.set(doc(db, 'settings', 'salon'), {
      name: DEFAULT_SETTINGS.name,
      tagline: DEFAULT_SETTINGS.tagline,
      address: DEFAULT_SETTINGS.address,
      city: DEFAULT_SETTINGS.city,
      phone: DEFAULT_SETTINGS.phone,
      whatsapp: DEFAULT_SETTINGS.whatsapp,
      email: DEFAULT_SETTINGS.email,
      openTime: DEFAULT_SETTINGS.openTime,
      closeTime: DEFAULT_SETTINGS.closeTime,
      timezone: DEFAULT_SETTINGS.timezone,
      isOpen: DEFAULT_SETTINGS.isOpen,
      holidays: DEFAULT_SETTINGS.holidays,
      bookingLeadMins: DEFAULT_SETTINGS.bookingLeadMins,
      updatedAt: serverTimestamp(),
    });
    for (const sty of DEFAULT_STYLISTS) {
      batch.set(doc(db, 'stylists', sty.id), {
        name: sty.name,
        roleTitle: sty.roleTitle,
        bio: sty.bio,
        avatarUrl: sty.avatarUrl,
        specialty: sty.specialty,
        isActive: sty.isActive,
        commissionPct: sty.commissionPct,
        workDays: sty.workDays,
        startTime: sty.startTime,
        endTime: sty.endTime,
        updatedAt: serverTimestamp(),
      });
    }
    for (const svc of DEFAULT_SERVICES) {
      const preservedCreatedAt = existingServiceCreatedAt.get(svc.id) ?? serverTimestamp();
      batch.set(doc(db, 'services', svc.id), {
        name: svc.name,
        description: svc.description,
        category: svc.category,
        basePricePaise: svc.basePricePaise,
        offerPricePaise: svc.offerPricePaise ?? null,
        durationMins: svc.durationMins,
        isActive: svc.isActive,
        imageUrl: svc.imageUrl,
        stylistIds: svc.stylistIds,
        createdAt: preservedCreatedAt,
        updatedAt: serverTimestamp(),
      });
    }
    for (const off of DEFAULT_OFFERS) {
      const preservedCreatedAt = existingOfferCreatedAt.get(off.id) ?? serverTimestamp();
      batch.set(doc(db, 'offers', off.id), {
        title: off.title,
        description: off.description,
        discountLabel: off.discountLabel,
        imageUrl: off.imageUrl,
        ctaText: off.ctaText,
        ctaLink: off.ctaLink,
        validFrom: off.validFrom,
        validUntil: off.validUntil,
        isActive: off.isActive,
        displayOrder: off.displayOrder,
        createdAt: preservedCreatedAt,
      });
    }
    for (const gal of DEFAULT_GALLERY) {
      batch.set(doc(db, 'gallery', gal.id), {
        title: gal.title,
        category: gal.category,
        imageUrl: gal.imageUrl,
        caption: gal.caption,
        displayOrder: gal.displayOrder,
        isActive: gal.isActive,
      });
    }
    await batch.commit();
    await writeAuditLog({
      actorId: actor.uid,
      actorEmail: actor.email || '',
      action: 'SYNC_UPLOADED_ASSETS',
      targetType: 'SalonSettings',
      targetId: 'salon',
      summary: 'Synced uploaded Mysore studio photos, real hours (Wed-Mon 08:30-20:00, Tue Closed), and Super Saver Combos.',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/salon');
  }
}

export async function createBookingAtomic(params: {
  user: User;
  customerName: string;
  customerPhone: string;
  service: ServiceItem;
  stylist: StylistItem;
  dateStr: string;
  slotStartIso: string;
  slotEndIso: string;
  notes: string;
}): Promise<string> {
  const token = makeSafeId('bk');
  await syncCustomerProfile(params.user, params.customerPhone);
  try {
    const resolvedEmail = resolveUserEmail(params.user);
    const pricePaise =
      params.service.offerPricePaise != null && params.service.offerPricePaise < params.service.basePricePaise
        ? params.service.offerPricePaise
        : params.service.basePricePaise;

    const batch = writeBatch(db);
    const bookingRef = doc(db, 'bookings', token);
    const slotRef = doc(db, 'bookedSlots', token);

    batch.set(bookingRef, {
      token,
      userId: params.user.uid,
      customerName: params.customerName.trim().slice(0, 80),
      customerEmail: resolvedEmail,
      customerPhone: params.customerPhone.trim().slice(0, 24),
      serviceId: params.service.id,
      serviceName: params.service.name.slice(0, 100),
      stylistId: params.stylist.id,
      stylistName: params.stylist.name.slice(0, 100),
      dateStr: params.dateStr,
      slotStartIso: params.slotStartIso,
      slotEndIso: params.slotEndIso,
      status: 'PENDING',
      pricePaise,
      notes: params.notes.trim().slice(0, 300),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(slotRef, {
      userId: params.user.uid,
      stylistId: params.stylist.id,
      dateStr: params.dateStr,
      slotStartIso: params.slotStartIso,
      slotEndIso: params.slotEndIso,
      status: 'PENDING',
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    return token;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `bookings/${token}`);
  }
}

export async function cancelOwnBookingAtomic(token: string): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'bookings', token), {
      status: 'CANCELLED',
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'bookedSlots', token), {
      status: 'CANCELLED',
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `bookings/${token}`);
  }
}

export async function updateBookingStatusAdmin(params: {
  actor: User;
  bookingId: string;
  status: BookingStatus;
  customerName: string;
}): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'bookings', params.bookingId), {
      status: params.status,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'bookedSlots', params.bookingId), {
      status: params.status,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    await writeAuditLog({
      actorId: params.actor.uid,
      actorEmail: params.actor.email || '',
      action: `BOOKING_${params.status}`,
      targetType: 'Booking',
      targetId: params.bookingId,
      summary: `Set ${params.customerName}'s appointment to ${params.status}.`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `bookings/${params.bookingId}`);
  }
}

export async function rescheduleBookingAdmin(params: {
  actor: User;
  bookingId: string;
  dateStr: string;
  slotStartIso: string;
  slotEndIso: string;
  stylistId: string;
  stylistName: string;
}): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'bookings', params.bookingId), {
      dateStr: params.dateStr,
      slotStartIso: params.slotStartIso,
      slotEndIso: params.slotEndIso,
      stylistId: params.stylistId,
      stylistName: params.stylistName,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'bookedSlots', params.bookingId), {
      dateStr: params.dateStr,
      slotStartIso: params.slotStartIso,
      slotEndIso: params.slotEndIso,
      stylistId: params.stylistId,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    await writeAuditLog({
      actorId: params.actor.uid,
      actorEmail: params.actor.email || '',
      action: 'RESCHEDULE_BOOKING',
      targetType: 'Booking',
      targetId: params.bookingId,
      summary: `Rescheduled appointment to ${params.dateStr} with ${params.stylistName}.`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `bookings/${params.bookingId}`);
  }
}

export async function saveServiceAdmin(params: {
  actor: User;
  id?: string;
  data: Omit<ServiceItem, 'id' | 'createdAt' | 'updatedAt'>;
}): Promise<string> {
  const id = params.id || makeSafeId('svc');
  const isNew = !params.id;
  try {
    const ref = doc(db, 'services', id);
    if (isNew) {
      await setDoc(ref, {
        ...params.data,
        offerPricePaise: params.data.offerPricePaise ?? null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        ...params.data,
        offerPricePaise: params.data.offerPricePaise ?? null,
        updatedAt: serverTimestamp(),
      });
    }
    await writeAuditLog({
      actorId: params.actor.uid,
      actorEmail: params.actor.email || '',
      action: isNew ? 'CREATE_SERVICE' : 'UPDATE_SERVICE',
      targetType: 'Service',
      targetId: id,
      summary: `${isNew ? 'Created' : 'Updated'} service "${params.data.name}".`,
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, `services/${id}`);
  }
}

export async function deleteServiceAdmin(actor: User, service: ServiceItem): Promise<void> {
  try {
    await deleteDoc(doc(db, 'services', service.id));
    await writeAuditLog({
      actorId: actor.uid,
      actorEmail: actor.email || '',
      action: 'DELETE_SERVICE',
      targetType: 'Service',
      targetId: service.id,
      summary: `Deleted service "${service.name}".`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `services/${service.id}`);
  }
}

export async function saveOfferAdmin(params: {
  actor: User;
  id?: string;
  data: Omit<OfferItem, 'id' | 'createdAt'>;
}): Promise<string> {
  const id = params.id || makeSafeId('off');
  const isNew = !params.id;
  try {
    const ref = doc(db, 'offers', id);
    if (isNew) {
      await setDoc(ref, {
        ...params.data,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, { ...params.data });
    }
    await writeAuditLog({
      actorId: params.actor.uid,
      actorEmail: params.actor.email || '',
      action: isNew ? 'CREATE_OFFER' : 'UPDATE_OFFER',
      targetType: 'Offer',
      targetId: id,
      summary: `${isNew ? 'Published' : 'Updated'} offer "${params.data.title}".`,
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, `offers/${id}`);
  }
}

export async function deleteOfferAdmin(actor: User, offer: OfferItem): Promise<void> {
  try {
    await deleteDoc(doc(db, 'offers', offer.id));
    await writeAuditLog({
      actorId: actor.uid,
      actorEmail: actor.email || '',
      action: 'DELETE_OFFER',
      targetType: 'Offer',
      targetId: offer.id,
      summary: `Removed offer "${offer.title}".`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `offers/${offer.id}`);
  }
}

export async function saveStylistAdmin(params: {
  actor: User;
  id?: string;
  data: Omit<StylistItem, 'id' | 'updatedAt'>;
}): Promise<string> {
  const id = params.id || makeSafeId('sty');
  const isNew = !params.id;
  try {
    await setDoc(doc(db, 'stylists', id), {
      ...params.data,
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog({
      actorId: params.actor.uid,
      actorEmail: params.actor.email || '',
      action: isNew ? 'CREATE_STYLIST' : 'UPDATE_STYLIST',
      targetType: 'Stylist',
      targetId: id,
      summary: `${isNew ? 'Added' : 'Updated'} stylist "${params.data.name}".`,
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, `stylists/${id}`);
  }
}

export async function deleteStylistAdmin(actor: User, stylist: StylistItem): Promise<void> {
  try {
    await deleteDoc(doc(db, 'stylists', stylist.id));
    await writeAuditLog({
      actorId: actor.uid,
      actorEmail: actor.email || '',
      action: 'DELETE_STYLIST',
      targetType: 'Stylist',
      targetId: stylist.id,
      summary: `Removed stylist "${stylist.name}".`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `stylists/${stylist.id}`);
  }
}

export async function toggleCustomerBanAdmin(params: {
  actor: User;
  customer: CustomerProfile;
  isBanned: boolean;
  banReason: string;
}): Promise<void> {
  try {
    await updateDoc(doc(db, 'customers', params.customer.id), {
      isBanned: params.isBanned,
      banReason: params.isBanned ? params.banReason.trim().slice(0, 200) : '',
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog({
      actorId: params.actor.uid,
      actorEmail: params.actor.email || '',
      action: params.isBanned ? 'BAN_USER' : 'UNBAN_USER',
      targetType: 'Customer',
      targetId: params.customer.id,
      summary: `${params.isBanned ? 'Banned' : 'Unbanned'} ${params.customer.name} (${params.customer.email}).`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `customers/${params.customer.id}`);
  }
}

export async function updateSalonSettingsAdmin(params: {
  actor: User;
  data: Omit<SalonSettings, 'id' | 'updatedAt'>;
}): Promise<void> {
  try {
    await setDoc(doc(db, 'settings', 'salon'), {
      ...params.data,
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog({
      actorId: params.actor.uid,
      actorEmail: params.actor.email || '',
      action: 'UPDATE_SETTINGS',
      targetType: 'SalonSettings',
      targetId: 'salon',
      summary: `Updated studio settings (Status: ${params.data.isOpen ? 'OPEN' : 'PAUSED'}, Hours: ${params.data.openTime}–${params.data.closeTime}).`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'settings/salon');
  }
}

export async function saveGalleryItemAdmin(params: {
  actor: User;
  id?: string;
  data: Omit<GalleryItem, 'id'>;
}): Promise<string> {
  const id = params.id || makeSafeId('gal');
  try {
    await setDoc(doc(db, 'gallery', id), params.data);
    await writeAuditLog({
      actorId: params.actor.uid,
      actorEmail: params.actor.email || '',
      action: params.id ? 'UPDATE_GALLERY' : 'CREATE_GALLERY',
      targetType: 'GalleryItem',
      targetId: id,
      summary: `${params.id ? 'Updated' : 'Added'} gallery item "${params.data.title}".`,
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `gallery/${id}`);
  }
}

export async function deleteGalleryItemAdmin(actor: User, item: GalleryItem): Promise<void> {
  try {
    await deleteDoc(doc(db, 'gallery', item.id));
    await writeAuditLog({
      actorId: actor.uid,
      actorEmail: actor.email || '',
      action: 'DELETE_GALLERY',
      targetType: 'GalleryItem',
      targetId: item.id,
      summary: `Deleted gallery item "${item.title}".`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `gallery/${item.id}`);
  }
}
