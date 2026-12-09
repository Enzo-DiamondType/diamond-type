import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const passages = [
  { id: "everyday-01", text: "A good routine does not need to be complicated. Start with one small task, give it your attention, and keep going until it is finished." },
  { id: "nature-01", text: "Morning light reached across the quiet field. A few birds called from the trees while the breeze moved gently through the grass." },
  { id: "motivation-01", text: "Progress is built one step at a time. A little practice today can make tomorrow easier, so stay patient and keep improving." },
  { id: "sports-01", text: "Every competitor has a different strategy, but preparation matters to everyone. Stay focused, learn from mistakes, and finish with confidence." },
  { id: "technology-01", text: "A useful tool should make difficult work easier. Good design keeps the important features clear while helping people avoid unnecessary steps." },
  { id: "everyday-02", text: "Before starting a project, decide what a successful result should look like. Break the work into smaller parts, then check each part as you go." },
  { id: "nature-02", text: "A storm can change the shape of a landscape in minutes. When the clouds move away, the air feels fresh and the world seems quiet again." },
  { id: "motivation-02", text: "Consistency is more dependable than a burst of effort. Set a realistic goal, measure your progress honestly, and adjust your approach when needed." },
  { id: "sports-02", text: "A close competition rewards concentration as much as speed. The best performers stay composed, respond to changing conditions, and avoid careless errors." },
  { id: "technology-02", text: "Reliable software is not created by adding features as quickly as possible. It comes from clear decisions, careful testing, and steady improvements." },
  { id: "everyday-03", text: "A well-organized workspace makes it easier to concentrate. Keep useful materials nearby, remove distractions, and leave enough room to think clearly." },
  { id: "nature-03", text: "Along the coastline, waves arrive in uneven patterns and retreat across the sand. Each passing tide leaves small changes along the shore." }
];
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

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const userId = authData.user.id;

  // A new race invalidates any abandoned session from a closed tab or DQ.
  const { error: expireError } = await admin
    .from("race_sessions")
    .update({ status: "expired" })
    .eq("user_id", userId)
    .eq("status", "started");
  if (expireError) return json({ error: "Could not prepare a new race. Please try again." }, 500);

  const { data: stats } = await admin.from("player_stats").select("average_wpm").eq("user_id", userId).maybeSingle();
  const average = Number(stats?.average_wpm ?? 45);
  const targetCharacters = Math.min(260, Math.max(110, average * 2.5));
  const passage = [...passages].sort((a, b) =>
    Math.abs(a.text.length - targetCharacters) - Math.abs(b.text.length - targetCharacters)
  )[0];

  const { data: race, error: insertError } = await admin
    .from("race_sessions")
    .insert({ user_id: userId, passage_id: passage.id, passage_text: passage.text })
    .select("id, started_at")
    .single();
  if (insertError || !race) return json({ error: "Could not start your race. Please try again." }, 409);
  return json({ race_id: race.id, passage_id: passage.id, text: passage.text, started_at: race.started_at });
});
