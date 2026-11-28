'use client';

import { useEffect } from 'react';
import { useChatStore } from './chatStore';

/** Starts live chat (Supabase Realtime + fallback polling) for the whole site; mounted once in app/layout.tsx. */
export default function LiveChat() {
  const connect = useChatStore((s) => s.connect);

  useEffect(() => {
    connect(); // Connect on mount

    return () => {
      useChatStore.getState().disconnect(); // Disconnect on unmount
    };
  }, [connect]);

  return null; // No UI
}
