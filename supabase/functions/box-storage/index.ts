import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-box-action, x-box-session, x-box-offset, x-box-total, x-box-digest",
  "Access-Control-Allow-Methods": "POST, PUT, OPTIONS",
};
const json = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const DEVELOPER_ID = "9788f8b5-2f8f-4985-8a46-6fa6f8a786be";
const MODS_FOLDER_ID = "448020157486";
const NEON_ECLIPSE_FOLDER_ID = "448337828654";

async function getBoxToken() {
  const clientId = Deno.env.get("BOX_CLIENT_ID");
  const clientSecret = Deno.env.get("BOX_CLIENT_SECRET");
  const enterpriseId = Deno.env.get("BOX_ENTERPRISE_ID");
  if (!clientId || !clientSecret || !enterpriseId) throw new Error("Box secrets missing");
  const response = await fetch("https://api.box.com/oauth2/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: clientId,
      client_secret: clientSecret,
      box_subject_type: "enterprise",
      box_subject_id: enterpriseId,
    }),
  });
  const data = await response.json();
  if (!response.ok || !data.access_token) throw new Error("Box authentication failed (HTTP " + response.status + "): " + (data.error_description || data.error || "No access token returned"));
  return data.access_token as string;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST" && req.method !== "PUT") return json({ error: "Method not allowed" }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  if (!supabaseUrl || !anonKey) return json({ error: "Supabase auth configuration missing" }, 503);
  const authorization = req.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return json({ error: "Authentication required" }, 401);
  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: authData, error: authError } = await userClient.auth.getUser();
  const user = authData.user;
  if (authError || !user) return json({ error: "Invalid user session" }, 401);
  const action = req.headers.get("x-box-action") || (req.method === "POST" ? (await req.clone().json().catch(() => ({}))).action : "");

  const admin = user.id === DEVELOPER_ID || user.app_metadata?.role === "admin";
  if (["connection_check", "upload_session", "upload_part", "upload_commit"].includes(String(action)) && !admin) {
    return json({ error: "Administrator access required" }, 403);
  }

  try {
    const token = await getBoxToken();
    const boxHeaders = { Authorization: `Bearer ${token}` };

    if (action === "connection_check") {
      const meResponse = await fetch("https://api.box.com/2.0/users/me?fields=id,name,login,enterprise", { headers: boxHeaders });
      const me = await meResponse.json();
      if (!meResponse.ok) return json({ ok: false, stage: "service_account_lookup", status: meResponse.status }, 502);
      const folderResponse = await fetch(`https://api.box.com/2.0/folders/${MODS_FOLDER_ID}?fields=id,name,permissions,owned_by`, { headers: boxHeaders });
      const folder = await folderResponse.json();
      if (!folderResponse.ok) return json({
        ok: false, stage: "folder_access", status: folderResponse.status,
        service_account: { id: me.id, name: me.name, login: me.login }, folder_id: MODS_FOLDER_ID,
        error: "Box app authenticated, but the service account cannot access FunkShelf Mods. Share the folder with this service-account login as Editor.",
      });
      return json({ ok: true, stage: "complete", service_account: { id: me.id, name: me.name, login: me.login },
        folder: { id: folder.id, name: folder.name, can_upload: Boolean(folder.permissions?.can_upload) } });
    }

    if (action === "upload_session") {
      const body = await req.json();
      const fileName = String(body.file_name || "").replace(/[^a-zA-Z0-9._ -]/g, "_").slice(0, 180);
      const fileSize = Number(body.file_size);
      if (!fileName.toLowerCase().endsWith(".zip") || !Number.isSafeInteger(fileSize) || fileSize <= 0 || fileSize > 300 * 1024 * 1024) {
        return json({ error: "A ZIP file up to 300 MB is required." }, 400);
      }
      const response = await fetch("https://api.box.com/2.0/files/upload_sessions", {
        method: "POST", headers: { ...boxHeaders, "Content-Type": "application/json" },
        body: JSON.stringify({ folder_id: body.folder_id === NEON_ECLIPSE_FOLDER_ID ? NEON_ECLIPSE_FOLDER_ID : MODS_FOLDER_ID, file_size: fileSize, file_name: fileName }),
      });
      const data = await response.json();
      if (!response.ok) return json({ error: data.message || "Could not create Box upload session.", box_status: response.status }, 502);
      return json({ ok: true, session_id: data.id, part_size: data.part_size, total_parts: data.total_parts, folder_id: body.folder_id === NEON_ECLIPSE_FOLDER_ID ? NEON_ECLIPSE_FOLDER_ID : MODS_FOLDER_ID });
    }

    if (action === "upload_part") {
      const sessionId = req.headers.get("x-box-session");
      const offset = Number(req.headers.get("x-box-offset"));
      const total = Number(req.headers.get("x-box-total"));
      const digest = req.headers.get("x-box-digest");
      if (!sessionId || !Number.isSafeInteger(offset) || !Number.isSafeInteger(total) || !digest) return json({ error: "Upload part headers are incomplete." }, 400);
      const bytes = await req.arrayBuffer();
      if (!bytes.byteLength || bytes.byteLength > 9 * 1024 * 1024) return json({ error: "Upload chunk must be between 1 byte and 9 MB." }, 400);
      const response = await fetch(`https://upload.box.com/api/2.0/files/upload_sessions/${encodeURIComponent(sessionId)}`, {
        method: "PUT",
        headers: { ...boxHeaders, "Content-Type": "application/octet-stream", "Content-Range": `bytes ${offset}-${offset + bytes.byteLength - 1}/${total}`, "Digest": `sha=${digest}` },
        body: bytes,
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) return json({ error: data.message || "Box rejected an upload part.", box_status: response.status, details: data }, 502);
      return json(data.part || data);
    }

    if (action === "upload_commit") {
      const body = await req.json();
      const sessionId = String(body.session_id || "");
      const digest = String(body.digest || "");
      const parts = Array.isArray(body.parts) ? body.parts : [];
      if (!sessionId || !digest || !parts.length) return json({ error: "Upload commit data is incomplete." }, 400);
      const response = await fetch(`https://upload.box.com/api/2.0/files/upload_sessions/${encodeURIComponent(sessionId)}/commit`, {
        method: "POST",
        headers: { ...boxHeaders, "Content-Type": "application/json", "Digest": `sha=${digest}` },
        body: JSON.stringify({ parts }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) return json({ error: data.message || "Box could not commit the uploaded file.", box_status: response.status, details: data }, 502);
      const file = data.entries?.[0] || data;
      return json({ ok: true, file_id: file.id, file_name: file.name, size: file.size, folder_id: body.folder_id === NEON_ECLIPSE_FOLDER_ID ? NEON_ECLIPSE_FOLDER_ID : MODS_FOLDER_ID });
    }

    if (action === "download_url") {
      const body = await req.json();
      const fileId = String(body.file_id || "");
      if (!/^\d+$/.test(fileId)) return json({ error: "Invalid Box file ID." }, 400);
      const { data: mod, error: modError } = await userClient.from("mods").select("id,redistribution_approved").eq("box_file_id", fileId).eq("status", "approved").eq("is_archived", false).eq("redistribution_approved", true).maybeSingle();
      if (modError || !mod || mod.redistribution_approved !== true) return json({ error: "This Box file is not attached to a mod approved for redistribution." }, 404);
      const response = await fetch(`https://api.box.com/2.0/files/${fileId}/content`, { headers: boxHeaders, redirect: "manual" });
      const location = response.headers.get("Location");
      if (response.status !== 302 && response.status !== 301 && response.status !== 202 || !location) {
        const boxError = await response.clone().json().catch(() => ({}));
        return json({ error: "Box download failed (HTTP " + response.status + ", " + (boxError.code || boxError.type || "unknown") + "): " + (boxError.message || "Box did not provide a temporary download URL") });
      }
      return json({ ok: true, download_url: location });
    }

    return json({ error: "Unsupported action" }, 400);
  } catch (error) {
    console.error("Box storage request failed", error instanceof Error ? error.message : "unknown");
    return json({ error: error instanceof Error ? error.message : "Box storage request failed.", stage: "box_storage" });
  }
});