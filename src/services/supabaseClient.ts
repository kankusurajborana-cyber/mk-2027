import { createClient, SupabaseClient } from '@supabase/supabase-js';

const RUNTIME_CFG_KEY = 'mk2027_supabase_runtime_config';

export interface SupabaseRuntimeConfig {
  url: string;
  anonKey: string;
}

export function getSupabaseConfig(): SupabaseRuntimeConfig | null {
  const envUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

  if (
    envUrl &&
    envKey &&
    !envUrl.includes('your-project-id') &&
    !envKey.includes('your-supabase-anon-key')
  ) {
    return { url: envUrl, anonKey: envKey };
  }

  try {
    const raw = localStorage.getItem(RUNTIME_CFG_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SupabaseRuntimeConfig;
    if (parsed.url && parsed.anonKey) return parsed;
  } catch {
    return null;
  }
  return null;
}

let cachedClient: SupabaseClient | null = null;
let cachedSignature = '';

export function getSupabaseClient(): SupabaseClient | null {
  const cfg = getSupabaseConfig();
  if (!cfg) return null;
  const sig = `${cfg.url}::${cfg.anonKey}`;
  if (!cachedClient || cachedSignature !== sig) {
    cachedClient = createClient(cfg.url, cfg.anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
    cachedSignature = sig;
  }
  return cachedClient;
}

export function saveSupabaseRuntimeConfig(url: string, anonKey: string): void {
  localStorage.setItem(RUNTIME_CFG_KEY, JSON.stringify({ url: url.trim(), anonKey: anonKey.trim() }));
  cachedClient = null;
  cachedSignature = '';
}

export function clearSupabaseRuntimeConfig(): void {
  localStorage.removeItem(RUNTIME_CFG_KEY);
  cachedClient = null;
  cachedSignature = '';
}
