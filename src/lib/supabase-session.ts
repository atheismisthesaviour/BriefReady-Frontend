const STORAGE_TOKEN_KEY = "briefready_supabase_access_token_v1";
const STORAGE_USER_KEY = "briefready_supabase_user_id_v1";

function config() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  return { url: url.replace(/\/$/, ""), key };
}

async function accessToken() {
  const cfg = config();
  if (!cfg || typeof window === "undefined") return null;
  const cached = window.sessionStorage.getItem(STORAGE_TOKEN_KEY);
  if (cached) return cached;

  const response = await fetch(`${cfg.url}/auth/v1/signup`, {
    method: "POST",
    headers: { apikey: cfg.key, "Content-Type": "application/json" },
    body: JSON.stringify({ data: { app: "BriefReady" } }),
  });
  if (!response.ok) throw new Error("Supabase anonymous sign-in failed. Enable Anonymous Sign-Ins in Supabase Auth settings.");
  const payload = await response.json();
  const token = payload.access_token as string | undefined;
  const userId = payload.user?.id as string | undefined;
  if (!token || !userId) throw new Error("Supabase did not return an anonymous session.");
  window.sessionStorage.setItem(STORAGE_TOKEN_KEY, token);
  window.sessionStorage.setItem(STORAGE_USER_KEY, userId);
  return token;
}

export async function loadRemoteBriefSession<T>() {
  const cfg = config();
  if (!cfg) return null;
  const token = await accessToken();
  const response = await fetch(`${cfg.url}/rest/v1/brief_sessions?select=session_data&order=updated_at.desc&limit=1`, {
    headers: { apikey: cfg.key, Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Could not load your saved BriefReady session.");
  const rows = await response.json();
  return (rows?.[0]?.session_data as T | undefined) ?? null;
}

export async function saveRemoteBriefSession(sessionData: unknown) {
  const cfg = config();
  if (!cfg) return;
  const token = await accessToken();
  const userId = window.sessionStorage.getItem(STORAGE_USER_KEY);
  if (!userId) throw new Error("BriefReady session identity is missing.");
  const response = await fetch(`${cfg.url}/rest/v1/brief_sessions?on_conflict=user_id`, {
    method: "POST",
    headers: {
      apikey: cfg.key,
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates,return=minimal",
    },
    body: JSON.stringify({ user_id: userId, session_data: sessionData, updated_at: new Date().toISOString() }),
  });
  if (!response.ok) throw new Error("Could not save your BriefReady session.");
}
