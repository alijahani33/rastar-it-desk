import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseEnv, isSupabaseConfigured } from "./config";

let browserClient: SupabaseClient | null = null;

export function createSupabaseBrowserClient(): SupabaseClient | null {
  if (typeof window === "undefined") return null;
  if (!isSupabaseConfigured()) return null;
  if (browserClient) return browserClient;

  const { url, key } = getSupabaseEnv();
  const isStaticExport = process.env.NEXT_PUBLIC_STATIC_EXPORT === "true";

  browserClient = createClient(url, key, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      // Implicit flow works reliably on static GitHub Pages even when the magic link
      // is opened from a mobile mail app or another browser tab without PKCE cookies.
      flowType: isStaticExport ? "implicit" : "pkce",
    },
  });

  return browserClient;
}
