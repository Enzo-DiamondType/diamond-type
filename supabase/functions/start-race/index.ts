import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

type Passage = { id: string; text: string };

// Passages are deliberately varied in subject and length. The server chooses
// from the closest few lengths so players do not repeatedly receive one text.
const passages: Passage[] = [
  { id: "quick-01", text: "Keep going." },
  { id: "quick-02", text: "Stay focused." },
  { id: "quick-03", text: "Practice makes progress." },
  { id: "quick-04", text: "Small steps matter." },
  { id: "quick-05", text: "Take your time." },
  { id: "quick-06", text: "Make every word count." },
  { id: "quick-07", text: "A calm mind helps." },
  { id: "quick-08", text: "Learn something new today." },
  { id: "quick-09", text: "Good work takes practice." },
  { id: "quick-10", text: "Stay steady and keep improving." },
  { id: "short-01", text: "A clear plan makes a difficult task easier. Start with one useful step, focus on what matters, and keep moving forward." },
  { id: "short-02", text: "Fresh air and a little sunlight can make an ordinary afternoon feel new. Take a moment to notice the world around you." },

  { id: "everyday-01", text: "A good routine does not need to be complicated. Start with one small task, give it your attention, and keep going until it is finished." },
  { id: "nature-01", text: "Morning light reached across the quiet field. A few birds called from the trees while the breeze moved gently through the grass." },
  { id: "motivation-01", text: "Progress is built one step at a time. A little practice today can make tomorrow easier, so stay patient and keep improving." },
  { id: "everyday-02", text: "Before starting a project, decide what a successful result should look like. Break the work into smaller parts, then check each part as you go." },
  { id: "nature-02", text: "A storm can change the shape of a landscape in minutes. When the clouds move away, the air feels fresh and the world seems quiet again." },
  { id: "sports-01", text: "Every competitor has a different strategy, but preparation matters to everyone. Stay focused, learn from mistakes, and finish with confidence." },
  { id: "technology-01", text: "A useful tool should make difficult work easier. Good design keeps the important features clear while helping people avoid unnecessary steps." },
  { id: "motivation-02", text: "Consistency is more dependable than a burst of effort. Set a realistic goal, measure your progress honestly, and adjust your approach when needed." },
  { id: "coast-01", text: "Along the coastline, waves arrive in uneven patterns and retreat across the sand. Each passing tide leaves small changes along the shore. Seabirds follow the water as it moves, searching the wet sand for food before the next wave arrives." },
  { id: "workshop-01", text: "A carefully organized workshop saves time and prevents small mistakes. Tools have a place, materials are easy to find, and unfinished projects can be set aside without losing track of the next step. Good preparation makes the actual work feel much simpler." },
  { id: "space-01", text: "Far above the clouds, satellites travel along carefully planned paths. They help people study weather, communicate across long distances, and understand changes on Earth. Their instruments collect information that would be difficult to gather from the ground, turning distant signals into useful measurements." },
  { id: "library-01", text: "A library is more than a quiet room filled with books. It is a place where people can explore unfamiliar subjects, compare ideas, and discover questions they had never thought to ask. One useful book can lead to another, and a short visit can become the beginning of a much larger project." },
  { id: "sports-02", text: "A close competition rewards concentration as much as speed. The best performers stay composed, respond to changing conditions, and avoid careless errors. Training builds confidence, but good decisions during the event are what turn preparation into a strong performance." },
  { id: "technology-02", text: "Reliable software is not created by adding features as quickly as possible. It comes from clear decisions, careful testing, and steady improvements. Developers need to understand how people use a product, notice where confusion appears, and make each important task easier to complete." },
  { id: "garden-01", text: "A garden changes a little every day. New leaves appear, flowers open toward the sunlight, and small insects move between the plants. The soil needs attention, but too much watering can cause problems of its own. Patient care and regular observation help a garden remain healthy through changing weather." },
  { id: "journey-01", text: "A long journey is easier when the route is planned but the traveler remains flexible. Weather may change, a road may close, or an interesting place may deserve an extra stop. Keeping the important details organized leaves more room to enjoy the experience instead of worrying about every small surprise." },
  { id: "ocean-01", text: "The ocean covers most of our planet, yet much of it remains difficult to explore. Scientists use ships, underwater vehicles, and instruments to study its currents and living systems. Their discoveries help explain how the sea affects weather, supports wildlife, and connects distant parts of the world." },
  { id: "design-01", text: "Good design often feels simple because someone has already solved the difficult problems. A clear layout guides attention, useful labels explain unfamiliar controls, and consistent spacing makes information easier to scan. The goal is not to decorate every empty space, but to help people understand what matters and what they can do next." },
  { id: "mountains-01", text: "Mountain weather can change quickly, even on a day that begins with bright sunshine. Clouds gather around high peaks, winds move through narrow valleys, and temperatures fall as the sun disappears. Hikers who check conditions and prepare carefully are better able to make sensible decisions when the landscape changes." },
  { id: "learning-01", text: "Learning a new skill rarely follows a perfectly straight line. Some ideas make sense immediately, while others need several attempts and a different explanation. Practice is useful because it reveals what still feels unfamiliar. Taking a short break, asking a question, and trying again can make steady progress possible." },
  { id: "engineering-01", text: "Engineers solve problems by combining careful observation with practical experiments. A first design is usually only a starting point, because testing reveals details that were easy to miss on paper. Measurements help compare different approaches, while feedback shows whether the finished result works well for the people who need it." },
  { id: "forest-01", text: "A forest is a connected community rather than a simple collection of trees. Plants compete for sunlight, roots share space underground, and animals depend on different layers of the habitat. When one part changes, other parts may respond in surprising ways. Protecting a forest means understanding the relationships that help it remain healthy." },
  { id: "racing-01", text: "A fair race should reward skill, preparation, and consistency. Every competitor needs the same clear rules, reliable timing, and a result that can be checked afterward. Speed makes a race exciting, but accuracy and good judgment matter too. The strongest system gives everyone a reasonable challenge without making the outcome depend on hidden advantages." },
  { id: "digital-01", text: "The internet makes it possible to share ideas and information almost instantly, but speed does not guarantee accuracy. A useful source should explain where its information came from and when it was published. Comparing more than one reliable source helps readers notice missing context, correct mistakes, and make better decisions about what to trust." },
  { id: "weather-01", text: "Weather forecasts combine observations with computer models that estimate how the atmosphere may change. Temperature, pressure, humidity, and wind all influence the result. Forecasts become less certain farther into the future, so it is helpful to check for updates before making plans that depend on outdoor conditions." },
];

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function getSpeedZone(wpm: number): string {
  const speed = Math.max(1, Math.floor(wpm));
  if (speed <= 10) return "1–10 WPM";
  if (speed <= 20) return "11–20 WPM";
  if (speed <= 70) {
    const lower = 21 + Math.floor((speed - 21) / 5) * 5;
    return `${lower}–${lower + 4} WPM`;
  }
  if (speed <= 120) {
    const lower = 71 + Math.floor((speed - 71) / 10) * 10;
    return `${lower}–${lower + 9} WPM`;
  }
  if (speed <= 180) {
    const lower = 121 + Math.floor((speed - 121) / 20) * 20;
    return `${lower}–${lower + 19} WPM`;
  }
  if (speed <= 269) return "181–269 WPM";
  return "270+ WPM";
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);

  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const authHeader = req.headers.get("Authorization");
  if (!url || !anonKey || !serviceKey || !authHeader) {
    return json({ error: "Race service is not configured." }, 500);
  }

  const authClient = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: authHeader } },
  });
  const { data: authData, error: authError } = await authClient.auth.getUser();
  if (authError || !authData.user) return json({ error: "Please sign in again." }, 401);

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const userId = authData.user.id;

  // A new race invalidates any abandoned session from a closed tab or DQ.
  const { error: expireError } = await admin
    .from("race_sessions")
    .update({ status: "expired" })
    .eq("user_id", userId)
    .eq("status", "started");
  if (expireError) return json({ error: "Could not prepare a new race. Please try again." }, 500);

  const [{ data: recentRaces, error: historyError }, { data: stats, error: statsError }] =
    await Promise.all([
      admin
        .from("race_sessions")
        .select("wpm, completed_at")
        .eq("user_id", userId)
        .eq("status", "completed")
        .order("completed_at", { ascending: false })
        .limit(10),
      admin
        .from("player_stats")
        .select("average_wpm, best_wpm")
        .eq("user_id", userId)
        .maybeSingle(),
    ]);

  if (historyError || statsError) {
    return json({ error: "Could not load your recent racing history." }, 500);
  }

  const validRecent = (recentRaces ?? [])
    .map((race) => Number(race.wpm))
    .filter((wpm) => Number.isFinite(wpm) && wpm > 0);
  const lifetimeAverage = Number(stats?.average_wpm ?? 0);
  const rollingAverage = validRecent.length > 0
    ? validRecent.reduce((sum, wpm) => sum + wpm, 0) / validRecent.length
    : (lifetimeAverage > 0 ? lifetimeAverage : 45);

  // Anti-sandbagging: a player cannot deliberately lower the rolling average
  // more than 40 WPM below their verified career best.
  const careerBest = Number(stats?.best_wpm ?? 0);
  const antiSandbagFloor = careerBest > 40 ? careerBest - 40 : 1;
  const matchmakingWpm = Math.min(400, Math.max(1, rollingAverage, antiSandbagFloor));
  const speedZone = getSpeedZone(matchmakingWpm);

  // 25 seconds at the matchmaking average: WPM * 25 / 60 * 5 characters.
  const targetCharacters = Math.min(700, Math.max(20, Math.round(matchmakingWpm * 25 / 12)));
  const rankedPassages = [...passages].sort(
    (a, b) => Math.abs(a.text.length - targetCharacters) - Math.abs(b.text.length - targetCharacters),
  );
  const closestPassages = rankedPassages.slice(0, Math.min(3, rankedPassages.length));
  const passage = closestPassages[Math.floor(Math.random() * closestPassages.length)];
  const targetDurationMs = 25_000;

  const { data: race, error: insertError } = await admin
    .from("race_sessions")
    .insert({
      user_id: userId,
      passage_id: passage.id,
      passage_text: passage.text,
      matchmaking_wpm: Number(matchmakingWpm.toFixed(2)),
      speed_zone: speedZone,
      target_duration_ms: targetDurationMs,
    })
    .select("id, started_at")
    .single();

  if (insertError || !race) {
    return json({ error: "Could not start your race. Please try again." }, 409);
  }

  return json({
    race_id: race.id,
    passage_id: passage.id,
    text: passage.text,
    started_at: race.started_at,
    average_wpm: Number(rollingAverage.toFixed(2)),
    matchmaking_wpm: Number(matchmakingWpm.toFixed(2)),
    speed_zone: speedZone,
    target_duration_ms: targetDurationMs,
    passage_length: passage.text.length,
  });
});
