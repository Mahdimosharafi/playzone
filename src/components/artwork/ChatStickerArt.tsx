import React from 'react';
import { getStickerMeta, type StickerId } from '../../logic/cosmeticsCatalog';

interface ChatStickerArtProps {
  stickerId: StickerId | string;
  size?: number;
  showLabel?: boolean;
  className?: string;
}

export const ChatStickerArt: React.FC<ChatStickerArtProps> = ({
  stickerId,
  size = 68,
  showLabel = true,
  className = '',
}) => {
  const meta = getStickerMeta(stickerId);
  if (!meta) return null;

  const renderGraphic = () => {
    switch (meta.id) {
      case 'stk-gg':
        return (
          <svg viewBox="0 0 80 80" className="w-full h-full" aria-hidden="true">
            <circle cx="40" cy="40" r="34" fill="#2e1065" stroke="#fbbf24" strokeWidth="3" />
            <path d="M24 22 H56 L51 44 C49 52, 31 52, 29 44 Z" fill="#f59e0b" stroke="#fef08a" strokeWidth="2" />
            <rect x="36" y="48" width="8" height="10" fill="#fbbf24" />
            <rect x="28" y="57" width="24" height="6" rx="3" fill="#fde047" />
            <text x="40" y="39" fontSize="14" fontWeight="900" fill="#451a03" textAnchor="middle">GG</text>
          </svg>
        );
      case 'stk-laugh':
        return (
          <svg viewBox="0 0 80 80" className="w-full h-full" aria-hidden="true">
            <circle cx="40" cy="40" r="33" fill="#facc15" stroke="#0f172a" strokeWidth="3" />
            <path d="M23 33 L32 37 L23 41" fill="none" stroke="#0f172a" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M57 33 L48 37 L57 41" fill="none" stroke="#0f172a" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M24 47 Q40 66 56 47 Z" fill="#ef4444" stroke="#0f172a" strokeWidth="2.5" />
            <ellipse cx="18" cy="45" rx="4" ry="6" fill="#38bdf8" />
            <ellipse cx="62" cy="45" rx="4" ry="6" fill="#38bdf8" />
          </svg>
        );
      case 'stk-thinking':
        return (
          <svg viewBox="0 0 80 80" className="w-full h-full" aria-hidden="true">
            <circle cx="40" cy="40" r="33" fill="#4c1d95" stroke="#c4b5fd" strokeWidth="3" />
            <circle cx="31" cy="34" r="3.5" fill="#fff" />
            <circle cx="49" cy="34" r="3.5" fill="#fff" />
            <path d="M26 27 Q31 24 36 27" stroke="#fde047" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            <line x1="33" y1="49" x2="48" y2="47" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
            <text x="61" y="25" fontSize="18" fontWeight="900" fill="#fde047">؟</text>
          </svg>
        );
      case 'stk-fire':
        return (
          <svg viewBox="0 0 80 80" className="w-full h-full" aria-hidden="true">
            <circle cx="40" cy="40" r="34" fill="#450a0a" stroke="#fb7185" strokeWidth="3" />
            <path d="M40 12 C56 27, 60 46, 48 61 C44 65, 36 65, 32 61 C18 46, 25 27, 34 22 C33 30, 38 33, 40 12 Z" fill="#f97316" />
            <path d="M40 28 C48 37, 50 49, 43 58 C41 60, 38 60, 36 58 C29 49, 32 37, 40 28 Z" fill="#fef08a" />
          </svg>
        );
      case 'stk-hokm-ace':
        return (
          <svg viewBox="0 0 80 80" className="w-full h-full" aria-hidden="true">
            <rect x="14" y="8" width="52" height="64" rx="10" fill="#fffbeb" stroke="#f59e0b" strokeWidth="3" />
            <text x="23" y="24" fontSize="13" fontWeight="900" fill="#0f172a">A</text>
            <text x="40" y="51" fontSize="34" fill="#0f172a" textAnchor="middle">♠</text>
            <circle cx="60" cy="18" r="8" fill="#f59e0b" />
            <text x="60" y="22" fontSize="10" fontWeight="900" fill="#fff" textAnchor="middle">★</text>
          </svg>
        );
      case 'stk-kot':
        return (
          <svg viewBox="0 0 80 80" className="w-full h-full" aria-hidden="true">
            <polygon points="40,6 49,24 69,20 58,38 72,53 52,55 46,74 34,58 14,62 24,44 11,28 31,26" fill="#e11d48" stroke="#fef08a" strokeWidth="2.5" />
            <path d="M27 42 L31 29 L40 36 L49 29 L53 42 Z" fill="#fde047" />
            <text x="40" y="56" fontSize="13" fontWeight="900" fill="#fff" textAnchor="middle">کُت!</text>
          </svg>
        );
      case 'stk-soor':
        return (
          <svg viewBox="0 0 80 80" className="w-full h-full" aria-hidden="true">
            <circle cx="40" cy="40" r="33" fill="#083344" stroke="#22d3ee" strokeWidth="3" />
            <rect x="18" y="20" width="22" height="32" rx="5" fill="#fff" stroke="#0ea5e9" strokeWidth="2" transform="rotate(-10 29 36)" />
            <rect x="40" y="22" width="22" height="32" rx="5" fill="#fff" stroke="#0ea5e9" strokeWidth="2" transform="rotate(10 51 38)" />
            <text x="40" y="47" fontSize="18" fontWeight="900" fill="#0369a1" textAnchor="middle">۱۱</text>
          </svg>
        );
      case 'stk-bluff':
        return (
          <svg viewBox="0 0 80 80" className="w-full h-full" aria-hidden="true">
            <circle cx="40" cy="40" r="33" fill="#7c2d12" stroke="#fb923c" strokeWidth="3" />
            <polygon points="18,32 28,13 38,28" fill="#f97316" />
            <polygon points="62,32 52,13 42,28" fill="#f97316" />
            <circle cx="40" cy="44" r="20" fill="#fb923c" />
            <circle cx="33" cy="41" r="2.6" fill="#0f172a" />
            <path d="M44 41 Q48 38 52 41" stroke="#0f172a" strokeWidth="2.6" fill="none" strokeLinecap="round" />
            <circle cx="40" cy="50" r="3" fill="#0f172a" />
          </svg>
        );
      case 'stk-suspect':
        return (
          <svg viewBox="0 0 80 80" className="w-full h-full" aria-hidden="true">
            <circle cx="40" cy="40" r="33" fill="#18181b" stroke="#f43f5e" strokeWidth="3" />
            <circle cx="35" cy="36" r="15" fill="#0ea5e9" fillOpacity="0.22" stroke="#e2e8f0" strokeWidth="3.5" />
            <line x1="46" y1="47" x2="62" y2="63" stroke="#f43f5e" strokeWidth="5.5" strokeLinecap="round" />
            <circle cx="35" cy="36" r="4.5" fill="#f43f5e" />
          </svg>
        );
      case 'stk-shield':
        return (
          <svg viewBox="0 0 80 80" className="w-full h-full" aria-hidden="true">
            <circle cx="40" cy="40" r="33" fill="#064e3b" stroke="#34d399" strokeWidth="3" />
            <path d="M40 14 L62 23 V41 C62 55, 51 64, 40 68 C29 64, 18 55, 18 41 V23 Z" fill="#10b981" stroke="#ecfdf5" strokeWidth="2.5" />
            <rect x="37" y="28" width="6" height="22" rx="2" fill="#fff" />
            <rect x="29" y="36" width="22" height="6" rx="2" fill="#fff" />
          </svg>
        );
      case 'stk-boom':
        return (
          <svg viewBox="0 0 80 80" className="w-full h-full" aria-hidden="true">
            <circle cx="40" cy="40" r="33" fill="#271207" stroke="#f97316" strokeWidth="3" />
            <polygon points="40,10 49,26 67,18 58,36 74,47 55,53 60,70 42,60 27,72 28,53 10,48 25,35 16,18 34,25" fill="#f97316" stroke="#fef08a" strokeWidth="2" />
            <text x="40" y="46" fontSize="14" fontWeight="900" fill="#fff" textAnchor="middle">بوم!</text>
          </svg>
        );
      case 'stk-uno-plus4':
        return (
          <svg viewBox="0 0 80 80" className="w-full h-full" aria-hidden="true">
            <rect x="13" y="10" width="54" height="60" rx="10" fill="#0f172a" stroke="#c084fc" strokeWidth="3" />
            <circle cx="32" cy="30" r="10" fill="#ef4444" />
            <circle cx="48" cy="30" r="10" fill="#3b82f6" />
            <circle cx="32" cy="46" r="10" fill="#eab308" />
            <circle cx="48" cy="46" r="10" fill="#22c55e" />
            <text x="40" y="45" fontSize="20" fontWeight="900" fill="#fff" stroke="#0f172a" strokeWidth="1" textAnchor="middle">+4</text>
          </svg>
        );
      case 'stk-checkmate':
        return (
          <svg viewBox="0 0 80 80" className="w-full h-full" aria-hidden="true">
            <circle cx="40" cy="40" r="33" fill="#0f172a" stroke="#38bdf8" strokeWidth="3" />
            <path d="M27 62 H53 L49 52 H31 Z" fill="#e0f2fe" />
            <path d="M32 52 L34 32 L26 35 L33 18 L48 16 L54 27 L47 33 L50 52 Z" fill="#38bdf8" stroke="#fff" strokeWidth="1.5" />
            <path d="M35 16 L40 9 L45 16" fill="#fde047" />
          </svg>
        );
      case 'stk-mvp':
        return (
          <svg viewBox="0 0 80 80" className="w-full h-full" aria-hidden="true">
            <circle cx="40" cy="40" r="33" fill="#3b0764" stroke="#e879f9" strokeWidth="3" />
            <polygon points="40,12 48,30 68,32 52,46 57,66 40,55 23,66 28,46 12,32 32,30" fill="#f0abfc" stroke="#fef08a" strokeWidth="2" />
            <text x="40" y="45" fontSize="13" fontWeight="900" fill="#3b0764" textAnchor="middle">MVP</text>
          </svg>
        );
      case 'stk-hurry':
        return (
          <svg viewBox="0 0 80 80" className="w-full h-full" aria-hidden="true">
            <circle cx="40" cy="40" r="33" fill="#1e1b4b" stroke="#fbbf24" strokeWidth="3" />
            <path d="M26 18 H54 L43 39 L54 62 H26 L37 39 Z" fill="#fbbf24" stroke="#fef9c3" strokeWidth="2" />
            <line x1="22" y1="18" x2="58" y2="18" stroke="#fef08a" strokeWidth="3.5" strokeLinecap="round" />
            <line x1="22" y1="62" x2="58" y2="62" stroke="#fef08a" strokeWidth="3.5" strokeLinecap="round" />
          </svg>
        );
      case 'stk-trophy-gem':
      default:
        return (
          <svg viewBox="0 0 80 80" className="w-full h-full" aria-hidden="true">
            <circle cx="40" cy="40" r="33" fill="#172554" stroke="#facc15" strokeWidth="3" />
            <polygon points="24,18 56,18 66,34 40,66 14,34" fill="#a855f7" stroke="#facc15" strokeWidth="2.5" />
            <polygon points="24,18 56,18 40,34" fill="#e879f9" />
            <polygon points="40,34 66,34 40,66" fill="#7e22ce" />
          </svg>
        );
    }
  };

  return (
    <div className={`inline-flex flex-col items-center gap-1 ${className}`}>
      <div
        style={{ width: size, height: size }}
        className="flex items-center justify-center drop-shadow-[0_6px_14px_rgba(0,0,0,0.45)]"
      >
        {renderGraphic()}
      </div>
      {showLabel && (
        <span
          className="px-2 py-0.5 rounded-md bg-[#090713]/90 border border-white/15 text-[11px] font-extrabold whitespace-nowrap"
          style={{ color: meta.accentColor }}
        >
          {meta.label}
        </span>
      )}
    </div>
  );
};
