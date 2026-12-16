import React from 'react';

export const HeroArtwork: React.FC<{ variant?: number }> = ({ variant = 0 }) => {
  return (
    <svg
      viewBox="0 0 380 280"
      className="w-full h-full select-none pointer-events-none"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="heroNebula" cx="55%" cy="50%" r="55%">
          <stop offset="0%" stopColor={variant === 1 ? '#3b82f6' : variant === 2 ? '#ec4899' : '#8b5cf6'} stopOpacity="0.65" />
          <stop offset="45%" stopColor="#4c1d95" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#090714" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="controllerBody" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#28233d" />
          <stop offset="50%" stopColor="#141122" />
          <stop offset="100%" stopColor="#090710" />
        </linearGradient>
        <linearGradient id="controllerRim" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#60a5fa" />
          <stop offset="50%" stopColor="#a855f7" />
          <stop offset="100%" stopColor="#38bdf8" />
        </linearGradient>
        <linearGradient id="cardSurface" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="100%" stopColor="#cbd5e1" />
        </linearGradient>
        <linearGradient id="ringGlow" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#c084fc" stopOpacity="0.9" />
          <stop offset="50%" stopColor="#6366f1" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.9" />
        </linearGradient>
        <filter id="neonBlur" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="8" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Atmospheric glow */}
      <circle cx="215" cy="145" r="135" fill="url(#heroNebula)" />

      {/* Swirling cosmic energy ring */}
      <ellipse
        cx="210"
        cy="145"
        rx="132"
        ry="58"
        transform="rotate(-18 210 145)"
        fill="none"
        stroke="url(#ringGlow)"
        strokeWidth="3.5"
        strokeOpacity="0.55"
        filter="url(#neonBlur)"
      />
      <ellipse
        cx="210"
        cy="145"
        rx="118"
        ry="46"
        transform="rotate(-18 210 145)"
        fill="none"
        stroke="#e879f9"
        strokeWidth="1.2"
        strokeOpacity="0.45"
        strokeDasharray="16 10"
      />

      {/* Chess King Silhouette behind */}
      <g transform="translate(158, 18) rotate(-14)">
        <rect x="14" y="6" width="8" height="3" rx="1" fill="#4f46e5" opacity="0.9" />
        <rect x="16.5" y="2" width="3" height="10" rx="1" fill="#6366f1" />
        <path
          d="M11 14 L25 14 L23 26 L26 30 L10 30 L13 26 Z"
          fill="#1b1630"
          stroke="#818cf8"
          strokeWidth="1.2"
        />
        <path
          d="M12 30 L24 30 L28 62 L8 62 Z"
          fill="#120e21"
          stroke="#6366f1"
          strokeWidth="1.2"
        />
        <rect x="5" y="62" width="26" height="7" rx="3" fill="#1e1b4b" stroke="#818cf8" strokeWidth="1" />
      </g>

      {/* Floating Ace of Spades Card */}
      <g transform="translate(238, 28) rotate(11)">
        <rect
          x="0"
          y="0"
          width="60"
          height="84"
          rx="8"
          fill="url(#cardSurface)"
          stroke="#c084fc"
          strokeWidth="1.4"
        />
        <text x="8" y="18" fontSize="14" fontWeight="800" fill="#0f172a" fontFamily="Outfit, sans-serif">
          A
        </text>
        <path d="M30 28 C21 38, 17 44, 17 49 C17 54, 22 57, 26 55 C28 54, 29 52, 30 50 C31 52, 32 54, 34 55 C38 57, 43 54, 43 49 C43 44, 39 38, 30 28 Z" fill="#0f172a" />
        <path d="M27 52 L33 52 L35 61 L25 61 Z" fill="#0f172a" />
      </g>

      {/* Dark glowing dice top right */}
      <g transform="translate(302, 62) rotate(24)">
        <rect x="0" y="0" width="40" height="40" rx="8" fill="#19132e" stroke="#a855f7" strokeWidth="1.5" />
        <circle cx="11" cy="11" r="2.8" fill="#e9d5ff" />
        <circle cx="29" cy="11" r="2.8" fill="#e9d5ff" />
        <circle cx="20" cy="20" r="2.8" fill="#c084fc" />
        <circle cx="11" cy="29" r="2.8" fill="#e9d5ff" />
        <circle cx="29" cy="29" r="2.8" fill="#e9d5ff" />
      </g>

      {/* Foreground 3D DualSense-inspired Game Controller */}
      <g transform="translate(80, 96) rotate(-8)">
        {/* Glow under controller */}
        <path
          d="M28 58 C14 78, 8 118, 28 134 C46 146, 68 122, 82 98 L164 98 C178 122, 200 146, 218 134 C238 118, 232 78, 218 58 C206 40, 182 32, 152 34 L94 34 C64 32, 40 40, 28 58 Z"
          fill="none"
          stroke="url(#controllerRim)"
          strokeWidth="5"
          strokeOpacity="0.6"
          filter="url(#neonBlur)"
        />
        {/* Main body */}
        <path
          d="M28 58 C14 78, 8 118, 28 134 C46 146, 68 122, 82 98 L164 98 C178 122, 200 146, 218 134 C238 118, 232 78, 218 58 C206 40, 182 32, 152 34 L94 34 C64 32, 40 40, 28 58 Z"
          fill="url(#controllerBody)"
          stroke="url(#controllerRim)"
          strokeWidth="2"
        />
        {/* Touchpad */}
        <path
          d="M84 36 L162 36 L156 72 L90 72 Z"
          fill="#0d0a1a"
          stroke="#60a5fa"
          strokeWidth="1.6"
          strokeOpacity="0.85"
        />
        {/* D-Pad */}
        <g transform="translate(56, 56)">
          <rect x="-4" y="-14" width="8" height="28" rx="2.5" fill="#2c2644" stroke="#64748b" strokeWidth="0.8" />
          <rect x="-14" y="-4" width="28" height="8" rx="2.5" fill="#2c2644" stroke="#64748b" strokeWidth="0.8" />
        </g>
        {/* Face Buttons */}
        <g transform="translate(190, 56)">
          <circle cx="0" cy="-12" r="6" fill="#1e1b33" stroke="#34d399" strokeWidth="1.4" />
          <circle cx="12" cy="0" r="6" fill="#1e1b33" stroke="#fb7185" strokeWidth="1.4" />
          <circle cx="0" cy="12" r="6" fill="#1e1b33" stroke="#60a5fa" strokeWidth="1.4" />
          <circle cx="-12" cy="0" r="6" fill="#1e1b33" stroke="#c084fc" strokeWidth="1.4" />
        </g>
        {/* Analog Sticks */}
        <circle cx="92" cy="88" r="13" fill="#090710" stroke="#475569" strokeWidth="1.5" />
        <circle cx="92" cy="88" r="9" fill="#1f1b30" stroke="#8b5cf6" strokeOpacity="0.6" strokeWidth="1.2" />
        <circle cx="154" cy="88" r="13" fill="#090710" stroke="#475569" strokeWidth="1.5" />
        <circle cx="154" cy="88" r="9" fill="#1f1b30" stroke="#38bdf8" strokeOpacity="0.6" strokeWidth="1.2" />
        {/* Center PS-style glowing emblem */}
        <circle cx="123" cy="85" r="4.5" fill="#8b5cf6" filter="url(#neonBlur)" />
      </g>

      {/* White foreground die bottom right */}
      <g transform="translate(304, 186) rotate(-18)">
        <rect x="0" y="0" width="44" height="44" rx="9" fill="#e2e8f0" stroke="#cbd5e1" strokeWidth="1.5" />
        <circle cx="12" cy="12" r="3" fill="#1e293b" />
        <circle cx="32" cy="12" r="3" fill="#1e293b" />
        <circle cx="12" cy="22" r="3" fill="#1e293b" />
        <circle cx="32" cy="22" r="3" fill="#1e293b" />
        <circle cx="12" cy="32" r="3" fill="#1e293b" />
        <circle cx="32" cy="32" r="3" fill="#1e293b" />
      </g>

      {/* Ambient sparkles */}
      <circle cx="72" cy="64" r="2" fill="#c084fc" opacity="0.85" />
      <circle cx="348" cy="136" r="2.2" fill="#60a5fa" opacity="0.9" />
      <circle cx="272" cy="240" r="1.8" fill="#e879f9" opacity="0.75" />
    </svg>
  );
};
