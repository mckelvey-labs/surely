import type { Metadata, Viewport } from "next";
import { Nunito } from "next/font/google";
import { AppShell } from "@/components/app-shell";
import { Pwa } from "@/components/pwa";
import { StoreProvider } from "@/components/store";
import { AppThemeProvider } from "@/components/theme-provider";
import "./globals.css";

const nunito = Nunito({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-nunito",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Authly",
    template: "%s · Authly",
  },
  description: "Prior authorization tracker for the office. Data stays on this device.",
  applicationName: "Authly",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Authly",
    statusBarStyle: "default",
  },
  formatDetection: { telephone: false },
  icons: {
    icon: [
      { url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3faf8" },
    { media: "(prefers-color-scheme: dark)", color: "#071422" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${nunito.variable} h-full`} suppressHydrationWarning>
      <body className="min-h-dvh font-sans antialiased">
        <AppThemeProvider>
          <StoreProvider>
            <Pwa />
            <AppShell>{children}</AppShell>
          </StoreProvider>
        </AppThemeProvider>
      </body>
    </html>
  );
}
