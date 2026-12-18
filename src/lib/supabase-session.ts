const STORAGE_SESSION_KEY = "briefready_supabase_session_v1";
type AuthSession = { access_token: string; refresh_token?: string; expires_at: number; user: { id: string } };

function config() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  return { url: url.replace(/\/$/, ""), key };
}

async function accessToken() {
  const cfg = config();
  if (!cfg || typeof window === "undefined") return null;
  let session: AuthSession | null = null;
  try {
    session = JSON.parse(window.sessionStorage.getItem(STORAGE_SESSION_KEY) || "null") as AuthSession | null;
  } catch {
    session = null;
  }

  if (session?.access_token && session.expires_at > Date.now() / 1000 + 60) {
    return session.access_token;
  }

  if (session?.refresh_token) {
    const refreshed = await fetch(`${cfg.url}/auth/v1/token?grant_type=refresh_token`, {
      method: "POST",
      headers: { apikey: cfg.key, "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: session.refresh_token }),
    });
    if (refreshed.ok) {
      const payload = await refreshed.json();
      session = {
        access_token: payload.access_token,
        refresh_token: payload.refresh_token,
        expires_at: Math.floor(Date.now() / 1000) + (payload.expires_in ?? 3600),
        user: payload.user,
      };
      window.sessionStorage.setItem(STORAGE_SESSION_KEY, JSON.stringify(session));
      return session.access_token;
    }
  }

  const response = await fetch(`${cfg.url}/auth/v1/signup`, {
    method: "POST",
    headers: { apikey: cfg.key, "Content-Type": "application/json" },
    body: JSON.stringify({ data: { app: "BriefReady" } }),
  });
  if (!response.ok) throw new Error("Supabase sign-in failed. Enable Anonymous Sign-Ins in Supabase Auth settings.");
  const payload = await response.json();
  if (!payload.access_token || !payload.user?.id) throw new Error("Supabase did not return an anonymous session.");
  session = {
    access_token: payload.access_token,
    refresh_token: payload.refresh_token,
    expires_at: Math.floor(Date.now() / 1000) + (payload.expires_in ?? 3600),
    user: payload.user,
  };
  window.sessionStorage.setItem(STORAGE_SESSION_KEY, JSON.stringify(session));
  return session.access_token;
}

export async function loadRemoteBriefSession<T>() {
  const cfg = config();
  if (!cfg) return null;
  const token = await accessToken();
  if (!token) return null;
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
  if (!token) return;
  const stored = JSON.parse(window.sessionStorage.getItem(STORAGE_SESSION_KEY) || "null") as AuthSession | null;
  if (!stored?.user?.id) throw new Error("BriefReady session identity is missing.");
  const response = await fetch(`${cfg.url}/rest/v1/brief_sessions?on_conflict=user_id`, {
    method: "POST",
    headers: {
      apikey: cfg.key,
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates,return=minimal",
    },
    body: JSON.stringify({
      user_id: stored.user.id,
      session_data: sessionData,
      updated_at: new Date().toISOString(),
    }),
  });
  if (!response.ok) throw new Error("Could not save your BriefReady session.");
}
