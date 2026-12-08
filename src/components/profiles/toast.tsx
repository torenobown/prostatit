"use client";

import { useEffect, useState } from "react";

export function useToast() {
  const [message, setMessage] = useState<{ text: string } | null>(null);
  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(null), 3000);
    return () => window.clearTimeout(timer);
  }, [message]);
  return { message: message?.text, notify: (text: string) => setMessage({ text }) };
}

export function Toast({ message }: { message?: string }) {
  return <div role="status" aria-live="polite" className={message ? "toast" : "sr-only"}>{message}</div>;
}
