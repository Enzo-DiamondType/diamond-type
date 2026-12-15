import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const RARITIES = ["Common", "Uncommon", "Rare", "Epic", "Legendary", "Diamond", "Admin", "Event-win-only"] as const;
type Rarity = typeof RARITIES[number];

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);

  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const authHeader = req.headers.get("Authorization");
  if (!url || !anonKey || !serviceKey || !authHeader) {
    return json({ error: "Admin service is not configured." }, 500);
  }

  const authClient = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: authHeader } },
  });
  const { data: authData, error: authError } = await authClient.auth.getUser();
  if (authError || !authData.user) return json({ error: "Please sign in again." }, 401);

  let body: {
    action?: unknown;
    car_id?: unknown;
    name?: unknown;
    rarity?: unknown;
    request_id?: unknown;
  };
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid admin request." }, 400);
  }

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: adminRecord, error: adminError } = await admin
    .from("admin_users")
    .select("role")
    .eq("user_id", authData.user.id)
    .eq("role", "admin")
    .maybeSingle();

  if (adminError) {
    console.error("Admin lookup failed:", adminError.message);
    return json({ error: "Administrator access could not be checked." }, 500);
  }

  if (body.action === "whoami") {
    return json({ is_admin: Boolean(adminRecord) });
  }

  if (body.action === "get_owned_car_details") {
    const { data: ownedCars, error: ownedError } = await admin
      .from("player_cars")
      .select("car_id")
      .eq("user_id", authData.user.id)
      .eq("acquisition_source", "test_pack");

    if (ownedError) {
      console.error("Owned test car lookup failed:", ownedError.message);
      return json({ error: "Your Test Pack vehicle details could not be loaded." }, 500);
    }

    const ownedIds = (ownedCars ?? []).map((car) => car.car_id);
    if (ownedIds.length === 0) return json({ items: [] });

    const { data: items, error: itemsError } = await admin
      .from("crate_items")
      .select("car_id, name, rarity, image_url")
      .in("car_id", ownedIds);

    if (itemsError) {
      console.error("Owned test car metadata lookup failed:", itemsError.message);
      return json({ error: "Your Test Pack vehicle details could not be loaded." }, 500);
    }

    return json({ items: items ?? [] });
  }

  if (!adminRecord) return json({ error: "Administrator access is required." }, 403);

  if (body.action === "get_config") {
    const [{ data: pack, error: packError }, { data: items, error: itemsError }] = await Promise.all([
      admin
        .from("crate_packs")
        .select("id, name, description, is_enabled, admin_only, test_only, price_coins")
        .eq("id", "test-pack")
        .maybeSingle(),
      admin
        .from("crate_items")
        .select("car_id, pack_id, name, rarity, image_url, is_enabled, sort_order")
        .eq("pack_id", "test-pack")
        .order("sort_order", { ascending: true }),
    ]);

    if (packError || itemsError) {
      console.error("Test Pack lookup failed:", packError?.message ?? itemsError?.message);
      return json({ error: "The Test Pack catalog could not be loaded." }, 500);
    }
    if (!pack || !Array.isArray(items)) return json({ error: "The Test Pack catalog is missing." }, 404);
    return json({ pack, items });
  }

  if (body.action === "update_car") {
    const carId = typeof body.car_id === "string" ? body.car_id : "";
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const rarity = typeof body.rarity === "string" ? body.rarity : "";

    if (!/^[a-z0-9_]{3,64}$/.test(carId)) return json({ error: "Invalid car ID." }, 400);
    if (name.length < 1 || name.length > 40) return json({ error: "Car names must be 1–40 characters." }, 400);
    if (!RARITIES.includes(rarity as Rarity)) return json({ error: "Choose a valid rarity." }, 400);

    const { data, error } = await admin
      .from("crate_items")
      .update({ name, rarity: rarity as Rarity })
      .eq("car_id", carId)
      .eq("pack_id", "test-pack")
      .select("car_id, pack_id, name, rarity, image_url, is_enabled, sort_order")
      .maybeSingle();

    if (error) {
      console.error("Test car update failed:", error.message);
      return json({ error: "That car could not be updated." }, 500);
    }
    if (!data) return json({ error: "That car is not part of the Test Pack." }, 404);
    return json({ item: data });
  }

  if (body.action === "grant_car") {
    const carId = typeof body.car_id === "string" ? body.car_id : "";
    const requestId = typeof body.request_id === "string" ? body.request_id : "";
    if (!/^[a-z0-9_]{3,64}$/.test(carId)) return json({ error: "Invalid car selection." }, 400);
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId)) {
      return json({ error: "Invalid test grant request." }, 400);
    }

    const { data, error } = await admin.rpc("grant_admin_test_car", {
      p_user_id: authData.user.id,
      p_car_id: carId,
      p_request_id: requestId,
    });

    if (error) {
      console.error("Test car grant failed:", error.message);
      return json({ error: error.message || "That test vehicle could not be added to your Garage." }, 400);
    }
    return json(data);
  }

  return json({ error: "Unknown admin action." }, 400);
});
