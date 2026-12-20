import React from "react";

/**
 * Full-viewport atmospheric backdrop: pitch-black (#050505) edges,
 * deep crimson radial glow (#DC2626 / #EF4444), dark micro-hex mesh,
 * and subtle geometric spider-web geometry.
 */
export function WebBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      <div className="absolute inset-0 cc-hex-mesh" />

      <svg
        className="absolute inset-0 h-full w-full opacity-[0.13]"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <defs>
          <radialGradient id="webStroke" cx="50%" cy="28%" r="60%">
            <stop offset="0%" stopColor="#EF4444" stopOpacity="0.85" />
            <stop offset="45%" stopColor="#991B1B" stopOpacity="0.38" />
            <stop offset="100%" stopColor="#050505" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g stroke="url(#webStroke)" strokeWidth="1">
          <line x1="720" y1="240" x2="720" y2="-40" />
          <line x1="720" y1="240" x2="1120" y2="-40" />
          <line x1="720" y1="240" x2="1480" y2="160" />
          <line x1="720" y1="240" x2="1480" y2="540" />
          <line x1="720" y1="240" x2="1180" y2="940" />
          <line x1="720" y1="240" x2="720" y2="940" />
          <line x1="720" y1="240" x2="260" y2="940" />
          <line x1="720" y1="240" x2="-40" y2="540" />
          <line x1="720" y1="240" x2="-40" y2="160" />
          <line x1="720" y1="240" x2="320" y2="-40" />

          <circle cx="720" cy="240" r="140" />
          <circle cx="720" cy="240" r="280" />
          <circle cx="720" cy="240" r="440" />
          <circle cx="720" cy="240" r="620" />
        </g>
      </svg>

      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 35%, transparent 35%, rgba(5,5,5,0.74) 78%, #050505 100%)",
        }}
      />
    </div>
  );
}
