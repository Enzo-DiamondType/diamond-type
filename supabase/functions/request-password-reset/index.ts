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

  const genericMessage = "If this account has a verified recovery email, a password-reset link will be sent.";
  try {
    const { username, redirectTo } = await req.json();
    if (typeof username !== "string" || !/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
      return reply({ message: genericMessage });
    }

    const redirect = new URL(typeof redirectTo === "string" ? redirectTo : "");
    const allowedHost =
      redirect.hostname === "localhost" ||
      redirect.hostname.endsWith(".app.github.dev") ||
      redirect.hostname === "development-diamond-type.playdt.workers.dev";
    if (redirect.protocol !== "https:" && redirect.hostname !== "localhost") {
      return reply({ message: genericMessage });
    }
    if (!allowedHost) return reply({ message: genericMessage });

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

    if (!profileError && profiles?.length === 1) {
      const { data: userData } = await admin.auth.admin.getUserById(profiles[0].id);
      const email = userData.user?.email;
      if (email && !email.toLowerCase().endsWith("@example.com")) {
        const publicClient = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
        const { error } = await publicClient.auth.resetPasswordForEmail(email, { redirectTo: redirect.toString() });
        if (error) console.error("Password reset email request failed:", error.message);
      }
    }

    return reply({ message: genericMessage });
  } catch (error) {
    console.error("request-password-reset failed:", error);
    return reply({ message: genericMessage });
  }
});
