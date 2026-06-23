import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import "@/app/globals.css";
import { PwaRegister } from "@/components/layout/pwa-register";
import { ToastProvider } from "@/components/layout/toast-provider";
import { DemoDataProvider } from "@/features/demo-data/demo-data-provider";

export const metadata: Metadata = {
  title: "AI Physique Coach",
  description:
    "A mobile-first coaching PWA for evidence-based physique nutrition, body composition, training, and performance tracking.",
  applicationName: "AI Physique Coach",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "AI Physique Coach"
  },
  formatDetection: {
    telephone: false
  }
};

export const viewport: Viewport = {
  themeColor: "#2563EB",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false
};

export default function RootLayout({
  children
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="font-sans">
        <ToastProvider>
          <DemoDataProvider>
            <PwaRegister />
            {children}
          </DemoDataProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
