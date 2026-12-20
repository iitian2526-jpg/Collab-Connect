"use client";

import React from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "framer-motion";

const RADIAL_SPOKES = [
  "M 600 220 L 600 -30",
  "M 600 220 L 940 -20",
  "M 600 220 L 1220 120",
  "M 600 220 L 1220 360",
  "M 600 220 L 960 520",
  "M 600 220 L 600 520",
  "M 600 220 L 240 520",
  "M 600 220 L -20 360",
  "M 600 220 L -20 120",
  "M 600 220 L 260 -20",
];

const WEB_RINGS = [
  "M 600 120 Q 675 135 695 220 Q 675 305 600 320 Q 525 305 505 220 Q 525 135 600 120 Z",
  "M 600 45 Q 740 75 780 220 Q 740 365 600 395 Q 460 365 420 220 Q 460 75 600 45 Z",
  "M 600 -25 Q 825 25 885 220 Q 825 415 600 465 Q 375 415 315 220 Q 375 25 600 -25 Z",
];

const NETWORK_LINKS = [
  "M 210 130 L 385 185 L 600 220 L 820 155 L 990 110",
  "M 180 320 L 395 280 L 600 220 L 810 295 L 1015 335",
  "M 385 185 L 395 280",
  "M 820 155 L 810 295",
];

const NODES = [
  { cx: 210, cy: 130, r: 3.5, crimson: false, delay: 0.35 },
  { cx: 385, cy: 185, r: 4.5, crimson: true, delay: 0.5 },
  { cx: 600, cy: 220, r: 6, crimson: true, delay: 0.2 },
  { cx: 820, cy: 155, r: 4.5, crimson: true, delay: 0.6 },
  { cx: 990, cy: 110, r: 3.5, crimson: false, delay: 0.75 },
  { cx: 180, cy: 320, r: 3.5, crimson: false, delay: 0.55 },
  { cx: 395, cy: 280, r: 4, crimson: false, delay: 0.65 },
  { cx: 810, cy: 295, r: 4, crimson: true, delay: 0.7 },
  { cx: 1015, cy: 335, r: 3.5, crimson: false, delay: 0.85 },
];

export function HeroWebNetwork() {
  const prefersReduced = useReducedMotion();
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const springX = useSpring(rawX, { stiffness: 120, damping: 24 });
  const springY = useSpring(rawY, { stiffness: 120, damping: 24 });

  const outerX = useSpring(rawX, { stiffness: 80, damping: 28 });
  const outerY = useSpring(rawY, { stiffness: 80, damping: 28 });

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (prefersReduced) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    rawX.set(nx * 18);
    rawY.set(ny * 14);
  }

  function handlePointerLeave() {
    rawX.set(0);
    rawY.set(0);
  }

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      aria-hidden="true"
      className="pointer-events-auto absolute inset-0 overflow-hidden"
    >
      {/* Subtle radial crimson spotlight behind center web */}
      <motion.div
        style={{
          x: outerX,
          y: outerY,
          background:
            "radial-gradient(circle at 50% 38%, rgba(220,38,38,0.28) 0%, rgba(153,27,27,0.12) 38%, rgba(5,5,5,0.96) 76%)",
        }}
        className="pointer-events-none absolute -inset-6"
      />

      <motion.svg
        style={{ x: springX, y: springY }}
        className="pointer-events-none absolute inset-0 h-full w-full"
        viewBox="0 0 1200 480"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <defs>
          <linearGradient id="ccHeroCrimson" x1="0" y1="0" x2="1200" y2="480" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#EF4444" stopOpacity="0.65" />
            <stop offset="50%" stopColor="#DC2626" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#991B1B" stopOpacity="0.3" />
          </linearGradient>
          <linearGradient id="ccHeroSilver" x1="1200" y1="0" x2="0" y2="480" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.38" />
            <stop offset="50%" stopColor="#D4D4D8" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.06" />
          </linearGradient>
        </defs>

        {/* Radial spider-web spokes */}
        {RADIAL_SPOKES.map((d, idx) => (
          <motion.path
            key={d}
            d={d}
            stroke="url(#ccHeroSilver)"
            strokeWidth={1}
            initial={prefersReduced ? false : { pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 0.55 }}
            transition={{
              duration: 1.1,
              delay: idx * 0.05,
              ease: [0.22, 1, 0.36, 1],
            }}
          />
        ))}

        {/* Concentric spider-web rings */}
        {WEB_RINGS.map((d, idx) => (
          <motion.path
            key={d}
            d={d}
            stroke="url(#ccHeroCrimson)"
            strokeWidth={1.1}
            initial={prefersReduced ? false : { pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 0.42 - idx * 0.08 }}
            transition={{
              duration: 1.35,
              delay: 0.25 + idx * 0.14,
              ease: [0.22, 1, 0.36, 1],
            }}
          />
        ))}

        {/* Creator-Brand dynamic connection mesh */}
        {NETWORK_LINKS.map((d, idx) => (
          <motion.path
            key={d}
            d={d}
            stroke={idx % 2 === 0 ? "url(#ccHeroCrimson)" : "url(#ccHeroSilver)"}
            strokeWidth={1.4}
            strokeDasharray="4 4"
            initial={prefersReduced ? false : { pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 0.72 }}
            transition={{
              duration: 1.25,
              delay: 0.4 + idx * 0.12,
              ease: [0.22, 1, 0.36, 1],
            }}
          />
        ))}

        {/* Glowing node vertices */}
        {NODES.map((node, i) => (
          <motion.circle
            key={`${node.cx}-${node.cy}`}
            cx={node.cx}
            cy={node.cy}
            r={node.r}
            fill={node.crimson ? "#EF4444" : "#E4E4E7"}
            initial={prefersReduced ? false : { scale: 0, opacity: 0 }}
            animate={
              prefersReduced
                ? { scale: 1, opacity: 0.85 }
                : {
                    scale: [1, 1.32, 1],
                    opacity: [0.65, 1, 0.65],
                  }
            }
            transition={{
              duration: 3 + (i % 3),
              delay: node.delay,
              repeat: prefersReduced ? 0 : Infinity,
              ease: "easeInOut",
            }}
          />
        ))}
      </motion.svg>
    </div>
  );
}
