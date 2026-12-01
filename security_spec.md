# Security Specification — OFFLINE Unisex Saloon (Mysore)

## 1. Data Invariants
1. **Admin Authority**: Only the bootstrapped studio owner (`srujankaranam07@gmail.com` with verified email) or users listed in `/admins/{uid}` may mutate `settings`, `services`, `stylists`, `offers`, `gallery`, `admins`, or read/mutate all `customers` and `bookings`.
2. **PII Isolation**: Customer PII (`email`, `phone`) in `/customers/{uid}` and `/bookings/{bookingId}` is readable ONLY by the document owner (`userId == request.auth.uid`) or an admin. Public visitors check slot availability strictly via `/bookedSlots/{slotId}` which stores zero PII.
3. **Ban Enforcement**: Banned users (`customers/{uid}.isBanned == true`) are blocked from creating new bookings in both UI and Firestore Rules. Users cannot modify `isBanned` or `banReason` on their own customer profile.
4. **Atomic Booking + Slot Lock**: Every `bookings/{token}` creation must occur in the same batch as `bookedSlots/{token}` (`existsAfter`), referencing an existing `services/{serviceId}` and `stylists/{stylistId}`, with `status == 'PENDING'` and `userId == request.auth.uid`.
5. **Terminal Booking Locking & Update Scopes**: Non-admin booking owners can only transition their own booking from `PENDING` or `CONFIRMED` to `CANCELLED`, updating only `['status', 'updatedAt']` alongside the matching `bookedSlots/{token}`.
6. **Immutable Audit Trail**: `auditLogs` are append-only by admins; updates and deletes are unconditionally denied.
7. **Server Timestamps & Bounded Payloads**: `createdAt` and `updatedAt` must equal `request.time`; all string fields and arrays enforce explicit `.size()` ceilings and regex checks on IDs/dates.

## 2. The "Dirty Dozen" Adversarial Payloads (Expected: PERMISSION_DENIED)
1. **Unverified Admin Email Spoof**: User with `email == 'srujankaranam07@gmail.com'` and `email_verified == false` attempts to update `/settings/salon` -> DENIED.
2. **Self-Unban / Privilege Escalation**: Authenticated customer attempts `updateDoc('/customers/' + uid, { isBanned: false })` -> DENIED.
3. **Ghost Field Injection on Booking**: Authenticated user attempts to create `/bookings/tok123` with extra shadow field `{ isVipFree: true }` -> DENIED (`hasOnly` check).
4. **Booking Identity Spoofing**: User A (`uidA`) creates `/bookings/tok123` with `{ userId: 'uidB' }` -> DENIED.
5. **Orphaned Booking**: User creates booking referencing non-existent `serviceId: 'fake_svc'` or `stylistId: 'fake_sty'` -> DENIED (`exists` check).
6. **Non-Atomic Booking (Missing Slot Lock)**: User creates `/bookings/tok123` without creating `/bookedSlots/tok123` in the same batch -> DENIED (`existsAfter` check).
7. **Status Shortcutting on Create**: User creates `/bookings/tok123` with `status: 'CONFIRMED'` or `'COMPLETED'` -> DENIED.
8. **Terminal State Tampering**: User attempts to cancel or edit a booking whose current `status` is `'COMPLETED'` -> DENIED.
9. **Customer PII Blanket Read / List**: Authenticated non-admin attempts `getDocs('/customers')` or `getDoc('/customers/otherUid')` -> DENIED.
10. **Booking List Scraping**: Authenticated non-admin attempts `getDocs('/bookings')` without `where('userId', '==', uid)` -> DENIED.
11. **Resource Exhaustion / ID Poisoning**: User attempts to write `/bookings/<1500-char-id>` or `notes` > 300 chars -> DENIED (`isValidId` and `.size()` checks).
12. **Audit Log Tampering**: Even an admin attempts `updateDoc('/auditLogs/log1', { summary: 'redacted' })` or `deleteDoc` -> DENIED.
