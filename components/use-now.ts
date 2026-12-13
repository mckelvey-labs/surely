"use client";

import { useEffect, useState } from "react";

export function useNow() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const update = () => setNow(new Date());
    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

export function useTitle(title: string) {
  useEffect(() => {
    document.title = `${title} · Authly`;
  }, [title]);
}
