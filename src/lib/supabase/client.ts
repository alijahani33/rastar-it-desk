import { createBrowserClient } from "@supabase/ssr";
import { getSupabaseEnv, isSupabaseConfigured } from "./config";

export function createSupabaseBrowserClient() {
  if (!isSupabaseConfigured()) return null;
  const { url, key } = getSupabaseEnv();
  return createBrowserClient(url, key);
}
