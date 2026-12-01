import { Ban } from 'lucide-react';
import { useSalonData } from '../hooks/useSalonData';

export function BannedBanner() {
  const { customerProfile } = useSalonData();
  if (!customerProfile?.isBanned) return null;

  return (
    <div
      role="alert"
      className="bg-[#281018] border-b border-[#FF3B5C]/40 text-[#FFF8F0] px-4 py-3"
    >
      <div className="max-w-7xl mx-auto flex items-center justify-center gap-2.5 text-xs sm:text-sm font-medium">
        <Ban className="w-4 h-4 text-[#FF3B5C] shrink-0" aria-hidden="true" />
        <span>
          You&apos;ve been banned from creating new bookings.
          {customerProfile.banReason ? ` Reason: ${customerProfile.banReason}` : ''}
        </span>
      </div>
    </div>
  );
}
