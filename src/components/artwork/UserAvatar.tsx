import React, { useId } from 'react';
import { getAvatarMeta, type AvatarId } from '../../logic/cosmeticsCatalog';

interface UserAvatarProps {
  avatarId?: AvatarId | string;
  size?: number;
  className?: string;
}

export const UserAvatar: React.FC<UserAvatarProps> = ({
  avatarId = 'classic-neon',
  size = 50,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const meta = getAvatarMeta(avatarId);

  const renderArtwork = () => {
    switch (meta.id) {
      case 'hokm-king':
        return (
          <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
            <defs>
              <radialGradient id={`bg-${uid}`} cx="50%" cy="35%" r="70%">
                <stop offset="0%" stopColor="#78350f" />
                <stop offset="70%" stopColor="#271408" />
                <stop offset="100%" stopColor="#120905" />
              </radialGradient>
              <linearGradient id={`gold-${uid}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#fef08a" />
                <stop offset="50%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#b45309" />
              </linearGradient>
            </defs>
            <rect width="100" height="100" fill={`url(#bg-${uid})`} />
            <circle cx="50" cy="50" r="40" fill="none" stroke="#fbbf24" strokeOpacity="0.35" strokeWidth="2.5" />
            {/* Royal mantle */}
            <path d="M12 100 C18 72, 32 68, 50 68 C68 68, 82 72, 88 100 Z" fill="#7f1d1d" stroke="#fbbf24" strokeWidth="1.6" />
            <path d="M40 70 L50 86 L60 70" fill="#fef3c7" opacity="0.9" />
            {/* Face & Royal beard */}
            <rect x="43" y="58" width="14" height="14" rx="5" fill="#d49672" />
            <path d="M35 42 C35 28, 65 28, 65 42 L64 56 C62 64, 56 68, 50 68 C44 68, 38 64, 36 56 Z" fill="#edb996" />
            <path d="M36 53 C39 66, 45 71, 50 71 C55 71, 61 66, 64 53 C60 58, 55 60, 50 60 C45 60, 40 58, 36 53 Z" fill="#1e1b2e" />
            {/* Eyes */}
            <circle cx="43" cy="46" r="2.2" fill="#1e1b2e" />
            <circle cx="57" cy="46" r="2.2" fill="#1e1b2e" />
            {/* Golden Crown */}
            <path d="M29 34 L33 17 L43 26 L50 13 L57 26 L67 17 L71 34 Z" fill={`url(#gold-${uid})`} stroke="#fef9c3" strokeWidth="1.2" />
            <circle cx="50" cy="26" r="2.4" fill="#ef4444" />
            {/* Ace of spades emblem */}
            <text x="80" y="25" fontSize="13" fill="#fde047" textAnchor="middle" fontWeight="900">♠</text>
          </svg>
        );

      case 'chess-grandmaster':
        return (
          <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
            <defs>
              <radialGradient id={`bg-${uid}`} cx="50%" cy="35%" r="70%">
                <stop offset="0%" stopColor="#0f3d5e" />
                <stop offset="65%" stopColor="#0b172a" />
                <stop offset="100%" stopColor="#050811" />
              </radialGradient>
            </defs>
            <rect width="100" height="100" fill={`url(#bg-${uid})`} />
            {/* Subtle chessboard grid */}
            <g opacity="0.16" fill="#38bdf8">
              <rect x="10" y="10" width="14" height="14" />
              <rect x="38" y="10" width="14" height="14" />
              <rect x="66" y="10" width="14" height="14" />
              <rect x="24" y="24" width="14" height="14" />
              <rect x="52" y="24" width="14" height="14" />
            </g>
            {/* Suit collar */}
            <path d="M14 100 C18 74, 34 69, 50 69 C66 69, 82 74, 86 100 Z" fill="#1e293b" stroke="#38bdf8" strokeWidth="1.5" />
            <path d="M44 70 L50 88 L56 70 Z" fill="#0ea5e9" />
            {/* Head */}
            <path d="M35 40 C35 26, 65 26, 65 40 L64 56 C63 63, 56 67, 50 67 C44 67, 37 63, 36 56 Z" fill="#e6b89c" />
            <path d="M32 39 C32 23, 68 23, 68 39 C63 31, 38 31, 32 39 Z" fill="#334155" />
            {/* Cyber strategic visor */}
            <rect x="51" y="40" width="14" height="8" rx="2.5" fill="#0ea5e9" fillOpacity="0.45" stroke="#7dd3fc" strokeWidth="1.4" />
            <circle cx="43" cy="44" r="2.2" fill="#0f172a" />
            <path d="M45 55 Q50 58 55 55" stroke="#7c2d12" strokeWidth="1.8" fill="none" strokeLinecap="round" />
            {/* Rook crest */}
            <path d="M43 16 H57 V22 H54 V26 H46 V22 H43 Z" fill="#e0f2fe" stroke="#0284c7" strokeWidth="1" />
          </svg>
        );

      case 'mafia-don':
        return (
          <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
            <defs>
              <radialGradient id={`bg-${uid}`} cx="50%" cy="35%" r="70%">
                <stop offset="0%" stopColor="#4c0519" />
                <stop offset="65%" stopColor="#1c0a12" />
                <stop offset="100%" stopColor="#090407" />
              </radialGradient>
            </defs>
            <rect width="100" height="100" fill={`url(#bg-${uid})`} />
            {/* Tuxedo */}
            <path d="M12 100 C16 74, 34 69, 50 69 C66 69, 84 74, 88 100 Z" fill="#0f172a" stroke="#e11d48" strokeWidth="1.4" />
            <path d="M42 69 L50 86 L58 69 Z" fill="#f8fafc" />
            <path d="M46 72 L50 76 L54 72 L52 79 L48 79 Z" fill="#e11d48" />
            {/* Face */}
            <path d="M35 42 C35 30, 65 30, 65 42 L64 56 C62 64, 56 67, 50 67 C44 67, 38 64, 36 56 Z" fill="#deb093" />
            {/* Mustache */}
            <path d="M41 55 Q50 52 59 55 Q55 58 50 57 Q45 58 41 55 Z" fill="#18181b" />
            {/* Fedora hat */}
            <path d="M22 36 Q50 40 78 36 Q75 31 50 32 Q25 31 22 36 Z" fill="#18181b" stroke="#9f1239" strokeWidth="1.2" />
            <path d="M32 34 L37 16 Q50 13 63 16 L68 34 Z" fill="#27272a" />
            <rect x="34" y="29" width="32" height="4" fill="#be123c" />
            {/* Dark glasses */}
            <rect x="37" y="42" width="11" height="6.5" rx="2" fill="#09090b" stroke="#fda4af" strokeWidth="0.9" />
            <rect x="52" y="42" width="11" height="6.5" rx="2" fill="#09090b" stroke="#fda4af" strokeWidth="0.9" />
            <line x1="48" y1="45" x2="52" y2="45" stroke="#fda4af" strokeWidth="1.2" />
            {/* Red rose lapel */}
            <circle cx="67" cy="83" r="4" fill="#e11d48" />
            <circle cx="67" cy="83" r="1.8" fill="#ffe4e6" />
          </svg>
        );

      case 'cyber-samurai':
        return (
          <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
            <defs>
              <radialGradient id={`bg-${uid}`} cx="50%" cy="35%" r="70%">
                <stop offset="0%" stopColor="#0f766e" />
                <stop offset="70%" stopColor="#0b1f26" />
                <stop offset="100%" stopColor="#040b0e" />
              </radialGradient>
            </defs>
            <rect width="100" height="100" fill={`url(#bg-${uid})`} />
            {/* Armor */}
            <path d="M12 100 L24 72 L50 68 L76 72 L88 100 Z" fill="#134e4a" stroke="#2dd4bf" strokeWidth="1.6" />
            <path d="M36 73 L50 86 L64 73" fill="none" stroke="#5eead4" strokeWidth="2" />
            {/* Helmet */}
            <path d="M25 54 C25 27, 75 27, 75 54 L70 64 L30 64 Z" fill="#0f172a" stroke="#2dd4bf" strokeWidth="1.5" />
            {/* Crescent horn */}
            <path d="M32 24 L48 31 L50 20 L52 31 L68 24 L56 36 L44 36 Z" fill="#facc15" />
            {/* Glowing cyber visor */}
            <path d="M33 46 L67 46 L63 53 L37 53 Z" fill="#22d3ee" />
            <line x1="42" y1="49.5" x2="58" y2="49.5" stroke="#ecfeff" strokeWidth="2" strokeLinecap="round" />
            {/* Face mask */}
            <path d="M36 56 L50 67 L64 56 L60 66 L40 66 Z" fill="#1e293b" stroke="#14b8a6" strokeWidth="1" />
          </svg>
        );

      case 'phoenix-mage':
        return (
          <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
            <defs>
              <radialGradient id={`bg-${uid}`} cx="50%" cy="40%" r="70%">
                <stop offset="0%" stopColor="#9a3412" />
                <stop offset="65%" stopColor="#271019" />
                <stop offset="100%" stopColor="#0c060c" />
              </radialGradient>
            </defs>
            <rect width="100" height="100" fill={`url(#bg-${uid})`} />
            {/* Cloak */}
            <path d="M12 100 C18 72, 34 67, 50 67 C66 67, 82 72, 88 100 Z" fill="#7c2d12" stroke="#fb923c" strokeWidth="1.5" />
            {/* Face */}
            <path d="M36 45 C36 33, 64 33, 64 45 L62 59 C60 65, 55 68, 50 68 C45 68, 40 65, 38 59 Z" fill="#eab89b" />
            {/* Glowing eyes */}
            <circle cx="44" cy="49" r="2.3" fill="#fde047" />
            <circle cx="56" cy="49" r="2.3" fill="#fde047" />
            <path d="M45 58 Q50 61 55 58" stroke="#7c2d12" strokeWidth="1.6" fill="none" strokeLinecap="round" />
            {/* Wizard hat */}
            <path d="M22 41 Q50 45 78 41 Q67 34 50 35 Q33 34 22 41 Z" fill="#451a03" stroke="#f59e0b" strokeWidth="1.2" />
            <path d="M34 37 L53 10 L65 37 Z" fill="#9a3412" stroke="#fbbf24" strokeWidth="1.2" />
            {/* Floating fire orb */}
            <circle cx="80" cy="68" r="8" fill="#f97316" fillOpacity="0.45" />
            <circle cx="80" cy="68" r="4.5" fill="#fef08a" />
          </svg>
        );

      case 'golden-falcon':
        return (
          <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
            <defs>
              <radialGradient id={`bg-${uid}`} cx="50%" cy="35%" r="70%">
                <stop offset="0%" stopColor="#854d0e" />
                <stop offset="65%" stopColor="#1e1608" />
                <stop offset="100%" stopColor="#090704" />
              </radialGradient>
            </defs>
            <rect width="100" height="100" fill={`url(#bg-${uid})`} />
            {/* Wings backdrop */}
            <path d="M10 42 L34 52 L22 70 Z" fill="#f59e0b" opacity="0.65" />
            <path d="M90 42 L66 52 L78 70 Z" fill="#f59e0b" opacity="0.65" />
            {/* Armor */}
            <path d="M15 100 C20 73, 35 68, 50 68 C65 68, 80 73, 85 100 Z" fill="#422006" stroke="#facc15" strokeWidth="1.8" />
            {/* Falcon Mask & Head */}
            <path d="M33 44 C33 24, 67 24, 67 44 L64 62 L50 70 L36 62 Z" fill="#eab308" stroke="#fef08a" strokeWidth="1.3" />
            {/* Sharp golden eyes */}
            <polygon points="37,43 47,46 39,49" fill="#0f172a" />
            <polygon points="63,43 53,46 61,49" fill="#0f172a" />
            <circle cx="42" cy="46" r="1.4" fill="#fef08a" />
            <circle cx="58" cy="46" r="1.4" fill="#fef08a" />
            {/* Crest */}
            <path d="M44 24 L50 12 L56 24 L50 32 Z" fill="#fef08a" />
          </svg>
        );

      case 'galaxy-knight':
        return (
          <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
            <defs>
              <radialGradient id={`bg-${uid}`} cx="50%" cy="35%" r="70%">
                <stop offset="0%" stopColor="#4338ca" />
                <stop offset="65%" stopColor="#171033" />
                <stop offset="100%" stopColor="#070412" />
              </radialGradient>
            </defs>
            <rect width="100" height="100" fill={`url(#bg-${uid})`} />
            <circle cx="20" cy="22" r="1.5" fill="#e0e7ff" />
            <circle cx="78" cy="20" r="1.8" fill="#67e8f9" />
            <circle cx="82" cy="46" r="1.2" fill="#f0abfc" />
            {/* Space armor */}
            <path d="M12 100 C18 72, 34 67, 50 67 C66 67, 82 72, 88 100 Z" fill="#312e81" stroke="#a5b4fc" strokeWidth="1.6" />
            {/* Astronaut / Knight helmet */}
            <circle cx="50" cy="45" r="23" fill="#1e1b4b" stroke="#c084fc" strokeWidth="2" />
            <ellipse cx="50" cy="46" rx="16" ry="11" fill="#090d24" stroke="#38bdf8" strokeWidth="1.3" />
            {/* Nebula reflection in visor */}
            <circle cx="43" cy="45" r="2.2" fill="#38bdf8" />
            <circle cx="57" cy="45" r="2.2" fill="#e879f9" />
            <path d="M39 40 Q46 37 52 40" stroke="#e0f2fe" strokeOpacity="0.65" strokeWidth="1.6" fill="none" strokeLinecap="round" />
            <rect x="46" y="16" width="8" height="7" rx="2" fill="#67e8f9" />
          </svg>
        );

      case 'ruby-queen':
        return (
          <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
            <defs>
              <radialGradient id={`bg-${uid}`} cx="50%" cy="35%" r="70%">
                <stop offset="0%" stopColor="#831843" />
                <stop offset="65%" stopColor="#2a0a1f" />
                <stop offset="100%" stopColor="#10040c" />
              </radialGradient>
            </defs>
            <rect width="100" height="100" fill={`url(#bg-${uid})`} />
            {/* Royal gown */}
            <path d="M14 100 C20 74, 34 69, 50 69 C66 69, 80 74, 86 100 Z" fill="#9d174d" stroke="#f9a8d4" strokeWidth="1.5" />
            {/* Hair */}
            <path d="M27 65 C26 30, 38 22, 50 22 C62 22, 74 30, 73 65 C68 58, 32 58, 27 65 Z" fill="#1f1224" />
            {/* Face */}
            <path d="M36 42 C36 29, 64 29, 64 42 L62 56 C61 63, 55 66, 50 66 C45 66, 39 63, 38 56 Z" fill="#f3cbb1" />
            <circle cx="43.5" cy="46" r="2.1" fill="#3b0764" />
            <circle cx="56.5" cy="46" r="2.1" fill="#3b0764" />
            <path d="M46 56 Q50 59 54 56" stroke="#be185d" strokeWidth="1.6" fill="none" strokeLinecap="round" />
            {/* Tiara with ruby */}
            <path d="M33 32 L39 20 L50 26 L61 20 L67 32 Z" fill="#fde047" stroke="#fef9c3" strokeWidth="1" />
            <polygon points="50,15 54,21 50,27 46,21" fill="#f43f5e" stroke="#fff" strokeWidth="0.7" />
          </svg>
        );

      case 'legend-dragon':
        return (
          <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
            <defs>
              <radialGradient id={`bg-${uid}`} cx="50%" cy="35%" r="70%">
                <stop offset="0%" stopColor="#991b1b" />
                <stop offset="60%" stopColor="#3b0764" />
                <stop offset="100%" stopColor="#090410" />
              </radialGradient>
            </defs>
            <rect width="100" height="100" fill={`url(#bg-${uid})`} />
            {/* Flame aura */}
            <circle cx="50" cy="48" r="39" fill="none" stroke="#f59e0b" strokeOpacity="0.45" strokeWidth="2.5" strokeDasharray="6 4" />
            {/* Dragon horns */}
            <path d="M31 36 L17 13 L39 27 Z" fill="#fbbf24" stroke="#fef08a" strokeWidth="1" />
            <path d="M69 36 L83 13 L61 27 Z" fill="#fbbf24" stroke="#fef08a" strokeWidth="1" />
            {/* Dragon shoulders */}
            <path d="M12 100 C18 72, 34 68, 50 68 C66 68, 82 72, 88 100 Z" fill="#450a0a" stroke="#f59e0b" strokeWidth="1.8" />
            {/* Dragon head/helm */}
            <path d="M30 43 C30 24, 70 24, 70 43 L64 62 L50 71 L36 62 Z" fill="#b91c1c" stroke="#fcd34d" strokeWidth="1.5" />
            <polygon points="36,44 47,48 39,51" fill="#fef08a" />
            <polygon points="64,44 53,48 61,51" fill="#fef08a" />
            <path d="M44 59 L50 63 L56 59" fill="none" stroke="#fde047" strokeWidth="2" strokeLinecap="round" />
            {/* Center gem */}
            <polygon points="50,27 54,34 50,41 46,34" fill="#38bdf8" stroke="#fef08a" strokeWidth="1" />
          </svg>
        );

      case 'classic-neon':
      default:
        return (
          <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
            <defs>
              <radialGradient id={`bg-${uid}`} cx="50%" cy="35%" r="65%">
                <stop offset="0%" stopColor="#3b2667" />
                <stop offset="65%" stopColor="#17122b" />
                <stop offset="100%" stopColor="#090712" />
              </radialGradient>
              <linearGradient id={`hoodie-${uid}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#262238" />
                <stop offset="100%" stopColor="#0d0b14" />
              </linearGradient>
              <linearGradient id={`skin-${uid}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#e8b89a" />
                <stop offset="100%" stopColor="#c58b6b" />
              </linearGradient>
              <linearGradient id={`lens-${uid}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#1e1b4b" />
                <stop offset="50%" stopColor="#312e81" />
                <stop offset="100%" stopColor="#09090b" />
              </linearGradient>
            </defs>
            <rect width="100" height="100" fill={`url(#bg-${uid})`} />
            <circle cx="50" cy="48" r="38" fill="none" stroke="#a855f7" strokeOpacity="0.35" strokeWidth="3" />
            <path
              d="M12 100 C15 74, 30 68, 50 68 C70 68, 85 74, 88 100 Z"
              fill={`url(#hoodie-${uid})`}
              stroke="#7c3aed"
              strokeOpacity="0.45"
              strokeWidth="1.5"
            />
            <path
              d="M25 78 C24 52, 33 24, 50 22 C67 24, 76 52, 75 78 C66 72, 34 72, 25 78 Z"
              fill="#171424"
            />
            <rect x="43" y="58" width="14" height="16" rx="6" fill="#b47a5b" />
            <path
              d="M34 40 C34 26, 66 26, 66 40 L65 53 C64 62, 57 67, 50 67 C43 67, 36 62, 35 53 Z"
              fill={`url(#skin-${uid})`}
            />
            <path
              d="M31 41 C29 25, 41 16, 53 17 C65 18, 71 27, 68 41 C65 32, 59 29, 50 29 C40 29, 34 33, 31 41 Z"
              fill="#14111d"
            />
            <path
              d="M36 53 C38 62, 43 67, 50 67 C57 67, 62 62, 64 53 C61 57, 57 59, 50 59 C43 59, 39 57, 36 53 Z"
              fill="#1b1726"
              opacity="0.9"
            />
            <g>
              <rect x="36" y="40" width="12" height="8" rx="2.5" fill={`url(#lens-${uid})`} stroke="#c084fc" strokeWidth="1" />
              <rect x="52" y="40" width="12" height="8" rx="2.5" fill={`url(#lens-${uid})`} stroke="#c084fc" strokeWidth="1" />
              <line x1="48" y1="43" x2="52" y2="43" stroke="#e9d5ff" strokeWidth="1.4" />
              <line x1="38" y1="42" x2="43" y2="46" stroke="#38bdf8" strokeOpacity="0.65" strokeWidth="1.2" />
              <line x1="54" y1="42" x2="59" y2="46" stroke="#38bdf8" strokeOpacity="0.65" strokeWidth="1.2" />
            </g>
          </svg>
        );
    }
  };

  return (
    <div
      style={{ width: size, height: size }}
      className={`relative rounded-full p-[2px] bg-gradient-to-tr ${meta.ringGradient} shadow-[0_0_16px_rgba(139,92,246,0.45)] shrink-0 ${className}`}
    >
      <div className="w-full h-full rounded-full overflow-hidden bg-[#100d1f] flex items-center justify-center">
        {renderArtwork()}
      </div>
    </div>
  );
};
