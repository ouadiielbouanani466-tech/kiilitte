import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const envUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const envAnon = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export function getStoredSupabaseConfig(): { url: string; anonKey: string } | null {
  const customUrl = typeof localStorage !== 'undefined' ? localStorage.getItem('kiilitte_supabase_url') : null;
  const customKey = typeof localStorage !== 'undefined' ? localStorage.getItem('kiilitte_supabase_anon_key') : null;
  const url = (customUrl || envUrl || '').trim();
  const anonKey = (customKey || envAnon || '').trim();
  if (!url || !anonKey) return null;
  return { url, anonKey };
}

let cachedClient: SupabaseClient | null = null;
let cachedKey = '';

export function getSupabaseClient(): SupabaseClient | null {
  const cfg = getStoredSupabaseConfig();
  if (!cfg) return null;
  const sig = `${cfg.url}|${cfg.anonKey}`;
  if (cachedClient && cachedKey === sig) return cachedClient;
  cachedKey = sig;
  cachedClient = createClient(cfg.url, cfg.anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
    realtime: {
      params: { eventsPerSecond: 10 },
    },
  });
  return cachedClient;
}

export function isSupabaseConfigured(): boolean {
  return Boolean(getStoredSupabaseConfig());
}

export function saveSupabaseConfig(url: string, anonKey: string): void {
  if (!url.trim() || !anonKey.trim()) {
    localStorage.removeItem('kiilitte_supabase_url');
    localStorage.removeItem('kiilitte_supabase_anon_key');
    cachedClient = null;
    cachedKey = '';
    return;
  }
  localStorage.setItem('kiilitte_supabase_url', url.trim());
  localStorage.setItem('kiilitte_supabase_anon_key', anonKey.trim());
  cachedClient = null;
  cachedKey = '';
}
