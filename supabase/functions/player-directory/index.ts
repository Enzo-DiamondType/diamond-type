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

function formatCarName(carId: string) {
  return carId.replace(/[-_]/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function packName(source: string, shopPackName?: string) {
  if (source === "starter") return "Miscellaneous";
  if (source === "shop") return shopPackName ?? "Shop";
  if (source === "test_pack") return "Test Pack";
  return source.replace(/[-_]/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

async function getCarCatalog(admin: ReturnType<typeof createClient>, carIds: string[]) {
  const ids = [...new Set(carIds.filter((id) => id !== "starter"))];
  if (ids.length === 0) return new Map<string, { name: string; rarity: string; image_url: string }>();

  const { data, error } = await admin
    .from("crate_items")
    .select("car_id, name, rarity, image_url")
    .in("car_id", ids);

  if (error) throw error;
  return new Map((data ?? []).map((car) => [car.car_id, car]));
}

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

    const { data: stats, error: statsError } = await admin
      .from("player_stats")
      .select("user_id, races_completed, wins, average_wpm, best_wpm")
      .gt("races_completed", 0)
      .order(SORT_COLUMNS[sort], { ascending: false })
      .order("user_id", { ascending: true })
      .limit(50);

    if (statsError) {
      console.error("Leaderboard query failed:", statsError.message);
      return json({ error: "The leaderboard could not be loaded. Please try again." }, 500);
    }

    const userIds = (stats ?? []).map((row) => row.user_id);
    if (userIds.length === 0) return json({ mode: "leaderboard", sort, players: [] });

    const [{ data: profiles, error: profilesError }, { data: equippedCars, error: equippedError }] = await Promise.all([
      admin.from("profiles").select("id, username, display_name").in("id", userIds),
      admin.from("player_cars").select("user_id, car_id").in("user_id", userIds).eq("is_equipped", true),
    ]);

    if (profilesError || equippedError) {
      console.error("Leaderboard player detail lookup failed:", profilesError?.message ?? equippedError?.message);
      return json({ error: "Player names or equipped vehicles could not be loaded. Please try again." }, 500);
    }

    let carById: Map<string, { name: string; rarity: string; image_url: string }>;
    try {
      carById = await getCarCatalog(admin, (equippedCars ?? []).map((car) => car.car_id));
    } catch (error) {
      console.error("Leaderboard car catalog lookup failed:", error instanceof Error ? error.message : error);
      return json({ error: "Equipped vehicle details could not be loaded. Please try again." }, 500);
    }

    const profileById = new Map((profiles ?? []).map((profile) => [profile.id, profile]));
    const equippedByUser = new Map((equippedCars ?? []).map((car) => [car.user_id, car.car_id]));
    const players = (stats ?? []).flatMap((row, index) => {
      const profile = profileById.get(row.user_id);
      if (!profile) return [];
      const equippedId = equippedByUser.get(row.user_id) ?? "starter";
      const vehicle = carById.get(equippedId);
      return [{
        rank: index + 1,
        username: profile.username,
        display_name: profile.display_name,
        races_completed: Number(row.races_completed ?? 0),
        wins: Number(row.wins ?? 0),
        average_wpm: Number(row.average_wpm ?? 0),
        best_wpm: Number(row.best_wpm ?? 0),
        equipped_car_id: equippedId,
        equipped_car_name: equippedId === "starter" ? "Starter" : (vehicle?.name ?? formatCarName(equippedId)),
        equipped_car_image_url: equippedId === "starter" ? "/cars/starter.png" : (vehicle?.image_url ?? null),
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
      admin.from("player_stats").select("races_completed, wins, average_wpm, best_wpm").eq("user_id", profile.id).maybeSingle(),
      admin.from("player_cars").select("id, car_id, acquisition_source, is_equipped, acquired_at").eq("user_id", profile.id).order("acquired_at", { ascending: true }),
    ]);

    if (statsError || carsError) {
      console.error("Public player details query failed:", statsError?.message ?? carsError?.message);
      return json({ error: "That player profile could not be loaded." }, 500);
    }

    const ownedRows = cars ?? [];
    const shopOwnedIds = ownedRows.filter((car) => car.acquisition_source === "shop").map((car) => car.id);
    const shopPackByPlayerCarId = new Map<string, string>();
    if (shopOwnedIds.length > 0) {
      const { data: purchases, error: purchasesError } = await admin
        .from("shop_purchases")
        .select("player_car_id, shop_item_id")
        .eq("user_id", profile.id)
        .in("player_car_id", shopOwnedIds);

      if (purchasesError) {
        console.error("Public profile Shop purchase lookup failed:", purchasesError.message);
        return json({ error: "That player's collection labels could not be loaded." }, 500);
      }

      const purchaseRows = purchases ?? [];
      const shopItemIds = [...new Set(purchaseRows.map((purchase) => purchase.shop_item_id))];
      const { data: listings, error: listingsError } = shopItemIds.length > 0
        ? await admin.from("shop_crate_items").select("id, pack_id").in("id", shopItemIds)
        : { data: [], error: null };

      if (listingsError) {
        console.error("Public profile Shop listing lookup failed:", listingsError.message);
        return json({ error: "That player's collection labels could not be loaded." }, 500);
      }

      const listingById = new Map((listings ?? []).map((listing) => [listing.id, listing]));
      const packIds = [...new Set((listings ?? []).map((listing) => listing.pack_id))];
      const { data: packs, error: packsError } = packIds.length > 0
        ? await admin.from("shop_crate_packs").select("id, name").in("id", packIds)
        : { data: [], error: null };

      if (packsError) {
        console.error("Public profile Shop pack lookup failed:", packsError.message);
        return json({ error: "That player's collection labels could not be loaded." }, 500);
      }

      const packNameById = new Map((packs ?? []).map((pack) => [pack.id, pack.name]));
      for (const purchase of purchaseRows) {
        const listing = listingById.get(purchase.shop_item_id);
        const name = listing ? packNameById.get(listing.pack_id) : null;
        if (name) shopPackByPlayerCarId.set(purchase.player_car_id, name);
      }
    }

    let carById: Map<string, { name: string; rarity: string; image_url: string }>;
    try {
      carById = await getCarCatalog(admin, ownedRows.map((car) => car.car_id));
    } catch (error) {
      console.error("Public profile car catalog lookup failed:", error instanceof Error ? error.message : error);
      return json({ error: "That player's vehicle collection could not be loaded." }, 500);
    }

    const ownedCars = ownedRows.map((car) => {
      const vehicle = carById.get(car.car_id);
      return {
        car_id: car.car_id,
        name: car.car_id === "starter" ? "Starter" : (vehicle?.name ?? formatCarName(car.car_id)),
        rarity: car.car_id === "starter" ? "Common" : (vehicle?.rarity ?? "Unassigned"),
        image_url: car.car_id === "starter" ? "/cars/starter.png" : (vehicle?.image_url ?? null),
        pack: packName(car.acquisition_source, shopPackByPlayerCarId.get(car.id)),
        is_equipped: car.is_equipped,
      };
    });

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
        equipped_car_name: equipped?.name ?? "No vehicle",
        equipped_car_image_url: equipped?.image_url ?? null,
        owned_cars: ownedCars,
        is_current_user: profile.id === authData.user.id,
      },
    });
  }

  return json({ error: "Unknown player directory request." }, 400);
});
