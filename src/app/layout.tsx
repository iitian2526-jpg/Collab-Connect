import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { WebBackdrop } from "@/components/ui/WebBackdrop";
import { Navbar } from "@/components/layout/Navbar";
import { AIChatDrawer } from "@/components/ai/AIChatDrawer";
import { MotionProvider } from "@/components/motion/MotionProvider";
import { SpiderStageProvider } from "@/components/three/SpiderStageContext";
import { getUserOrNullForUI, isDemoModeEnabled } from "@/lib/auth/session";
import { getStore } from "@/lib/data/store";

export const metadata: Metadata = {
  title: "CollabConnect — AI-Powered Creator & Brand Marketplace",
  description:
    "Discover verified creators, build standout profiles, launch precision campaigns, and collaborate securely with responsible AI.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const currentUser = await getUserOrNullForUI();
  const demoMode = isDemoModeEnabled();
  const store = getStore();
  const unreadNotifications = currentUser
    ? store.notifications.filter(
        (n) => n.userId === currentUser.id && !n.readAt
      ).length
    : 0;

  return (
    <html lang="en" className="dark">
      <body className="bg-[#050505] font-sans text-white antialiased">
        <MotionProvider>
          <WebBackdrop />
          <SpiderStageProvider>
            <div className="relative z-10 flex min-h-screen flex-col">
              <Navbar
                currentUser={currentUser}
                unreadNotifications={unreadNotifications}
                demoMode={demoMode}
              />
              <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
                {children}
              </main>
              <footer className="border-t border-white/15 bg-[#050505]/90 py-6 text-xs text-[#A1A1AA] backdrop-blur-sm">
                <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 sm:flex-row sm:px-6">
                  <p>
                    <span className="font-semibold text-white">CollabConnect</span> — Responsible AI-Powered Creator &amp; Brand Marketplace
                  </p>
                  <p className="text-[#A1A1AA]">
                    <Link href="/pricing" className="text-white hover:underline">
                      Pricing
                    </Link>
                    {" • "}
                    <Link href="/security" className="text-[#EF4444] hover:underline">
                      Security
                    </Link>
                    {" • "}
                    <Link href="/legal/privacy" className="hover:text-white">
                      Privacy
                    </Link>
                    {" • "}
                    <Link href="/legal/terms" className="hover:text-white">
                      Terms
                    </Link>
                    {" • "}
                    <Link href="/legal/refunds" className="hover:text-white">
                      Refunds
                    </Link>
                    {" • "}
                    <Link href="/contact" className="hover:text-white">
                      Contact
                    </Link>
                  </p>
                </div>
              </footer>
              <AIChatDrawer userRole={currentUser?.role ?? "brand"} />
            </div>
          </SpiderStageProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
