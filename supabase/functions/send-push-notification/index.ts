import { createClient } from "npm:@supabase/supabase-js@2.57.0";
import { createRemoteJWKSet, jwtVerify } from "npm:jose@5.9.6";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-funkshelf-internal-key, x-funkshelf-github-oidc",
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
function base64url(value: Uint8Array | string): string {
  const bytes = typeof value === "string" ? new TextEncoder().encode(value) : value;
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}
function pemBytes(pem: string): Uint8Array {
  const base64 = pem.replace(/-----BEGIN PRIVATE KEY-----/g, "").replace(/-----END PRIVATE KEY-----/g, "").replace(/\s/g, "");
  return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
}
async function getGoogleAccessToken(serviceAccount: any): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = base64url(JSON.stringify({
    iss: serviceAccount.client_email,
    scope: "https://www.googleapis.com/auth/firebase.messaging",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  }));
  const unsigned = header + "." + claims;
  const key = await crypto.subtle.importKey("pkcs8", pemBytes(serviceAccount.private_key), {
    name: "RSASSA-PKCS1-v1_5", hash: "SHA-256",
  }, false, ["sign"]);
  const signature = new Uint8Array(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(unsigned)));
  const assertion = unsigned + "." + base64url(signature);
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });
  const result = await response.json();
  if (!response.ok || !result.access_token) throw new Error("Google OAuth token exchange failed");
  return result.access_token as string;
}
function pushPreview(value: string, maxLength: number): string {
  const text = String(value ?? "").trim();
  return text.length > maxLength ? text.slice(0, maxLength - 1).trimEnd() + "…" : text;
}

async function sendToDevice(projectId: string, accessToken: string, token: string, title: string, body: string, data: Record<string,string>, imageUrl: string) {
  const response = await fetch("https://fcm.googleapis.com/v1/projects/" + projectId + "/messages:send", {
    method: "POST",
    headers: { Authorization: "Bearer " + accessToken, "Content-Type": "application/json" },
    body: JSON.stringify({
      message: {
        token,
        notification: { title, body, image: imageUrl },
        data,
        android: { priority: "HIGH", notification: { channel_id: "fs_alerts_v1", sound: "funkshelf_notify", icon: "ic_stat_funkshelf", image: imageUrl } },
      },
    }),
  });
  if (response.ok) return { ok: true };
  const errorText = await response.text();
  return { ok: false, error: errorText.slice(0, 500) };
}

const githubActionsJwks = createRemoteJWKSet(new URL("https://token.actions.githubusercontent.com/.well-known/jwks"));

async function verifyGithubActionsPublisher(token: string): Promise<boolean> {
  try {
    const { payload } = await jwtVerify(token, githubActionsJwks, {
      issuer: "https://token.actions.githubusercontent.com",
      audience: "funkshelf-update-publisher",
    });
    return String(payload.repository_id ?? "") === "1487582582"
      && payload.repository === "theattackers03-ops/FunkShelf"
      && payload.ref === "refs/heads/main"
      && payload.event_name === "workflow_run"
      && payload.workflow_ref === "theattackers03-ops/FunkShelf/.github/workflows/publish-updates.yml@refs/heads/main";
  } catch (error) {
    console.warn("GitHub Actions update publisher token rejected", error instanceof Error ? error.message : "verification failed");
    return false;
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "POST required" }, 405);

  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? getKeyFromMap(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS"));
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? getKeyFromMap(Deno.env.get("SUPABASE_SECRET_KEYS"));
  if (!url || !anonKey || !serviceKey) return json({ error: "Supabase server configuration is incomplete" }, 500);

  const authorization = req.headers.get("Authorization");
  const internalKey = req.headers.get("x-funkshelf-internal-key");
  const githubOidcToken = req.headers.get("x-funkshelf-github-oidc");
  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  let isInternal = Boolean(internalKey && internalKey === serviceKey);

  // Retain support for a legacy Supabase service-role JWT when configured.
  if (!isInternal && internalKey) {
    try {
      const { data: verified, error: verifyError } = await admin.auth.getClaims(internalKey);
      isInternal = !verifyError && verified?.claims?.role === "service_role";
    } catch {
      isInternal = false;
    }
  }
  // GitHub Actions uses short-lived OIDC instead of a long-lived database key.
  if (!isInternal && githubOidcToken) {
    isInternal = await verifyGithubActionsPublisher(githubOidcToken);
  }

  let user: any = null;
  if (!isInternal) {
    if (!authorization?.startsWith("Bearer ")) return json({ error: "Authentication required" }, 401);
    const userClient = createClient(url, anonKey, { global: { headers: { Authorization: authorization } }, auth: { persistSession: false, autoRefreshToken: false } });
    const { data: authData, error: authError } = await userClient.auth.getUser();
    user = authData.user;
    if (authError || !user) return json({ error: "Invalid user session" }, 401);
  }

  let request: { kind?: string; message_id?: string; friendship_id?: string; feedback_id?: string; topup_request_id?: string; call_id?: string; title?: string; body?: string; title_ar?:string; body_ar?:string; title_en?:string; body_en?:string; points?: number; balance?: number };
  try { request = await req.json(); } catch { return json({ error: "Invalid JSON" }, 400); }
  const kind = request.kind;
  if (isInternal && kind !== "app_updates") return json({ error: "Internal key can only publish app updates" }, 403);
  if (!["messages", "friend_request", "new_mod", "app_updates", "announcements", "points", "bug_report", "token_topup", "call_invitation", "test"].includes(kind ?? "")) return json({ error: "Unsupported notification type" }, 400);

  // Keep full announcement text in the in-app inbox. Push previews are shortened separately below.
  let title = kind === "announcements" ? String(request.title ?? "").trim() : String(request.title ?? "").slice(0, 100);
  let body = kind === "announcements" ? String(request.body ?? "").trim() : String(request.body ?? "").slice(0, 240);
  let targetUserIds: string[] = [];
  let data: Record<string,string> = { kind: kind! };

  if (kind === "messages") {
    if (!request.message_id) return json({ error: "message_id is required" }, 400);
    const { data: message, error } = await admin.from("direct_messages")
      .select("id,sender_id,recipient_id,body,shared_profile_id,shared_mod_id").eq("id", request.message_id).maybeSingle();
    if (isInternal || error || !message || message.sender_id !== user?.id) return json({ error: "Message not found or not sent by this user" }, 403);
    const { data: preference } = await admin.from("user_notification_preferences")
      .select("messages").eq("user_id", message.recipient_id).maybeSingle();
    if (preference?.messages === false) return json({ ok: true, skipped: "recipient disabled message notifications" });
    const { data: conversationPreference } = await admin.from("conversation_preferences").select("muted,muted_until").eq("user_id", message.recipient_id).eq("peer_user_id", message.sender_id).maybeSingle();
    const muteIsActive = conversationPreference?.muted === true && (!conversationPreference.muted_until || new Date(conversationPreference.muted_until).getTime() > Date.now());
    if (muteIsActive) return json({ ok: true, skipped: "recipient muted this conversation" });
    const { data: sender } = await admin.from("user_profiles").select("display_name,username").eq("user_id", user.id).maybeSingle();
    const senderName = String(sender?.username ? "@" + sender.username : sender?.display_name || "FunkShelf user").trim().slice(0, 70);
    title = "Message from " + senderName;
    body = String(message.body || (message.shared_profile_id ? "Shared a FunkShelf account with you." : message.shared_mod_id ? "Shared a Friday Night Funkin’ mod with you." : "Sent you a message.")).trim().slice(0, 180);
    targetUserIds = [message.recipient_id];
    data = { kind: "messages", senderId: message.sender_id, messageId: message.id };
  } else if (kind === "friend_request") {
    if (isInternal || !user || !request.friendship_id) return json({ error: "Authenticated friendship_id is required" }, 400);
    const { data: friendship, error: friendshipError } = await admin.from("friendships")
      .select("id,requester_id,addressee_id,status").eq("id", request.friendship_id).maybeSingle();
    if (friendshipError || !friendship || friendship.requester_id !== user.id || friendship.status !== "pending") {
      return json({ error: "Friend request not found or not created by this user" }, 403);
    }
    const { data: preference } = await admin.from("user_notification_preferences")
      .select("friend_requests").eq("user_id", friendship.addressee_id).maybeSingle();
    targetUserIds = [friendship.addressee_id];
    title = "Friend request";
    body = "Someone sent you a friend request on FunkShelf.";
    data = { kind: "friend_request", friendshipId: friendship.id, senderId: friendship.requester_id };
    const { data: sender } = await admin.from("user_profiles").select("display_name").eq("user_id", user.id).maybeSingle();
    const senderName = sender?.display_name ? String(sender.display_name).slice(0, 60) : "A FunkShelf member";
    title = "New friend request";
    body = senderName + " sent you a friend request.";
    if (preference?.friend_requests === false) return json({ ok: true, skipped: "recipient disabled friend request notifications" });
  } else if (kind === "bug_report") {
    if (isInternal || !user || !request.feedback_id) return json({ error: "Authenticated feedback_id is required" }, 400);
    const { data: feedback, error: feedbackError } = await admin.from("app_feedback").select("id,user_id,kind").eq("id", request.feedback_id).maybeSingle();
    if (feedbackError || !feedback || feedback.user_id !== user.id) return json({ error: "Feedback not found or not owned by this user" }, 403);
    targetUserIds = ["9788f8b5-2f8f-4985-8a46-6fa6f8a786be"];
    title = "New app feedback";
    body = "A user submitted a new report. Open the admin panel to review it.";
    data = { kind: "bug_report", feedbackId: feedback.id };
  } else if (kind === "token_topup") {
    if (isInternal || !user || !request.topup_request_id) return json({ error: "Authenticated top-up request is required" }, 400);
    const { data: topup, error: topupError } = await admin.from("token_topup_requests").select("id,user_id,operator,amount_dinars,status").eq("id",request.topup_request_id).maybeSingle();
    if (topupError || !topup || topup.user_id !== user.id || topup.status !== "pending") return json({ error: "Top-up request not found or not pending" }, 403);
    targetUserIds = ["9788f8b5-2f8f-4985-8a46-6fa6f8a786be"];
    title = "New token top-up request";
    body = "A user submitted a " + topup.amount_dinars + " TND " + topup.operator + " voucher. Open the admin panel to verify it.";
    data = { kind: "token_topup", topupRequestId: topup.id };
  } else if (kind === "call_invitation") {
    if (isInternal || !user || !request.call_id) return json({ error: "Authenticated call_id is required" }, 400);
    const { data: invitation, error: invitationError } = await admin.from("call_invitations")
      .select("id,caller_id,callee_id,call_type,status,expires_at")
      .eq("id", request.call_id).maybeSingle();
    if (invitationError || !invitation || invitation.caller_id !== user.id || invitation.status !== "ringing" || new Date(invitation.expires_at).getTime() <= Date.now()) {
      return json({ error: "Call invitation not found, expired, or not created by this user" }, 403);
    }
    const { data: caller } = await admin.from("user_profiles").select("display_name,username").eq("user_id", user.id).maybeSingle();
    const callerName = String(caller?.username ? "@" + caller.username : caller?.display_name || "FunkShelf user").trim().slice(0, 70);
    targetUserIds = [invitation.callee_id];
    title = "Incoming call from " + callerName;
    body = invitation.call_type === "video" ? "Video call on FunkShelf." : "Voice call on FunkShelf.";
    data = { kind: "call_invitation", senderId: invitation.caller_id, callId: invitation.id, callType: invitation.call_type };
  } else if (kind === "test") {
    if (isInternal || !user) return json({ error: "User authentication required" }, 403);
    targetUserIds = [user.id];
    title = "FunkShelf test notification";
    body = "Push notifications are working on this device.";
    data = { kind: "test" };
  } else if (kind === "points") {
    if (isInternal || !user) return json({ error: "User authentication required" }, 403);
    const amount = Number(request.points);
    const balance = Number(request.balance);
    if (!Number.isInteger(amount) || amount < 1 || !Number.isInteger(balance) || balance < 0) return json({ error: "Valid points and balance are required" }, 400);
    const { data: preference } = await admin.from("user_notification_preferences").select("points").eq("user_id", user.id).maybeSingle();
    if (preference?.points === false) return json({ ok: true, skipped: "user disabled points notifications" });
    title = "Points added to your FunkShelf balance";
    body = `Your balance increased by ${amount} FS. Current balance: ${balance} FS.`;
    targetUserIds = [user.id];
    data = { kind: "points", points: String(amount), balance: String(balance) };
  } else {
    const isFunkShelfDeveloper = user?.id === "9788f8b5-2f8f-4985-8a46-6fa6f8a786be";
    if (!isInternal && user?.app_metadata?.role !== "admin" && !isFunkShelfDeveloper) return json({ error: "Administrator access required" }, 403);
    if (!title || !body) return json({ error: "title and body are required" }, 400);
  }

  // Keep the in-app notification inbox in sync with push events.
  const inboxPreference = kind === "new_mod" ? "new_mods" : kind === "app_updates" ? "app_updates" : kind === "announcements" ? "announcements" : kind === "messages" ? "messages" : null;
  if (inboxPreference) {
    let inboxUserIds = targetUserIds;
    if (kind === "new_mod" || kind === "app_updates" || kind === "announcements") {
      const [{ data: profiles }, { data: disabled }] = await Promise.all([
        admin.from("user_profiles").select("user_id"),
        admin.from("user_notification_preferences").select("user_id").eq(inboxPreference, false),
      ]);
      const disabledIds = new Set((disabled ?? []).map((item:any) => item.user_id));
      inboxUserIds = (profiles ?? []).map((item:any) => item.user_id).filter((id:string) => !disabledIds.has(id));
    }
    const titleAr = request.title_ar || (kind === "messages" ? title : kind === "new_mod" ? "مود جديد في FunkShelf" : kind === "app_updates" ? "يتوفر تحديث جديد من FunkShelf" : title);
    const bodyAr = request.body_ar || body;
    const titleEn = request.title_en || (kind === "messages" ? title : kind === "new_mod" ? "New mod in FunkShelf" : kind === "app_updates" ? "A new FunkShelf update is available" : title);
    const bodyEn = request.body_en || body;
    if (inboxUserIds.length) {
      const rows = inboxUserIds.map((userId:string) => ({
        user_id:userId, kind, title:titleEn, message:bodyEn,
        title_ar:titleAr, message_ar:bodyAr, title_en:titleEn, message_en:bodyEn,
      }));
      const { error: inboxError } = await admin.from("user_notifications").insert(rows);
      if (inboxError) console.error("Could not create in-app notification records", inboxError.message);
    }
  } else if (kind === "friend_request" && targetUserIds.length) {
    const { data: senderProfile } = await admin.from("user_profiles").select("display_name").eq("user_id", user?.id).maybeSingle();
    const senderName = senderProfile?.display_name ? String(senderProfile.display_name).slice(0, 60) : "عضو FunkShelf";
    const { error: inboxError } = await admin.from("user_notifications").insert(targetUserIds.map(userId => ({
      user_id:userId, kind:"friend_request", title:"New friend request", message:senderName+" sent you a friend request.",
      title_ar:"طلب صداقة جديد", message_ar:senderName+" أرسل إليك طلب صداقة.",
      title_en:"New friend request", message_en:senderName+" sent you a friend request.",
    })));
    if (inboxError) console.error("Could not create friend request inbox notification", inboxError.message);
  } else if (kind === "bug_report" && targetUserIds.length) {
    const { error: inboxError } = await admin.from("user_notifications").insert(targetUserIds.map(userId => ({
      user_id:userId, kind:"bug_report", title:"New app feedback", message:"A user submitted a new report.",
      title_ar:"بلاغ جديد عن مشكلة", message_ar:"وصل بلاغ جديد إلى FunkShelf. افتح لوحة الإدارة لمراجعته.",
      title_en:"New app feedback", message_en:"A user submitted a new report. Open the admin panel to review it.",
    })));
    if (inboxError) console.error("Could not create admin feedback inbox notification", inboxError.message);
  }

  const { data: tokens, error: tokenError } = await admin.from("user_push_tokens").select("user_id,token,locale");
  if (tokenError) return json({ error: "Could not load registered devices" }, 500);
  let recipients = (tokens ?? []) as Array<{user_id:string;token:string;locale?:string}>;
  if (targetUserIds.length) {
    recipients = recipients.filter((item) => targetUserIds.includes(item.user_id));
  } else {
    recipients = recipients.filter((item) => isInternal || item.user_id !== user?.id);
    const preferenceColumn = kind === "new_mod" ? "new_mods" : kind === "app_updates" ? "app_updates" : "announcements";
    const { data: disabled } = await admin.from("user_notification_preferences").select("user_id").eq(preferenceColumn, false);
    const disabledIds = new Set((disabled ?? []).map((item: any) => item.user_id));
    recipients = recipients.filter((item) => !disabledIds.has(item.user_id));
  }
  if (!recipients.length) return json({ ok: true, sent: 0, skipped: "no eligible registered devices" });

  // Select the exact launcher icon each recipient chose for their Android home screen.
  // FCM needs a public HTTPS image for background notifications, where the app JS is not running.
  const allowedLauncherIcons = new Set([
    "fs-boyfriend","fs-girlfriend","fs-green-cap","fs-red-rival","fs-helmet","fs-purple-beast","fs-skeleton","fs-cyber-dj",
    "fs-glass","fs-neon-boyfriend","fs-pink-star","fs-green-rhythm","fs-red-beat","fs-shadow-rap","fs-cosmic-dj","fs-gold-mic",
    "fs-atom","fs-aurora","fs-award","fs-bird","fs-book","fs-bot","fs-camera","fs-cat","fs-code","fs-crown","fs-diamond","fs-disc",
    "fs-drum","fs-flame","fs-gamepad","fs-gem","fs-heart","fs-headphones","fs-infinity","fs-medal","fs-mic","fs-monitor",
    "fs-moonstar","fs-music","fs-nebula","fs-orbit","fs-palette","fs-party","fs-paw","fs-piano","fs-pulse","fs-puzzle"
  ]);
  const recipientIds = [...new Set(recipients.map((item) => item.user_id))];
  const { data: iconPreferences, error: iconPreferenceError } = await admin
    .from("user_icon_preferences").select("user_id,selected_icon_id").in("user_id", recipientIds);
  if (iconPreferenceError) console.warn("Could not load recipient launcher icon preferences", iconPreferenceError.message);
  const iconByUser = new Map((iconPreferences ?? []).map((row: any) => [
    row.user_id,
    allowedLauncherIcons.has(row.selected_icon_id) ? row.selected_icon_id : "fs-boyfriend"
  ]));

  const serviceAccountRaw = Deno.env.get("FIREBASE_SERVICE_ACCOUNT_JSON");
  if (!serviceAccountRaw) return json({ error: "Firebase service account secret is not configured" }, 503);
  let serviceAccount: any;
  try { serviceAccount = JSON.parse(serviceAccountRaw); } catch { return json({ error: "Firebase service account secret is invalid JSON" }, 500); }
  if (!serviceAccount.project_id || !serviceAccount.client_email || !serviceAccount.private_key) return json({ error: "Firebase service account is missing required fields" }, 500);

  try {
    const accessToken = await getGoogleAccessToken(serviceAccount);
    const results = await Promise.all(recipients.map(async (item) => {
      const arabic = item.locale === "ar";
      const localizedTitle = kind === "bug_report" ? (arabic ? "بلاغ جديد عن مشكلة" : "New app feedback") : kind === "messages" ? (arabic ? "رسالة من " + title.slice("Message from ".length) : title) : kind === "call_invitation" ? (arabic ? "مكالمة واردة من " + title.slice("Incoming call from ".length) : title) : kind === "test" ? (arabic ? "إشعار تجريبي من FunkShelf" : "FunkShelf test notification") : kind === "points" && arabic ? "تمت إضافة توكنات إلى رصيدك" : arabic ? (request.title_ar || title) : (request.title_en || title);
      const localizedBody = kind === "bug_report" ? (arabic ? "وصل بلاغ جديد إلى FunkShelf. افتح لوحة الإدارة لمراجعته." : "A user submitted a new report. Open the admin panel to review it.") : kind === "messages" && (!body || !body.trim()) ? (arabic ? "أرسل لك " + title.slice("Message from ".length) + " مرفقاً جديداً." : title.slice("Message from ".length) + " sent you an attachment.") : kind === "messages" ? body : kind === "call_invitation" ? (arabic ? (data.callType === "video" ? "مكالمة فيديو واردة عبر FunkShelf." : "مكالمة صوتية واردة عبر FunkShelf.") : body) : kind === "test" ? (arabic ? "إذا ظهر هذا الإشعار، فإن استقبال الإشعارات يعمل على هاتفك." : "If you can see this, push notifications are working on your phone.") : kind === "points" && arabic ? `تمت إضافة ${request.points} توكن إلى رصيدك. رصيدك الحالي: ${request.balance}.` : arabic ? (request.body_ar || body) : (request.body_en || body);
      const selectedIcon = iconByUser.get(item.user_id) ?? "fs-boyfriend";
      const imageUrl = "https://funkshelf-download.pages.dev/launcher-icons/" + selectedIcon + ".png";
      return { user_id: item.user_id, ...(await sendToDevice(serviceAccount.project_id, accessToken, item.token, pushPreview(localizedTitle, 100), pushPreview(localizedBody, 240), data, imageUrl)) };
    }));
    const sent = results.filter((result) => result.ok).length;
    const failed = results.length - sent;
    console.log("FCM delivery result", { kind, sent, failed });
    return json({ ok: failed === 0, sent, failed });
  } catch (error) {
    console.error("FCM send failed", error instanceof Error ? error.message : "unknown error");
    return json({ error: "FCM delivery failed" }, 502);
  }
});
