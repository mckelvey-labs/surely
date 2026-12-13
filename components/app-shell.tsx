"use client";

import { ChevronLeft, Home, Moon, Plus, Settings, Sun } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";

function subscribeTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  media.addEventListener("change", onChange);
  return () => {
    observer.disconnect();
    media.removeEventListener("change", onChange);
  };
}

function readDark() {
  return document.documentElement.classList.contains("dark");
}

function subscribeOnline(onChange: () => void) {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}

function normalize(pathname: string) {
  if (pathname.length > 1 && pathname.endsWith("/")) return pathname.slice(0, -1);
  return pathname || "/";
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = normalize(usePathname() || "/");
  const home = pathname === "/";
  const queue = pathname === "/" || pathname === "/request" || pathname === "/letter";
  const { setTheme } = useTheme();
  const dark = useSyncExternalStore(subscribeTheme, readDark, () => false);
  const offline = useSyncExternalStore(subscribeOnline, () => !navigator.onLine, () => false);

  return (
    <div className="bg-canvas min-h-dvh">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-card focus:px-4 focus:py-2 focus:font-bold"
      >
        Skip to content
      </a>
      <div className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col bg-background md:my-6 md:min-h-[calc(100dvh-3rem)] md:rounded-[2rem] md:shadow-2xl md:ring-1 md:ring-foreground/10">
        <header className="no-print sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-border/80 bg-background/90 px-4 py-2 pt-[max(0.5rem,env(safe-area-inset-top))] backdrop-blur">
          {home ? (
            <div className="flex min-w-0 items-center gap-2">
              <Image src="/icons/icon-192.png" alt="" width={36} height={36} className="size-9" priority />
              <h1 className="truncate text-xl font-extrabold tracking-tight">Authly</h1>
            </div>
          ) : (
            <Link href="/" className="flex h-11 items-center gap-1 rounded-full pr-3 text-base font-extrabold">
              <ChevronLeft className="size-5" aria-hidden />
              Home
            </Link>
          )}
          <button
            type="button"
            className="flex size-11 items-center justify-center rounded-full bg-secondary"
            aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
            onClick={() => setTheme(dark ? "light" : "dark")}
          >
            {dark ? <Sun className="size-5" /> : <Moon className="size-5" />}
          </button>
        </header>
        {offline ? (
          <p role="status" className="no-print bg-secondary px-4 py-2 text-sm font-bold">
            You are offline. Requests already on this device are still here.
          </p>
        ) : null}
        <main id="content" className="flex-1 px-4 py-4 pb-36">
          {children}
        </main>
      </div>
      <nav
        aria-label="Primary"
        className="nav-safe no-print fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-2xl border-t border-border bg-background/95 backdrop-blur md:bottom-6 md:rounded-b-[2rem]"
      >
        <div className="grid grid-cols-3 items-end px-3 pt-1 pb-2">
          <NavLink href="/" label="Queue" active={queue}>
            <Home className="size-6" />
          </NavLink>
          <Link
            href="/new"
            aria-current={pathname === "/new" ? "page" : undefined}
            className="mx-auto -mt-5 flex flex-col items-center gap-1"
          >
            <span className="flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg">
              <Plus className="size-7" aria-hidden />
            </span>
            <span className="text-xs font-extrabold">New</span>
          </Link>
          <NavLink href="/settings" label="Settings" active={pathname === "/settings"}>
            <Settings className="size-6" />
          </NavLink>
        </div>
      </nav>
    </div>
  );
}

function NavLink({
  href,
  label,
  active,
  children,
}: {
  href: string;
  label: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`flex h-14 flex-col items-center justify-center gap-0.5 rounded-2xl text-xs font-extrabold ${active ? "text-foreground" : "text-muted-foreground"}`}
    >
      {children}
      {label}
    </Link>
  );
}
