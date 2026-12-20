"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { usePathname } from "next/navigation";
import {
  ComparisonRole,
  SpiderSceneCanvas,
} from "@/components/three/SpiderSceneCanvas";

interface SpiderStageContextValue {
  activeRole: ComparisonRole;
  setActiveRole: (role: ComparisonRole) => void;
}

const SpiderStageContext = createContext<SpiderStageContextValue>({
  activeRole: "editors",
  setActiveRole: () => undefined,
});

export function useSpiderStage() {
  return useContext(SpiderStageContext);
}

export function SpiderStageProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isLoginPage = pathname === "/login";
  const [activeRole, setActiveRole] = useState<ComparisonRole>("editors");
  const [scrollProgress, setScrollProgress] = useState(0);
  const [scrollVelocity, setScrollVelocity] = useState(0);
  const [pointer, setPointer] = useState({ x: 0, y: 0 });
  const lastScrollRef = useRef({ y: 0, t: 0 });

  useEffect(() => {
    lastScrollRef.current = { y: window.scrollY, t: performance.now() };

    function onScroll() {
      const now = performance.now();
      const y = window.scrollY;
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const progress = Math.min(1, Math.max(0, y / maxScroll));
      const dt = Math.max(8, now - lastScrollRef.current.t);
      const dy = y - lastScrollRef.current.y;
      const velocity = (dy / dt) * 16;

      lastScrollRef.current = { y, t: now };
      setScrollProgress(progress);
      setScrollVelocity(velocity);
    }

    function onPointerMove(e: PointerEvent) {
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      setPointer({ x: nx, y: ny });
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    const decayId = window.setInterval(() => {
      setScrollVelocity((v) => (Math.abs(v) < 0.05 ? 0 : v * 0.72));
    }, 60);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onPointerMove);
      window.clearInterval(decayId);
    };
  }, []);

  return (
    <SpiderStageContext.Provider value={{ activeRole, setActiveRole }}>
      <SpiderSceneCanvas
        mode={isLoginPage ? "login-roam" : "default"}
        activeRole={activeRole}
        scrollProgress={scrollProgress}
        scrollVelocity={scrollVelocity}
        pointer={pointer}
        modelPath="/models/spider.glb"
      />
      {children}
    </SpiderStageContext.Provider>
  );
}
