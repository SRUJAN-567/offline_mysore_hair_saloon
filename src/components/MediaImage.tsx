import { Scissors } from 'lucide-react';
import { useState } from 'react';
import { isSafeUrl } from '../types/salon';

interface MediaImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  loading?: 'lazy' | 'eager';
}

export function MediaImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackTitle,
  loading = 'lazy',
}: MediaImageProps) {
  const [failed, setFailed] = useState(false);
  const valid = isSafeUrl(src) && !failed;

  if (!valid) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#161622] via-[#1E1E2E] to-[#0E0E14] text-[#FFF8F0]/70 p-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Scissors className="w-7 h-7 text-[#00FF88] mb-2 opacity-80" aria-hidden="true" />
        <span className="text-xs font-medium tracking-wide max-w-[180px] truncate">
          {fallbackTitle || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src!}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
