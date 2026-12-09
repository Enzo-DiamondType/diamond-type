import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
}
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const authHeader = req.headers.get("Authorization");
  if (!url || !anonKey || !serviceKey || !authHeader) return json({ error: "Race service is not configured." }, 500);

  const authClient = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: authHeader } },
  });
  const { data: authData, error: authError } = await authClient.auth.getUser();
  if (authError || !authData.user) return json({ error: "Please sign in again." }, 401);

  let body: { race_id?: unknown; total_keystrokes?: unknown };
  try { body = await req.json(); } catch { return json({ error: "Invalid race submission." }, 400); }
  const raceId = typeof body.race_id === "string" ? body.race_id : "";
  const keystrokes = body.total_keystrokes;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(raceId)
      || !Number.isSafeInteger(keystrokes) || (keystrokes as number) < 1 || (keystrokes as number) > 10000) {
    return json({ error: "Race submission did not pass validation." }, 400);
  }

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await admin.rpc("submit_race_result", {
    p_race_id: raceId,
    p_user_id: authData.user.id,
    p_total_keystrokes: keystrokes,
  });
  if (error) return json({ error: error.message || "Race could not be saved." }, 400);
  return json(data);
});
