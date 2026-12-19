import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.0";
import { AccessToken } from "npm:livekit-server-sdk@2.20.2";

const LIVEKIT_URL = "wss://funkshelf-calls-ftu8obe9.livekit.cloud";
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

function getPublishableKey(): string | null {
  const legacy = Deno.env.get("SUPABASE_ANON_KEY");
  if (legacy) return legacy;
  try {
    const keys = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") || "{}");
    return keys.default || Object.values(keys)[0] as string || null;
  } catch {
    return null;
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const authorization = req.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return json({ error: "Authentication required" }, 401);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const publishableKey = getPublishableKey();
  const apiKey = Deno.env.get("LIVEKIT_API_KEY");
  const apiSecret = Deno.env.get("LIVEKIT_API_SECRET");
  if (!supabaseUrl || !publishableKey) return json({ error: "Supabase auth configuration missing" }, 503);
  if (!apiKey || !apiSecret) return json({ error: "LiveKit secrets are not configured" }, 503);

  const userClient = createClient(supabaseUrl, publishableKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: authData, error: authError } = await userClient.auth.getUser();
  const user = authData.user;
  if (authError || !user) return json({ error: "Invalid user session" }, 401);

  try {
    const body = await req.json().catch(() => ({}));
    const groupId = typeof body.group_id === "string" ? body.group_id : "";
    const friendId = typeof body.friend_id === "string" ? body.friend_id : "";
    const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

    if (Boolean(groupId) === Boolean(friendId)) {
      return json({ error: "Provide exactly one group_id or friend_id" }, 400);
    }

    let roomName = "";
    if (groupId) {
      if (!uuidPattern.test(groupId)) return json({ error: "Invalid group_id" }, 400);
      const { data: membership, error } = await userClient
        .from("chat_group_members")
        .select("group_id")
        .eq("group_id", groupId)
        .eq("user_id", user.id)
        .maybeSingle();
      if (error || !membership) return json({ error: "You are not a member of this group" }, 403);
      roomName = `fs-group-${groupId}`;
    } else {
      if (!uuidPattern.test(friendId) || friendId === user.id) return json({ error: "Invalid friend_id" }, 400);
      const { data: friendship, error } = await userClient
        .from("friendships")
        .select("id")
        .eq("status", "accepted")
        .or(`and(requester_id.eq.${user.id},addressee_id.eq.${friendId}),and(requester_id.eq.${friendId},addressee_id.eq.${user.id})`)
        .maybeSingle();
      if (error || !friendship) return json({ error: "An accepted friendship is required to call this user" }, 403);
      const pair = [user.id, friendId].sort();
      roomName = `fs-dm-${pair[0]}-${pair[1]}`;
    }

    const token = new AccessToken(apiKey, apiSecret, {
      identity: user.id,
      ttl: "15m",
    });
    token.addGrant({
      roomJoin: true,
      room: roomName,
      canPublish: true,
      canSubscribe: true,
      canPublishData: true,
    });

    return json({
      serverUrl: LIVEKIT_URL,
      token: await token.toJwt(),
      roomName,
      participantIdentity: user.id,
      expiresIn: 900,
    });
  } catch (error) {
    console.error("LiveKit token request failed:", error instanceof Error ? error.message : "unknown error");
    return json({ error: "Could not create a call token" }, 500);
  }
});
