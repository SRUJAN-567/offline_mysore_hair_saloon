import { MessageCircle } from 'lucide-react';
import { useSalonData } from '../hooks/useSalonData';

export function WhatsAppFloat() {
  const { settings } = useSalonData();
  const digits = settings.whatsapp.replace(/[^\d]/g, '');
  const href = `https://wa.me/${digits}?text=${encodeURIComponent(
    `Hi ${settings.name} Mysore, I would like to enquire about an appointment.`
  )}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp"
      className="fixed bottom-18 md:bottom-6 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-[#00FF88] text-[#0A0A0F] px-4 py-3 font-semibold text-xs shadow-lg hover:bg-[#00CC6A] active:scale-[0.97] transition-all"
    >
      <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
      <span className="hidden sm:inline">WhatsApp</span>
    </a>
  );
}
