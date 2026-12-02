import { AlertTriangle, Check, Copy, ExternalLink, X } from 'lucide-react';
import { useState } from 'react';
import { useSalonData } from '../hooks/useSalonData';

export function AuthErrorBanner({ inline = false }: { inline?: boolean }) {
  const { authError, clearAuthError } = useSalonData();
  const [copied, setCopied] = useState(false);

  if (!authError) return null;

  const handleCopy = async () => {
    if (!authError.hostname) return;
    try {
      await navigator.clipboard.writeText(authError.hostname);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  return (
    <div
      role="alert"
      className={
        inline
          ? 'rounded-xl border border-[#FFB800]/50 bg-[#241B08] text-[#FFF8F0] p-4 space-y-2.5 text-left'
          : 'border-b border-[#FFB800]/40 bg-[#241B08] text-[#FFF8F0] px-4 py-3'
      }
    >
      <div className={inline ? 'space-y-2' : 'max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3'}>
        <div className="flex items-start gap-2.5 min-w-0">
          <AlertTriangle className="w-4 h-4 text-[#FFB800] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="min-w-0 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#FFB800]">{authError.title}</p>
              {inline && (
                <button
                  type="button"
                  onClick={clearAuthError}
                  aria-label="Dismiss sign-in alert"
                  className="text-[#A8A8B3] hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <p className="text-xs text-[#FFF8F0]/90 leading-relaxed break-words">
              {authError.message}
            </p>
            {(authError.hostname || authError.consoleUrl) && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {authError.hostname && (
                  <button
                    type="button"
                    onClick={() => void handleCopy()}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-mono cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3 h-3 text-[#00FF88]" />
                        <span>Copied {authError.hostname}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy {authError.hostname}</span>
                      </>
                    )}
                  </button>
                )}
                {authError.consoleUrl && (
                  <a
                    href={authError.consoleUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FFB800] text-[#0A0A0F] text-[11px] font-semibold hover:opacity-90"
                  >
                    <span>Open Firebase Auth Settings</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            )}
          </div>
        </div>

        {!inline && (
          <button
            type="button"
            onClick={clearAuthError}
            aria-label="Dismiss sign-in alert"
            className="self-start sm:self-center p-1 rounded-lg text-[#A8A8B3] hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}
