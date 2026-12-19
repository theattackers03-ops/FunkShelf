import { createClient } from "npm:@supabase/supabase-js@2.57.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function getKeyFromMap(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  try { const parsed = JSON.parse(raw); return parsed.default ?? Object.values(parsed)[0] as string; }
  catch { return undefined; }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "POST required" }, 405);

  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? getKeyFromMap(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS"));
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? getKeyFromMap(Deno.env.get("SUPABASE_SECRET_KEYS"));
  if (!url || !anonKey || !serviceKey) return json({ error: "Supabase server configuration is incomplete" }, 500);

  const authorization = req.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return json({ error: "Authentication required" }, 401);
  const userClient = createClient(url, anonKey, { global: { headers: { Authorization: authorization } }, auth: { persistSession: false, autoRefreshToken: false } });
  const { data: { user }, error: authError } = await userClient.auth.getUser();
  if (authError || !user) return json({ error: "Invalid user session" }, 401);

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  let body: { action?: string; token?: string; platform?: string; locale?: string };
  try { body = await req.json(); } catch { return json({ error: "Invalid JSON" }, 400); }

  const token = typeof body.token === "string" ? body.token.trim() : "";
  if (!token || token.length > 4096) return json({ error: "Invalid FCM token" }, 400);

  if (body.action === "remove") {
    const { error } = await admin.from("user_push_tokens").delete().eq("token", token).eq("user_id", user.id);
    if (error) return json({ error: "Could not unregister this device" }, 500);
    return json({ ok: true, removed: true });
  }

  const platform = body.platform === "ios" ? "ios" : body.platform === "web" ? "web" : "android";
  const { error } = await admin.from("user_push_tokens").upsert({
    token, user_id: user.id, platform, locale: body.locale === "en" ? "en" : "ar", updated_at: new Date().toISOString(), last_seen_at: new Date().toISOString(),
  }, { onConflict: "token" });
  if (error) {
    console.error("FCM token upsert failed", error.message);
    return json({ error: "Could not register this device" }, 500);
  }
  return json({ ok: true });
});
