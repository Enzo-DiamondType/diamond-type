import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

type SortMode = "races" | "average" | "best";

const SORT_COLUMNS: Record<SortMode, "races_completed" | "average_wpm" | "best_wpm"> = {
  races: "races_completed",
  average: "average_wpm",
  best: "best_wpm",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);

  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const authHeader = req.headers.get("Authorization");

  if (!url || !anonKey || !serviceKey || !authHeader) {
    return json({ error: "Player directory is not configured." }, 500);
  }

  const authClient = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: authHeader } },
  });
  const { data: authData, error: authError } = await authClient.auth.getUser();
  if (authError || !authData.user) return json({ error: "Please sign in again." }, 401);

  let body: { mode?: unknown; sort?: unknown; username?: unknown };
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid player directory request." }, 400);
  }

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  if (body.mode === "leaderboard") {
    const requestedSort = typeof body.sort === "string" ? body.sort : "races";
    if (requestedSort !== "races" && requestedSort !== "average" && requestedSort !== "best") {
      return json({ error: "That leaderboard category is not available." }, 400);
    }
    const sort: SortMode = requestedSort;

    const sortColumn = SORT_COLUMNS[sort];
    const { data: stats, error: statsError } = await admin
      .from("player_stats")
      .select("user_id, races_completed, wins, average_wpm, best_wpm")
      .gt("races_completed", 0)
      .order(sortColumn, { ascending: false })
      .order("user_id", { ascending: true })
      .limit(50);

    if (statsError) {
      console.error("Leaderboard query failed:", statsError.message);
      return json({ error: "The leaderboard could not be loaded. Please try again." }, 500);
    }

    const userIds = (stats ?? []).map((row) => row.user_id);
    if (userIds.length === 0) return json({ mode: "leaderboard", sort, players: [] });

    const { data: profiles, error: profilesError } = await admin
      .from("profiles")
      .select("id, username, display_name")
      .in("id", userIds);

    if (profilesError) {
      console.error("Leaderboard profile lookup failed:", profilesError.message);
      return json({ error: "Player names could not be loaded. Please try again." }, 500);
    }

    const profileById = new Map((profiles ?? []).map((profile) => [profile.id, profile]));
    const players = (stats ?? []).flatMap((row, index) => {
      const profile = profileById.get(row.user_id);
      if (!profile) return [];
      return [{
        rank: index + 1,
        username: profile.username,
        display_name: profile.display_name,
        races_completed: Number(row.races_completed ?? 0),
        wins: Number(row.wins ?? 0),
        average_wpm: Number(row.average_wpm ?? 0),
        best_wpm: Number(row.best_wpm ?? 0),
        is_current_user: row.user_id === authData.user.id,
      }];
    });

    return json({ mode: "leaderboard", sort, players });
  }

  if (body.mode === "profile") {
    const username = typeof body.username === "string" ? body.username.trim().toLowerCase() : "";
    if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
      return json({ error: "Enter a valid account handle." }, 400);
    }

    const { data: profile, error: profileError } = await admin
      .from("profiles")
      .select("id, username, display_name")
      .eq("username", username)
      .maybeSingle();

    if (profileError) {
      console.error("Public profile lookup failed:", profileError.message);
      return json({ error: "That player profile could not be loaded." }, 500);
    }
    if (!profile) return json({ error: "That player could not be found." }, 404);

    const [{ data: stats, error: statsError }, { data: cars, error: carsError }] = await Promise.all([
      admin
        .from("player_stats")
        .select("races_completed, wins, average_wpm, best_wpm")
        .eq("user_id", profile.id)
        .maybeSingle(),
      admin
        .from("player_cars")
        .select("car_id, is_equipped")
        .eq("user_id", profile.id),
    ]);

    if (statsError || carsError) {
      console.error("Public player details query failed:", statsError?.message ?? carsError?.message);
      return json({ error: "That player profile could not be loaded." }, 500);
    }

    const ownedCars = cars ?? [];
    const equipped = ownedCars.find((car) => car.is_equipped);

    return json({
      mode: "profile",
      profile: {
        username: profile.username,
        display_name: profile.display_name,
        races_completed: Number(stats?.races_completed ?? 0),
        wins: Number(stats?.wins ?? 0),
        average_wpm: Number(stats?.average_wpm ?? 0),
        best_wpm: Number(stats?.best_wpm ?? 0),
        cars_owned: ownedCars.length,
        equipped_car_id: equipped?.car_id ?? null,
        is_current_user: profile.id === authData.user.id,
      },
    });
  }

  return json({ error: "Unknown player directory request." }, 400);
});
