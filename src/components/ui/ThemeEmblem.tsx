import React from "react";

interface ThemeEmblemProps {
  className?: string;
  size?: number;
}

/**
 * Original geometric CollabConnect arachnid-inspired emblem.
 * Uses metallic silver bevel gradients and crimson core highlight —
 * original vector geometry, not copied from any copyrighted mark.
 */
export function ThemeEmblem({ className = "", size = 36 }: ThemeEmblemProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="CollabConnect Emblem"
    >
      <defs>
        <radialGradient id="ccCoreGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#E62429" stopOpacity="0.9" />
          <stop offset="55%" stopColor="#8B0000" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#080808" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ccSilverEdge" x1="12" y1="8" x2="52" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="45%" stopColor="#BFC3C7" />
          <stop offset="100%" stopColor="#585C60" />
        </linearGradient>
      </defs>

      {/* Crimson ambient halo */}
      <circle cx="32" cy="32" r="28" fill="url(#ccCoreGlow)" />

      {/* Geometric web diamond frame */}
      <polygon
        points="32,4 56,22 48,54 16,54 8,22"
        stroke="rgba(200,16,46,0.45)"
        strokeWidth="1"
        fill="rgba(17,17,17,0.75)"
      />

      {/* Original sharp metallic node-and-limb emblem */}
      <path
        d="M32 16 L36 23 L34 31 L36 44 L32 51 L28 44 L30 31 L28 23 Z"
        fill="#111111"
        stroke="url(#ccSilverEdge)"
        strokeWidth="1.5"
      />
      {/* Upper symmetric vector struts */}
      <path
        d="M29 24 L18 17 L13 10 M35 24 L46 17 L51 10"
        stroke="url(#ccSilverEdge)"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M29 28 L14 27 L11 36 M35 28 L50 27 L53 36"
        stroke="url(#ccSilverEdge)"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Lower converging vector struts */}
      <path
        d="M29 33 L18 42 L24 56 M35 33 L46 42 L40 56"
        stroke="url(#ccSilverEdge)"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Crimson node accent */}
      <circle cx="32" cy="27" r="2.2" fill="#E62429" />
    </svg>
  );
}
