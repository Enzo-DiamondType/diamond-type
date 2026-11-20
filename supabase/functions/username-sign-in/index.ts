import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function reply(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return reply({ error: "Method not allowed." }, 405);

  try {
    const { username, password } = await req.json();
    if (typeof username !== "string" || typeof password !== "string" ||
        !/^[a-zA-Z0-9_]{3,20}$/.test(username) || password.length < 1 || password.length > 256) {
      return reply({ error: "Unable to sign in. Check your username and password." }, 400);
    }

    const url = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    if (!url || !anonKey || !serviceKey) throw new Error("Authentication service is not configured.");

    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: profiles, error: profileError } = await admin
      .from("profiles")
      .select("id")
      .eq("username", username.toLowerCase())
      .limit(2);

    if (profileError || !profiles || profiles.length !== 1) {
      return reply({ error: "Unable to sign in. Check your username and password." }, 400);
    }

    const { data: userData, error: userError } = await admin.auth.admin.getUserById(profiles[0].id);
    const email = userData.user?.email;
    if (userError || !email) {
      return reply({ error: "Unable to sign in. Check your username and password." }, 400);
    }

    const publicClient = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await publicClient.auth.signInWithPassword({ email, password });
    if (error || !data.session) {
      return reply({ error: "Unable to sign in. Check your username and password." }, 400);
    }

    return reply({
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
    });
  } catch (error) {
    console.error("username-sign-in failed:", error);
    return reply({ error: "Unable to sign in. Please try again." }, 500);
  }
});
