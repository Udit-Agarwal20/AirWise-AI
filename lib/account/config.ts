export function parseSupabaseConfig(url?: string, key?: string) {
  if (!url || !key || !/^sb_publishable_[A-Za-z0-9_-]{10,}$/.test(key)) return null;
  try {
    const origin = new URL(url);
    const local = ["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname);
    if ((origin.protocol !== "https:" && !(local && origin.protocol === "http:")) ||
        origin.username || origin.password || origin.pathname !== "/" || origin.search || origin.hash) return null;
    return { url: origin.origin, key };
  } catch {
    return null;
  }
}

export function supabaseConfig() {
  return parseSupabaseConfig(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
}
