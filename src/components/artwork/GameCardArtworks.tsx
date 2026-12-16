import React from 'react';
import type { GameId } from '../../data/gamesCatalog';

export const GameCardArtwork: React.FC<{ gameId: GameId }> = ({ gameId }) => {
  switch (gameId) {
    case 'mafia':
      return (
        <svg viewBox="0 0 320 200" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <radialGradient id="mafiaGlow" cx="35%" cy="40%" r="70%">
              <stop offset="0%" stopColor="#dc2626" stopOpacity="0.8" />
              <stop offset="55%" stopColor="#7f1d1d" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#0f0407" />
            </radialGradient>
            <linearGradient id="mafiaCoat" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#271216" />
              <stop offset="100%" stopColor="#090406" />
            </linearGradient>
          </defs>
          <rect width="320" height="200" fill="url(#mafiaGlow)" />
          {/* Background silhouettes */}
          <path d="M10 200 L25 130 L42 132 L54 200 Z" fill="#1b070a" opacity="0.65" />
          <path d="M250 200 L265 122 L288 124 L305 200 Z" fill="#1b070a" opacity="0.65" />
          {/* Detective in trenchcoat & fedora */}
          <g transform="translate(88, 12)">
            {/* Hat */}
            <path d="M26 42 L106 42 C96 34, 86 35, 82 18 L52 16 C48 34, 36 34, 26 42 Z" fill="#120709" stroke="#ef4444" strokeOpacity="0.5" strokeWidth="1.4" />
            <ellipse cx="66" cy="42" rx="46" ry="7" fill="#1a090c" stroke="#f87171" strokeOpacity="0.45" strokeWidth="1" />
            {/* Face silhouette */}
            <path d="M48 45 L84 45 L80 86 C75 94, 57 94, 52 86 Z" fill="#2c1215" />
            <path d="M68 45 L84 45 L80 86 C74 93, 66 92, 66 86 Z" fill="#7f1d1d" opacity="0.5" />
            {/* Coat collar & shoulders */}
            <path d="M0 188 C8 122, 34 92, 54 90 L80 90 C102 92, 126 122, 136 188 Z" fill="url(#mafiaCoat)" stroke="#dc2626" strokeOpacity="0.35" strokeWidth="1.4" />
            <path d="M46 90 L66 135 L86 90" fill="none" stroke="#991b1b" strokeWidth="2.5" />
            {/* Pipe & smoke */}
            <path d="M77 78 L106 88 L112 80 L118 83 L113 94 L77 82 Z" fill="#3f1d1b" />
            <path d="M114 76 C118 62, 108 52, 118 38 C126 28, 116 14, 128 4" fill="none" stroke="#fca5a5" strokeOpacity="0.35" strokeWidth="3" strokeLinecap="round" />
          </g>
        </svg>
      );

    case 'word-guess':
      return (
        <svg viewBox="0 0 320 200" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <radialGradient id="wordBg" cx="35%" cy="35%" r="75%">
              <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.7" />
              <stop offset="50%" stopColor="#92400e" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#1c0f04" />
            </radialGradient>
            <linearGradient id="woodTile" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fcd34d" />
              <stop offset="55%" stopColor="#d97706" />
              <stop offset="100%" stopColor="#92400e" />
            </linearGradient>
          </defs>
          <rect width="320" height="200" fill="url(#wordBg)" />
          {/* Golden light rays */}
          <path d="M0 40 L210 10 L180 65 L0 95 Z" fill="#fef3c7" opacity="0.14" />
          {/* 3D Wooden Letter Tiles (ه - د - ل) */}
          {[
            { x: 34, y: 50, rot: -12, char: 'ه' },
            { x: 108, y: 38, rot: -7, char: 'د' },
            { x: 182, y: 30, rot: -2, char: 'ل' },
          ].map((tile, i) => (
            <g key={i} transform={`translate(${tile.x}, ${tile.y}) rotate(${tile.rot})`}>
              {/* Tile shadow */}
              <rect x="4" y="10" width="60" height="62" rx="11" fill="#451a03" opacity="0.65" />
              {/* Tile depth */}
              <rect x="0" y="6" width="60" height="62" rx="11" fill="#78350f" />
              {/* Tile top face */}
              <rect x="0" y="0" width="60" height="60" rx="11" fill="url(#woodTile)" stroke="#fde68a" strokeWidth="1.2" />
              <text
                x="30"
                y="41"
                textAnchor="middle"
                fontSize="33"
                fontWeight="800"
                fill="#291202"
                fontFamily="Vazirmatn, sans-serif"
              >
                {tile.char}
              </text>
            </g>
          ))}
        </svg>
      );

    case 'trivia':
      return (
        <svg viewBox="0 0 320 200" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <radialGradient id="triviaBg" cx="50%" cy="45%" r="70%">
              <stop offset="0%" stopColor="#2563eb" stopOpacity="0.7" />
              <stop offset="60%" stopColor="#1e1b4b" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#050816" />
            </radialGradient>
            <radialGradient id="orbGrad" cx="45%" cy="35%" r="55%">
              <stop offset="0%" stopColor="#93c5fd" stopOpacity="0.85" />
              <stop offset="50%" stopColor="#3b82f6" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#1d4ed8" stopOpacity="0.9" />
            </radialGradient>
            <filter id="orbGlow" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="6" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <rect width="320" height="200" fill="url(#triviaBg)" />
          {/* Pedestal */}
          <ellipse cx="160" cy="148" rx="76" ry="16" fill="#0f172a" stroke="#60a5fa" strokeWidth="2" />
          <ellipse cx="160" cy="144" rx="56" ry="10" fill="#1e3a8a" stroke="#93c5fd" strokeOpacity="0.6" strokeWidth="1.5" />
          {/* Glowing crystal orb */}
          <circle cx="160" cy="84" r="54" fill="url(#orbGrad)" stroke="#93c5fd" strokeWidth="2" filter="url(#orbGlow)" />
          <ellipse cx="142" cy="58" rx="18" ry="10" transform="rotate(-24 142 58)" fill="#ffffff" opacity="0.28" />
          {/* Golden glowing Question Mark */}
          <text
            x="160"
            y="108"
            textAnchor="middle"
            fontSize="74"
            fontWeight="900"
            fill="#fbbf24"
            stroke="#f59e0b"
            strokeWidth="2"
            fontFamily="Outfit, sans-serif"
            filter="url(#orbGlow)"
          >
            ?
          </text>
        </svg>
      );

    case 'truth-dare':
      return (
        <svg viewBox="0 0 320 200" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <radialGradient id="tdBg" cx="48%" cy="45%" r="72%">
              <stop offset="0%" stopColor="#db2777" stopOpacity="0.7" />
              <stop offset="55%" stopColor="#581c87" stopOpacity="0.7" />
              <stop offset="100%" stopColor="#0f0414" />
            </radialGradient>
            <linearGradient id="lightMask" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#f8fafc" />
              <stop offset="100%" stopColor="#cbd5e1" />
            </linearGradient>
          </defs>
          <rect width="320" height="200" fill="url(#tdBg)" />
          {/* Dark mysterious mask (right) */}
          <g transform="translate(174, 24) rotate(8)">
            <path d="M8 8 C28 2, 56 2, 74 10 L70 58 C66 84, 52 98, 38 98 C24 98, 12 82, 8 56 Z" fill="#1e1633" stroke="#a855f7" strokeOpacity="0.6" strokeWidth="1.5" />
            <ellipse cx="26" cy="40" rx="8" ry="4" fill="#090412" />
            <ellipse cx="52" cy="40" rx="8" ry="4" fill="#090412" />
            <path d="M26 70 Q39 62 52 70" fill="none" stroke="#c084fc" strokeWidth="2.5" strokeLinecap="round" />
          </g>
          {/* Smiling light drama mask (left) */}
          <g transform="translate(88, 16) rotate(-10)">
            <path d="M6 10 C28 0, 58 0, 78 10 L74 62 C70 88, 54 104, 40 104 C24 104, 10 88, 6 62 Z" fill="url(#lightMask)" stroke="#f472b6" strokeWidth="1.5" />
            <path d="M18 38 Q27 30 35 38" fill="#1e1b4b" />
            <path d="M46 38 Q55 30 63 38" fill="#1e1b4b" />
            <path d="M24 64 Q40 82 56 64 Z" fill="#1e1b4b" />
          </g>
        </svg>
      );

    case 'chess':
      return (
        <svg viewBox="0 0 320 200" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <radialGradient id="chessBg" cx="50%" cy="35%" r="75%">
              <stop offset="0%" stopColor="#d97706" stopOpacity="0.55" />
              <stop offset="55%" stopColor="#292524" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#0c0a09" />
            </radialGradient>
            <linearGradient id="goldPiece" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fef3c7" />
              <stop offset="55%" stopColor="#d97706" />
              <stop offset="100%" stopColor="#78350f" />
            </linearGradient>
          </defs>
          <rect width="320" height="200" fill="url(#chessBg)" />
          {/* Perspective chessboard floor */}
          <polygon points="0,150 320,150 320,200 0,200" fill="#1c1917" />
          <polygon points="40,150 95,150 70,200 0,200" fill="#a8896c" opacity="0.45" />
          <polygon points="150,150 205,150 200,200 135,200" fill="#a8896c" opacity="0.45" />
          <polygon points="260,150 315,150 320,200 265,200" fill="#a8896c" opacity="0.45" />
          {/* Dark Knight (right) */}
          <g transform="translate(210, 48)">
            <path d="M22 10 C38 8, 52 24, 52 46 C52 64, 46 82, 54 96 L12 96 C18 76, 20 62, 16 48 L4 52 C2 40, 10 22, 22 10 Z" fill="#18181b" stroke="#71717a" strokeWidth="1.5" />
            <rect x="6" y="96" width="52" height="10" rx="4" fill="#27272a" />
          </g>
          {/* Pawn (left) */}
          <g transform="translate(88, 66)">
            <circle cx="22" cy="16" r="12" fill="url(#goldPiece)" />
            <path d="M12 30 L32 30 L38 78 L6 78 Z" fill="url(#goldPiece)" />
            <rect x="2" y="78" width="40" height="9" rx="4" fill="#b45309" />
          </g>
          {/* Central White/Gold King */}
          <g transform="translate(136, 18)">
            <rect x="25" y="0" width="6" height="18" rx="1.5" fill="#fef3c7" />
            <rect x="19" y="5" width="18" height="6" rx="1.5" fill="#fef3c7" />
            <path d="M12 20 L44 20 L38 40 L44 46 L12 46 L18 40 Z" fill="url(#goldPiece)" stroke="#fef3c7" strokeWidth="1" />
            <path d="M15 46 L41 46 L48 118 L8 118 Z" fill="url(#goldPiece)" />
            <rect x="4" y="118" width="48" height="12" rx="5" fill="#92400e" stroke="#fde68a" strokeWidth="1" />
          </g>
        </svg>
      );

    case 'guess-song':
      return (
        <svg viewBox="0 0 320 200" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <radialGradient id="songBg" cx="50%" cy="45%" r="72%">
              <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.85" />
              <stop offset="55%" stopColor="#1e1b4b" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#050512" />
            </radialGradient>
            <linearGradient id="headphoneBand" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="50%" stopColor="#818cf8" />
              <stop offset="100%" stopColor="#c084fc" />
            </linearGradient>
          </defs>
          <rect width="320" height="200" fill="url(#songBg)" />
          {/* Glowing Music Note (left) */}
          <g transform="translate(46, 30) rotate(-10)">
            <path d="M22 14 L58 6 L58 58 C58 66, 50 72, 42 70 C36 68, 34 61, 38 56 C41 52, 47 51, 51 53 L51 24 L29 29 L29 66 C29 74, 21 80, 13 78 C7 76, 5 69, 9 64 C12 60, 18 59, 22 61 Z" fill="#60a5fa" stroke="#c4b5fd" strokeWidth="1.5" />
          </g>
          {/* Futuristic Over-ear Headphones */}
          <g transform="translate(110, 22) rotate(12)">
            <path d="M22 86 C22 22, 138 22, 138 86" fill="none" stroke="url(#headphoneBand)" strokeWidth="14" strokeLinecap="round" />
            <path d="M28 84 C28 32, 132 32, 132 84" fill="none" stroke="#0f172a" strokeWidth="6" strokeLinecap="round" />
            {/* Left earcup */}
            <rect x="6" y="70" width="32" height="58" rx="14" fill="#1e1b4b" stroke="#38bdf8" strokeWidth="2.5" />
            <rect x="14" y="80" width="12" height="38" rx="6" fill="#312e81" />
            {/* Right earcup */}
            <rect x="122" y="70" width="32" height="58" rx="14" fill="#1e1b4b" stroke="#c084fc" strokeWidth="2.5" />
            <rect x="134" y="80" width="12" height="38" rx="6" fill="#312e81" />
          </g>
        </svg>
      );

    case 'hokm':
      return (
        <svg viewBox="0 0 320 200" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <radialGradient id="hokmBg" cx="45%" cy="45%" r="72%">
              <stop offset="0%" stopColor="#7e22ce" stopOpacity="0.75" />
              <stop offset="55%" stopColor="#3b0764" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#090312" />
            </radialGradient>
          </defs>
          <rect width="320" height="200" fill="url(#hokmBg)" />
          {/* King of Hearts Card */}
          <g transform="translate(46, 36) rotate(-14)">
            <rect x="0" y="0" width="76" height="108" rx="9" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="1.5" />
            <text x="10" y="22" fontSize="16" fontWeight="800" fill="#dc2626" fontFamily="Outfit, sans-serif">K</text>
            <path d="M15 28 C12 24, 7 26, 7 30 C7 34, 15 40, 15 40 C15 40, 23 34, 23 30 C23 26, 18 24, 15 28 Z" fill="#dc2626" />
            <rect x="18" y="24" width="40" height="60" rx="4" fill="#fef2f2" stroke="#f59e0b" strokeWidth="1.4" />
            <path d="M26 42 L38 30 L50 42 L46 58 L30 58 Z" fill="#dc2626" />
            <circle cx="38" cy="48" r="7" fill="#fbbf24" />
          </g>
          {/* Ace of Spades Card */}
          <g transform="translate(116, 28) rotate(8)">
            <rect x="0" y="0" width="78" height="110" rx="9" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
            <text x="10" y="22" fontSize="16" fontWeight="800" fill="#0f172a" fontFamily="Outfit, sans-serif">A</text>
            <path d="M39 36 C28 50, 22 57, 22 64 C22 71, 28 75, 34 72 C36 71, 38 68, 39 66 C40 68, 42 71, 44 72 C50 75, 56 71, 56 64 C56 57, 50 50, 39 36 Z" fill="#0f172a" />
            <path d="M35 68 L43 68 L46 80 L32 80 Z" fill="#0f172a" />
          </g>
          {/* Poker Chips */}
          <g transform="translate(216, 86)">
            <circle cx="28" cy="40" r="24" fill="#1d4ed8" stroke="#93c5fd" strokeWidth="3" strokeDasharray="8 6" />
            <circle cx="20" cy="24" r="26" fill="#dc2626" stroke="#fecaca" strokeWidth="3" strokeDasharray="8 6" />
            <circle cx="20" cy="24" r="16" fill="#b91c1c" stroke="#ffffff" strokeOpacity="0.6" strokeWidth="1.5" />
          </g>
        </svg>
      );

    case 'backgammon':
      return (
        <svg viewBox="0 0 320 200" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <radialGradient id="tavlaBg" cx="45%" cy="45%" r="72%">
              <stop offset="0%" stopColor="#b45309" stopOpacity="0.8" />
              <stop offset="55%" stopColor="#451a03" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#140802" />
            </radialGradient>
          </defs>
          <rect width="320" height="200" fill="url(#tavlaBg)" />
          {/* Wooden Board Frame */}
          <g transform="translate(26, 22) rotate(-5)">
            <rect x="0" y="0" width="268" height="148" rx="8" fill="#78350f" stroke="#d97706" strokeWidth="3" />
            <rect x="10" y="10" width="114" height="128" fill="#d6b382" />
            <rect x="144" y="10" width="114" height="128" fill="#d6b382" />
            {/* Top triangles */}
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <React.Fragment key={`t${i}`}>
                <polygon
                  points={`${12 + i * 18},10 ${30 + i * 18},10 ${21 + i * 18},64`}
                  fill={i % 2 === 0 ? '#7c2d12' : '#1c1917'}
                />
                <polygon
                  points={`${146 + i * 18},10 ${164 + i * 18},10 ${155 + i * 18},64`}
                  fill={i % 2 === 0 ? '#7c2d12' : '#1c1917'}
                />
              </React.Fragment>
            ))}
            {/* Bottom triangles */}
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <React.Fragment key={`b${i}`}>
                <polygon
                  points={`${12 + i * 18},138 ${30 + i * 18},138 ${21 + i * 18},84`}
                  fill={i % 2 === 0 ? '#1c1917' : '#7c2d12'}
                />
                <polygon
                  points={`${146 + i * 18},138 ${164 + i * 18},138 ${155 + i * 18},84`}
                  fill={i % 2 === 0 ? '#1c1917' : '#7c2d12'}
                />
              </React.Fragment>
            ))}
            {/* Checkers */}
            <circle cx="21" cy="22" r="8" fill="#fef3c7" stroke="#92400e" strokeWidth="1.2" />
            <circle cx="21" cy="38" r="8" fill="#fef3c7" stroke="#92400e" strokeWidth="1.2" />
            <circle cx="155" cy="126" r="8" fill="#1c1917" stroke="#57534e" strokeWidth="1.2" />
            <circle cx="155" cy="110" r="8" fill="#1c1917" stroke="#57534e" strokeWidth="1.2" />
            {/* White Die in center */}
            <g transform="translate(86, 86) rotate(12)">
              <rect x="0" y="0" width="34" height="34" rx="7" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.5" />
              <circle cx="10" cy="10" r="2.6" fill="#0f172a" />
              <circle cx="24" cy="10" r="2.6" fill="#0f172a" />
              <circle cx="17" cy="17" r="2.6" fill="#0f172a" />
              <circle cx="10" cy="24" r="2.6" fill="#0f172a" />
              <circle cx="24" cy="24" r="2.6" fill="#0f172a" />
            </g>
          </g>
        </svg>
      );

    case 'ludo':
      return (
        <svg viewBox="0 0 320 200" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <radialGradient id="ludoBg" cx="45%" cy="45%" r="72%">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.65" />
              <stop offset="55%" stopColor="#064e3b" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#04120e" />
            </radialGradient>
          </defs>
          <rect width="320" height="200" fill="url(#ludoBg)" />
          <g transform="translate(75, 22) rotate(-6)">
            <rect x="0" y="0" width="152" height="152" rx="18" fill="#0f172a" stroke="#34d399" strokeOpacity="0.5" strokeWidth="2" />
            <rect x="10" y="10" width="52" height="52" rx="10" fill="#ef4444" opacity="0.85" />
            <rect x="90" y="10" width="52" height="52" rx="10" fill="#3b82f6" opacity="0.85" />
            <rect x="10" y="90" width="52" height="52" rx="10" fill="#10b981" opacity="0.85" />
            <rect x="90" y="90" width="52" height="52" rx="10" fill="#f59e0b" opacity="0.85" />
            <polygon points="62,62 90,62 76,76" fill="#3b82f6" />
            <polygon points="90,62 90,90 76,76" fill="#f59e0b" />
            <polygon points="62,90 90,90 76,76" fill="#10b981" />
            <polygon points="62,62 62,90 76,76" fill="#ef4444" />
            <circle cx="36" cy="36" r="10" fill="#fff" opacity="0.9" />
            <circle cx="116" cy="36" r="10" fill="#fff" opacity="0.9" />
            <circle cx="36" cy="116" r="10" fill="#fff" opacity="0.9" />
            <circle cx="116" cy="116" r="10" fill="#fff" opacity="0.9" />
          </g>
          <g transform="translate(206, 108) rotate(12)">
            <rect x="0" y="0" width="44" height="44" rx="10" fill="#ffffff" stroke="#a7f3d0" strokeWidth="2" />
            <circle cx="13" cy="13" r="3.3" fill="#064e3b" />
            <circle cx="31" cy="13" r="3.3" fill="#064e3b" />
            <circle cx="13" cy="22" r="3.3" fill="#064e3b" />
            <circle cx="31" cy="22" r="3.3" fill="#064e3b" />
            <circle cx="13" cy="31" r="3.3" fill="#064e3b" />
            <circle cx="31" cy="31" r="3.3" fill="#064e3b" />
          </g>
        </svg>
      );

    case 'pasoor':
      return (
        <svg viewBox="0 0 320 200" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <radialGradient id="pasoorBg" cx="45%" cy="45%" r="72%">
              <stop offset="0%" stopColor="#e11d48" stopOpacity="0.72" />
              <stop offset="55%" stopColor="#4c0519" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#100208" />
            </radialGradient>
          </defs>
          <rect width="320" height="200" fill="url(#pasoorBg)" />
          <g transform="translate(66, 36) rotate(-14)">
            <rect x="0" y="0" width="76" height="108" rx="10" fill="#ffffff" stroke="#fecdd3" strokeWidth="2" />
            <text x="10" y="23" fontSize="16" fontWeight="900" fill="#e11d48" fontFamily="Outfit, sans-serif">10</text>
            <polygon points="38,38 56,58 38,78 20,58" fill="#e11d48" />
          </g>
          <g transform="translate(132, 26) rotate(6)">
            <rect x="0" y="0" width="78" height="112" rx="10" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
            <text x="10" y="24" fontSize="17" fontWeight="900" fill="#0f172a" fontFamily="Outfit, sans-serif">J</text>
            <circle cx="39" cy="52" r="14" fill="#0f172a" />
            <path d="M23 86 C23 70, 55 70, 55 86 Z" fill="#f59e0b" />
          </g>
          <g transform="translate(205, 92)">
            <circle cx="24" cy="24" r="24" fill="#f59e0b" stroke="#fef3c7" strokeWidth="2" />
            <text x="24" y="32" textAnchor="middle" fontSize="22" fontWeight="900" fill="#451a03" fontFamily="Vazirmatn, sans-serif">۱۱</text>
          </g>
        </svg>
      );

    case 'connect4':
      return (
        <svg viewBox="0 0 320 200" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <radialGradient id="c4Bg" cx="50%" cy="40%" r="72%">
              <stop offset="0%" stopColor="#0891b2" stopOpacity="0.72" />
              <stop offset="55%" stopColor="#0f172a" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#020617" />
            </radialGradient>
          </defs>
          <rect width="320" height="200" fill="url(#c4Bg)" />
          <g transform="translate(52, 22)">
            <rect x="0" y="0" width="216" height="154" rx="16" fill="#1e3a8a" stroke="#38bdf8" strokeOpacity="0.65" strokeWidth="2.5" />
            {[0, 1, 2, 3, 4].map((c) =>
              [0, 1, 2, 3].map((r) => {
                const isRed = (c === 1 && r === 3) || (c === 2 && r === 2) || (c === 3 && r === 1) || (c === 4 && r === 0);
                const isGold = (c === 2 && r === 3) || (c === 3 && r === 3) || (c === 1 && r === 2) || (c === 3 && r === 2);
                return (
                  <circle
                    key={`${c}-${r}`}
                    cx={28 + c * 40}
                    cy={26 + r * 34}
                    r="13"
                    fill={isRed ? '#f43f5e' : isGold ? '#fbbf24' : '#090d1c'}
                    stroke={isRed ? '#fda4af' : isGold ? '#fef08a' : '#1e293b'}
                    strokeWidth="2"
                  />
                );
              })
            )}
          </g>
        </svg>
      );

    case 'esm-famil':
      return (
        <svg viewBox="0 0 320 200" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <radialGradient id="efBg" cx="45%" cy="40%" r="74%">
              <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.78" />
              <stop offset="55%" stopColor="#2e1065" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#090314" />
            </radialGradient>
          </defs>
          <rect width="320" height="200" fill="url(#efBg)" />
          {[
            { x: 48, y: 42, rot: -10, ch: 'م', color: '#38bdf8' },
            { x: 126, y: 28, rot: 2, ch: 'س', color: '#fbbf24' },
            { x: 204, y: 40, rot: 11, ch: 'آ', color: '#f472b6' },
          ].map((tile, idx) => (
            <g key={idx} transform={`translate(${tile.x}, ${tile.y}) rotate(${tile.rot})`}>
              <rect x="0" y="0" width="64" height="72" rx="14" fill="#171130" stroke={tile.color} strokeWidth="2.5" />
              <text
                x="32"
                y="49"
                textAnchor="middle"
                fontSize="36"
                fontWeight="900"
                fill="#ffffff"
                fontFamily="Vazirmatn, sans-serif"
              >
                {tile.ch}
              </text>
            </g>
          ))}
          <rect x="64" y="132" width="192" height="32" rx="10" fill="#0f0a21" stroke="#a78bfa" strokeOpacity="0.55" strokeWidth="1.5" />
          <text x="160" y="153" textAnchor="middle" fontSize="14" fontWeight="800" fill="#ddd6fe" fontFamily="Vazirmatn, sans-serif">
            اسم · فامیل · شهر · میوه
          </text>
        </svg>
      );

    case 'uno':
      return (
        <svg viewBox="0 0 320 200" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <radialGradient id="unoBg" cx="50%" cy="42%" r="72%">
              <stop offset="0%" stopColor="#dc2626" stopOpacity="0.72" />
              <stop offset="55%" stopColor="#1e1b4b" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#090714" />
            </radialGradient>
          </defs>
          <rect width="320" height="200" fill="url(#unoBg)" />
          <g transform="translate(66, 40) rotate(-14)">
            <rect x="0" y="0" width="70" height="104" rx="12" fill="#0284c7" stroke="#bae6fd" strokeWidth="2.5" />
            <ellipse cx="35" cy="52" rx="22" ry="34" fill="#ffffff" fillOpacity="0.16" transform="rotate(20 35 52)" />
            <text x="35" y="63" textAnchor="middle" fontSize="28" fontWeight="900" fill="#ffffff" fontFamily="Outfit, sans-serif">+2</text>
          </g>
          <g transform="translate(128, 28) rotate(2)">
            <rect x="0" y="0" width="74" height="110" rx="12" fill="#e11d48" stroke="#fecdd3" strokeWidth="2.5" />
            <ellipse cx="37" cy="55" rx="24" ry="36" fill="#ffffff" fillOpacity="0.18" transform="rotate(20 37 55)" />
            <text x="37" y="68" textAnchor="middle" fontSize="34" fontWeight="900" fill="#ffffff" fontFamily="Outfit, sans-serif">7</text>
          </g>
          <g transform="translate(192, 42) rotate(14)">
            <rect x="0" y="0" width="70" height="104" rx="12" fill="#0f172a" stroke="#fbbf24" strokeWidth="2.5" />
            <path d="M35 28 A22 22 0 0 1 57 50 L35 50 Z" fill="#e11d48" />
            <path d="M35 28 A22 22 0 0 0 13 50 L35 50 Z" fill="#0284c7" />
            <path d="M13 50 A22 22 0 0 0 35 72 L35 50 Z" fill="#d97706" />
            <path d="M57 50 A22 22 0 0 1 35 72 L35 50 Z" fill="#059669" />
            <text x="35" y="92" textAnchor="middle" fontSize="14" fontWeight="900" fill="#fde68a" fontFamily="Outfit, sans-serif">+4</text>
          </g>
        </svg>
      );

    case 'battleship':
      return (
        <svg viewBox="0 0 320 200" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <radialGradient id="bsBg" cx="50%" cy="45%" r="72%">
              <stop offset="0%" stopColor="#0284c7" stopOpacity="0.68" />
              <stop offset="60%" stopColor="#082f49" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#020617" />
            </radialGradient>
          </defs>
          <rect width="320" height="200" fill="url(#bsBg)" />
          <g stroke="#38bdf8" strokeOpacity="0.22" strokeWidth="1">
            {[60, 100, 140, 180, 220, 260].map((x) => (
              <line key={`vx-${x}`} x1={x} y1="24" x2={x} y2="176" />
            ))}
            {[40, 74, 108, 142].map((y) => (
              <line key={`hy-${y}`} x1="40" y1={y} x2="280" y2={y} />
            ))}
          </g>
          <path d="M58 122 L248 122 L226 148 L78 148 Z" fill="#334155" stroke="#94a3b8" strokeWidth="2" />
          <rect x="108" y="94" width="76" height="28" rx="6" fill="#475569" stroke="#cbd5e1" strokeWidth="1.5" />
          <rect x="132" y="76" width="28" height="18" rx="4" fill="#64748b" />
          <circle cx="206" cy="108" r="20" fill="none" stroke="#f43f5e" strokeWidth="2.5" strokeDasharray="5 4" />
          <circle cx="206" cy="108" r="8" fill="#f97316" />
          <circle cx="94" cy="64" r="6" fill="#38bdf8" fillOpacity="0.65" />
        </svg>
      );

    case 'pantomime':
      return (
        <svg viewBox="0 0 320 200" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <radialGradient id="pantoBg" cx="50%" cy="38%" r="72%">
              <stop offset="0%" stopColor="#d946ef" stopOpacity="0.72" />
              <stop offset="55%" stopColor="#4c0519" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#090312" />
            </radialGradient>
            <linearGradient id="spotlightBeam" x1="0.5" y1="0" x2="0.5" y2="1">
              <stop offset="0%" stopColor="#fde68a" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#fde68a" stopOpacity="0" />
            </linearGradient>
          </defs>
          <rect width="320" height="200" fill="url(#pantoBg)" />
          <polygon points="160,0 70,200 250,200" fill="url(#spotlightBeam)" />
          {/* 3 / 5 / 7 Scoring Tier Cards */}
          <g transform="translate(50, 42) rotate(-14)">
            <rect x="0" y="0" width="54" height="74" rx="10" fill="#064e3b" stroke="#34d399" strokeWidth="2" />
            <text x="27" y="45" textAnchor="middle" fontSize="28" fontWeight="900" fill="#a7f3d0" fontFamily="Vazirmatn, sans-serif">۳</text>
          </g>
          <g transform="translate(216, 42) rotate(14)">
            <rect x="0" y="0" width="54" height="74" rx="10" fill="#881337" stroke="#fb7185" strokeWidth="2" />
            <text x="27" y="45" textAnchor="middle" fontSize="28" fontWeight="900" fill="#fecdd3" fontFamily="Vazirmatn, sans-serif">۷</text>
          </g>
          <g transform="translate(131, 28)">
            <rect x="0" y="0" width="58" height="80" rx="12" fill="#78350f" stroke="#fbbf24" strokeWidth="2.5" />
            <text x="29" y="49" textAnchor="middle" fontSize="32" fontWeight="900" fill="#fef3c7" fontFamily="Vazirmatn, sans-serif">۵</text>
          </g>
          {/* Expressive Theater Mask */}
          <g transform="translate(120, 96)">
            <path d="M10 8 C28 0, 52 0, 70 8 L66 46 C62 68, 50 78, 40 78 C30 78, 18 68, 14 46 Z" fill="#f8fafc" stroke="#f472b6" strokeWidth="2" />
            <path d="M22 30 Q29 22 36 30" fill="none" stroke="#1e1b4b" strokeWidth="3" strokeLinecap="round" />
            <path d="M44 30 Q51 22 58 30" fill="none" stroke="#1e1b4b" strokeWidth="3" strokeLinecap="round" />
            <path d="M27 48 Q40 62 53 48" fill="none" stroke="#be123c" strokeWidth="3" strokeLinecap="round" />
          </g>
        </svg>
      );

    case 'spy':
      return (
        <svg viewBox="0 0 320 200" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <radialGradient id="spyBg" cx="50%" cy="42%" r="72%">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.62" />
              <stop offset="55%" stopColor="#064e3b" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#04080f" />
            </radialGradient>
          </defs>
          <rect width="320" height="200" fill="url(#spyBg)" />
          {/* Radar Grid Rings */}
          <circle cx="160" cy="100" r="72" fill="none" stroke="#34d399" strokeOpacity="0.22" strokeWidth="1.5" />
          <circle cx="160" cy="100" r="48" fill="none" stroke="#34d399" strokeOpacity="0.25" strokeWidth="1.5" strokeDasharray="4 4" />
          {/* Detective Hat Silhouette */}
          <ellipse cx="160" cy="90" rx="54" ry="11" fill="#0f172a" stroke="#6ee7b7" strokeWidth="2" />
          <path d="M126 86 L136 52 Q160 44 184 52 L194 86 Z" fill="#1e293b" stroke="#6ee7b7" strokeWidth="2" />
          <rect x="132" y="75" width="56" height="8" rx="2" fill="#f59e0b" />
          {/* Magnifier */}
          <circle cx="206" cy="126" r="24" fill="#052e16" fillOpacity="0.8" stroke="#fbbf24" strokeWidth="3.5" />
          <line x1="224" y1="144" x2="246" y2="166" stroke="#fbbf24" strokeWidth="6" strokeLinecap="round" />
          <text x="206" y="135" textAnchor="middle" fontSize="24" fontWeight="900" fill="#fef08a" fontFamily="Vazirmatn, sans-serif">؟</text>
        </svg>
      );

    case 'othello':
      return (
        <svg viewBox="0 0 320 200" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <radialGradient id="othBg" cx="50%" cy="45%" r="72%">
              <stop offset="0%" stopColor="#16a34a" stopOpacity="0.7" />
              <stop offset="58%" stopColor="#064e3b" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#02140d" />
            </radialGradient>
          </defs>
          <rect width="320" height="200" fill="url(#othBg)" />
          <g stroke="#34d399" strokeOpacity="0.28" strokeWidth="1.5">
            {[80, 120, 160, 200, 240].map((x) => (
              <line key={`ox-${x}`} x1={x} y1="20" x2={x} y2="180" />
            ))}
            {[60, 100, 140].map((y) => (
              <line key={`oy-${y}`} x1="80" y1={y} x2="240" y2={y} />
            ))}
          </g>
          {/* Classic 4 Center Discs + Corner */}
          <circle cx="140" cy="80" r="16" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
          <circle cx="180" cy="80" r="16" fill="#0f172a" stroke="#64748b" strokeWidth="2" />
          <circle cx="140" cy="120" r="16" fill="#0f172a" stroke="#64748b" strokeWidth="2" />
          <circle cx="180" cy="120" r="16" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
          <circle cx="220" cy="80" r="6" fill="#fbbf24" fillOpacity="0.85" />
          <circle cx="100" cy="120" r="6" fill="#fbbf24" fillOpacity="0.85" />
        </svg>
      );

    case 'snakes-ladders':
      return (
        <svg viewBox="0 0 320 200" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <radialGradient id="slBg" cx="50%" cy="42%" r="72%">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.62" />
              <stop offset="55%" stopColor="#311042" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#090714" />
            </radialGradient>
          </defs>
          <rect width="320" height="200" fill="url(#slBg)" />
          {/* Tilted Wooden Ladder */}
          <g transform="translate(88, 34) rotate(-14)">
            <line x1="0" y1="0" x2="0" y2="124" stroke="#fbbf24" strokeWidth="6" strokeLinecap="round" />
            <line x1="34" y1="0" x2="34" y2="124" stroke="#fbbf24" strokeWidth="6" strokeLinecap="round" />
            {[18, 44, 70, 96].map((ry) => (
              <line key={ry} x1="0" y1={ry} x2="34" y2={ry} stroke="#fde68a" strokeWidth="5" strokeLinecap="round" />
            ))}
          </g>
          {/* Curved Serpent */}
          <path d="M232 42 C264 76, 176 96, 214 134 C232 152, 184 166, 166 154" fill="none" stroke="#f43f5e" strokeWidth="14" strokeLinecap="round" />
          <path d="M232 42 C264 76, 176 96, 214 134 C232 152, 184 166, 166 154" fill="none" stroke="#fda4af" strokeWidth="4" strokeDasharray="8 10" strokeLinecap="round" />
          <circle cx="232" cy="42" r="12" fill="#f43f5e" stroke="#fff" strokeWidth="2" />
          <circle cx="228" cy="39" r="2.2" fill="#fff" />
          <circle cx="236" cy="39" r="2.2" fill="#fff" />
          {/* Die */}
          <rect x="134" y="114" width="42" height="42" rx="10" fill="#ffffff" stroke="#e2e8f0" strokeWidth="2" />
          <circle cx="146" cy="126" r="4" fill="#ef4444" />
          <circle cx="164" cy="126" r="4" fill="#ef4444" />
          <circle cx="155" cy="135" r="4" fill="#ef4444" />
          <circle cx="146" cy="144" r="4" fill="#ef4444" />
          <circle cx="164" cy="144" r="4" fill="#ef4444" />
        </svg>
      );

    case 'shelem':
      return (
        <svg viewBox="0 0 320 200" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <radialGradient id="shlBg" cx="50%" cy="40%" r="72%">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.6" />
              <stop offset="55%" stopColor="#064e3b" stopOpacity="0.94" />
              <stop offset="100%" stopColor="#041510" />
            </radialGradient>
          </defs>
          <rect width="320" height="200" fill="url(#shlBg)" />
          <g transform="translate(88, 34) rotate(-10)">
            <rect width="62" height="92" rx="10" fill="#ffffff" stroke="#e2e8f0" strokeWidth="2" />
            <text x="12" y="24" fontSize="16" fontWeight="900" fill="#0f172a">A</text>
            <text x="31" y="58" textAnchor="middle" fontSize="28" fill="#0f172a">♠</text>
          </g>
          <g transform="translate(130, 26)">
            <rect width="64" height="94" rx="10" fill="#fef3c7" stroke="#f59e0b" strokeWidth="2.5" />
            <text x="12" y="24" fontSize="15" fontWeight="900" fill="#b45309">10</text>
            <text x="32" y="60" textAnchor="middle" fontSize="28" fill="#dc2626">♥</text>
          </g>
          <g transform="translate(172, 38) rotate(10)">
            <rect width="62" height="92" rx="10" fill="#ffffff" stroke="#e2e8f0" strokeWidth="2" />
            <text x="12" y="24" fontSize="16" fontWeight="900" fill="#0f172a">5</text>
            <text x="31" y="58" textAnchor="middle" fontSize="28" fill="#0f172a">♣</text>
          </g>
          <rect x="108" y="136" width="104" height="28" rx="9" fill="#0f172a" fillOpacity="0.82" stroke="#fbbf24" strokeOpacity="0.7" />
          <text x="160" y="155" textAnchor="middle" fontSize="14" fontWeight="900" fill="#fde68a">۱۶۰ کل</text>
        </svg>
      );

    case 'domino':
      return (
        <svg viewBox="0 0 320 200" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <radialGradient id="domBg" cx="50%" cy="45%" r="72%">
              <stop offset="0%" stopColor="#14b8a6" stopOpacity="0.55" />
              <stop offset="55%" stopColor="#1e1b4b" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#090714" />
            </radialGradient>
          </defs>
          <rect width="320" height="200" fill="url(#domBg)" />
          {/* Tilted Double-Six Domino */}
          <g transform="translate(96, 36) rotate(-8)">
            <rect width="58" height="112" rx="11" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2.5" />
            <line x1="8" y1="56" x2="50" y2="56" stroke="#94a3b8" strokeWidth="2" />
            {[16, 28, 40].map((y) => (
              <g key={`d1-${y}`}>
                <circle cx="18" cy={y} r="3.6" fill="#0f172a" />
                <circle cx="40" cy={y} r="3.6" fill="#0f172a" />
              </g>
            ))}
            {[72, 84, 96].map((y) => (
              <g key={`d2-${y}`}>
                <circle cx="18" cy={y} r="3.6" fill="#f59e0b" />
                <circle cx="40" cy={y} r="3.6" fill="#f59e0b" />
              </g>
            ))}
          </g>
          {/* Horizontal Domino */}
          <g transform="translate(154, 88) rotate(8)">
            <rect width="104" height="52" rx="10" fill="#1e293b" stroke="#38bdf8" strokeWidth="2.5" />
            <line x1="52" y1="8" x2="52" y2="44" stroke="#64748b" strokeWidth="2" />
            <circle cx="16" cy="16" r="3.5" fill="#fbbf24" />
            <circle cx="36" cy="16" r="3.5" fill="#fbbf24" />
            <circle cx="26" cy="26" r="3.5" fill="#fbbf24" />
            <circle cx="16" cy="36" r="3.5" fill="#fbbf24" />
            <circle cx="36" cy="36" r="3.5" fill="#fbbf24" />
            <circle cx="68" cy="18" r="3.8" fill="#34d399" />
            <circle cx="88" cy="34" r="3.8" fill="#34d399" />
          </g>
        </svg>
      );

    case 'dots-boxes':
      return (
        <svg viewBox="0 0 320 200" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <radialGradient id="dbBg" cx="50%" cy="45%" r="72%">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.52" />
              <stop offset="58%" stopColor="#1e1b4b" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#090714" />
            </radialGradient>
          </defs>
          <rect width="320" height="200" fill="url(#dbBg)" />
          {/* Claimed boxes */}
          <rect x="106" y="42" width="54" height="54" rx="6" fill="#10b981" fillOpacity="0.34" stroke="#34d399" strokeWidth="3" />
          <rect x="160" y="96" width="54" height="54" rx="6" fill="#f43f5e" fillOpacity="0.34" stroke="#fb7185" strokeWidth="3" />
          <text x="133" y="77" textAnchor="middle" fontSize="22" fontWeight="900" fill="#6ee7b7">۱</text>
          <text x="187" y="131" textAnchor="middle" fontSize="22" fontWeight="900" fill="#fda4af">۲</text>
          {/* Extra grid edges */}
          <line x1="160" y1="42" x2="214" y2="42" stroke="#38bdf8" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="106" y1="96" x2="106" y2="150" stroke="#fbbf24" strokeWidth="3.5" strokeLinecap="round" />
          {/* Dots */}
          {[106, 160, 214].map((x) =>
            [42, 96, 150].map((y) => (
              <circle key={`db-${x}-${y}`} cx={x} cy={y} r="6" fill="#ffffff" stroke="#0f172a" strokeWidth="2" />
            ))
          )}
        </svg>
      );
  }
};
