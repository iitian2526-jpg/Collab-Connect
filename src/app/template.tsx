"use client";

import React from "react";
import { PageFadeSlide } from "@/components/motion/MotionSections";

export default function Template({ children }: { children: React.ReactNode }) {
  return <PageFadeSlide>{children}</PageFadeSlide>;
}
