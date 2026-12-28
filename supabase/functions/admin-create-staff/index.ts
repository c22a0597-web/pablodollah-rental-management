import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders });
  if (req.method !== "POST") return jsonResponse({ error: "Method not allowed" }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  if (!supabaseUrl || !serviceRoleKey || !anonKey) {
    return jsonResponse({ error: "Server configuration error" }, 500);
  }

  const authHeader = req.headers.get("Authorization");
  if (!authHeader) return jsonResponse({ error: "Unauthorized" }, 401);

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: userData, error: userErr } = await userClient.auth.getUser();
  if (userErr || !userData?.user) return jsonResponse({ error: "Unauthorized" }, 401);

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: callerProfile } = await adminClient
    .from("profiles")
    .select("role, is_active, email")
    .eq("id", userData.user.id)
    .single();

  if (!callerProfile || !callerProfile.is_active || callerProfile.role !== "super_admin") {
    return jsonResponse({ error: "Forbidden: Super Admin access required." }, 403);
  }

  let body: { email?: string; fullName?: string; phone?: string; role?: string; tempPassword?: string };
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: "Invalid JSON payload" }, 400);
  }

  const email = String(body.email ?? "").trim().toLowerCase();
  const fullName = String(body.fullName ?? "").trim();
  const phone = body.phone ? String(body.phone).trim() : null;
  const role = body.role === "super_admin" ? "super_admin" : "staff";
  const tempPassword = body.tempPassword ? String(body.tempPassword) : "";

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return jsonResponse({ error: "Valid email is required." }, 400);
  if (fullName.length < 2) return jsonResponse({ error: "Full name is required." }, 400);

  let newUserId: string;
  if (tempPassword.length >= 8) {
    const { data, error } = await adminClient.auth.admin.createUser({
      email,
      password: tempPassword,
      email_confirm: true,
      app_metadata: { role },
      user_metadata: { full_name: fullName },
    });
    if (error || !data.user) return jsonResponse({ error: error?.message ?? "Failed to create user." }, 400);
    newUserId = data.user.id;
  } else {
    const { data, error } = await adminClient.auth.admin.inviteUserByEmail(email, {
      data: { full_name: fullName },
    });
    if (error || !data.user) return jsonResponse({ error: error?.message ?? "Failed to invite user." }, 400);
    newUserId = data.user.id;
    await adminClient.auth.admin.updateUserById(newUserId, { app_metadata: { role } });
  }

  const { error: profileErr } = await adminClient.from("profiles").upsert({
    id: newUserId,
    email,
    full_name: fullName,
    phone,
    role,
    is_active: true,
  });
  if (profileErr) return jsonResponse({ error: profileErr.message }, 500);

  await adminClient.from("activity_logs").insert({
    user_id: userData.user.id,
    user_email: callerProfile.email,
    action: "staff_created",
    entity_type: "profile",
    entity_id: newUserId,
    description: `Created ${role} account for ${fullName} (${email})`,
  });

  return jsonResponse({ success: true, id: newUserId, email, role }, 201);
});
