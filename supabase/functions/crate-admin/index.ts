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
    image_url?: unknown;
    shop_item_id?: unknown;
    player_car_id?: unknown;
    request_id?: unknown;
    is_enabled?: unknown;
    price_coins?: unknown;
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
      .select("id, car_id, acquisition_source")
      .eq("user_id", authData.user.id)
      .in("acquisition_source", ["test_pack", "shop"]);

    if (ownedError) {
      console.error("Owned car lookup failed:", ownedError.message);
      return json({ error: "Your vehicle details could not be loaded." }, 500);
    }

    const ownedRows = ownedCars ?? [];
    if (ownedRows.length === 0) return json({ items: [] });

    const playerCarIds = ownedRows.map((car) => car.id);
    const carIds = [...new Set(ownedRows.map((car) => car.car_id))];

    const [{ data: catalogCars, error: catalogError }, { data: purchases, error: purchasesError }] = await Promise.all([
      admin.from("crate_items").select("car_id, name, rarity, image_url").in("car_id", carIds),
      admin.from("shop_purchases").select("player_car_id, shop_item_id").eq("user_id", authData.user.id).in("player_car_id", playerCarIds),
    ]);

    if (catalogError || purchasesError) {
      console.error("Owned car metadata lookup failed:", catalogError?.message ?? purchasesError?.message);
      return json({ error: "Your vehicle details could not be loaded." }, 500);
    }

    const purchaseRows = purchases ?? [];
    const shopItemIds = [...new Set(purchaseRows.map((purchase) => purchase.shop_item_id))];
    const { data: shopListings, error: listingsError } = shopItemIds.length > 0
      ? await admin.from("shop_crate_items").select("id, pack_id, sell_value_coins").in("id", shopItemIds)
      : { data: [], error: null };

    if (listingsError) {
      console.error("Owned Shop listing lookup failed:", listingsError.message);
      return json({ error: "Your vehicle resale details could not be loaded." }, 500);
    }

    const listingRows = shopListings ?? [];
    const packIds = [...new Set(listingRows.map((listing) => listing.pack_id))];
    const { data: shopPacks, error: packsError } = packIds.length > 0
      ? await admin.from("shop_crate_packs").select("id, name").in("id", packIds)
      : { data: [], error: null };

    if (packsError) {
      console.error("Owned Shop pack lookup failed:", packsError.message);
      return json({ error: "Your vehicle collection labels could not be loaded." }, 500);
    }

    const catalogByCarId = new Map((catalogCars ?? []).map((car) => [car.car_id, car]));
    const purchaseByPlayerCarId = new Map(purchaseRows.map((purchase) => [purchase.player_car_id, purchase]));
    const listingById = new Map(listingRows.map((listing) => [listing.id, listing]));
    const packNameById = new Map((shopPacks ?? []).map((pack) => [pack.id, pack.name]));

    const items = ownedRows.map((owned) => {
      const catalog = catalogByCarId.get(owned.car_id);
      const purchase = purchaseByPlayerCarId.get(owned.id);
      const listing = purchase ? listingById.get(purchase.shop_item_id) : null;
      const packName = owned.acquisition_source === "test_pack"
        ? "Test Pack"
        : (listing ? (packNameById.get(listing.pack_id) ?? "Shop") : "Shop");

      return {
        player_car_id: owned.id,
        car_id: owned.car_id,
        name: catalog?.name ?? owned.car_id,
        rarity: catalog?.rarity ?? "Unassigned",
        image_url: catalog?.image_url ?? "",
        pack_name: packName,
        sell_value_coins: owned.acquisition_source === "shop" && listing
          ? Number(listing.sell_value_coins)
          : null,
      };
    });

    return json({ items });
  }

  if (body.action === "get_shop_catalog") {
    const [{ data: packs, error: packsError }, { data: listings, error: listingsError }] = await Promise.all([
      admin
        .from("shop_crate_packs")
        .select("id, name, description, sort_order")
        .eq("is_enabled", true)
        .order("sort_order", { ascending: true }),
      admin
        .from("shop_crate_items")
        .select("id, pack_id, car_id, price_coins, sell_value_coins, sort_order")
        .eq("is_enabled", true)
        .order("sort_order", { ascending: true }),
    ]);

    if (packsError || listingsError) {
      console.error("Shop catalog lookup failed:", packsError?.message ?? listingsError?.message);
      return json({ error: "The Shop catalog could not be loaded." }, 500);
    }

    const enabledPackIds = new Set((packs ?? []).map((pack) => pack.id));
    const visibleListings = (listings ?? []).filter((item) => enabledPackIds.has(item.pack_id));
    const carIds = [...new Set(visibleListings.map((item) => item.car_id))];
    const { data: catalogCars, error: catalogError } = carIds.length > 0
      ? await admin
        .from("crate_items")
        .select("car_id, name, rarity, image_url")
        .in("car_id", carIds)
        .eq("is_enabled", true)
      : { data: [], error: null };

    if (catalogError) {
      console.error("Shop vehicle lookup failed:", catalogError.message);
      return json({ error: "The Shop vehicles could not be loaded." }, 500);
    }

    const byCarId = new Map((catalogCars ?? []).map((car) => [car.car_id, car]));
    const items = visibleListings.flatMap((listing) => {
      const car = byCarId.get(listing.car_id);
      return car ? [{
        ...listing,
        name: car.name,
        rarity: car.rarity,
        image_url: car.image_url,
      }] : [];
    });

    return json({ packs: packs ?? [], items });
  }

  if (body.action === "buy_car") {
    const shopItemId = typeof body.shop_item_id === "string" ? body.shop_item_id : "";
    const requestId = typeof body.request_id === "string" ? body.request_id : "";
    if (!/^[a-z0-9-]{3,64}$/.test(shopItemId)) return json({ error: "Invalid Shop vehicle selection." }, 400);
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId)) {
      return json({ error: "Invalid purchase request." }, 400);
    }

    const { data, error } = await admin.rpc("purchase_shop_car", {
      p_user_id: authData.user.id,
      p_shop_item_id: shopItemId,
      p_request_id: requestId,
    });

    if (error) {
      console.error("Shop purchase failed:", error.message);
      return json({ error: error.message || "That vehicle could not be purchased." }, 400);
    }
    return json(data);
  }

  if (body.action === "sell_duplicate") {
    const playerCarId = typeof body.player_car_id === "string" ? body.player_car_id : "";
    const requestId = typeof body.request_id === "string" ? body.request_id : "";
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(playerCarId) ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId)) {
      return json({ error: "Invalid duplicate sale request." }, 400);
    }

    const { data, error } = await admin.rpc("sell_duplicate_shop_car", {
      p_user_id: authData.user.id,
      p_player_car_id: playerCarId,
      p_request_id: requestId,
    });

    if (error) {
      console.error("Duplicate sale failed:", error.message);
      return json({ error: error.message || "That duplicate could not be sold." }, 400);
    }
    return json(data);
  }

  if (!adminRecord) return json({ error: "Administrator access is required." }, 403);

  if (body.action === "get_config") {
    const [
      { data: pack, error: packError },
      { data: items, error: itemsError },
      { data: shopItems, error: shopItemsError },
      { data: shopPacks, error: shopPacksError },
    ] = await Promise.all([
      admin.from("crate_packs")
        .select("id, name, description, is_enabled, admin_only, test_only, price_coins")
        .eq("id", "test-pack").maybeSingle(),
      admin.from("crate_items")
        .select("car_id, pack_id, name, rarity, image_url, is_enabled, sort_order")
        .eq("pack_id", "test-pack").order("sort_order", { ascending: true }),
      admin.from("shop_crate_items")
        .select("id, pack_id, car_id, price_coins, sell_value_coins, is_enabled, sort_order")
        .order("sort_order", { ascending: true }),
      admin.from("shop_crate_packs")
        .select("id, name").order("sort_order", { ascending: true }),
    ]);

    if (packError || itemsError || shopItemsError || shopPacksError) {
      console.error("Admin catalog lookup failed:", packError?.message ?? itemsError?.message ?? shopItemsError?.message ?? shopPacksError?.message);
      return json({ error: "The admin catalog could not be loaded." }, 500);
    }
    if (!pack || !Array.isArray(items) || !Array.isArray(shopItems) || !Array.isArray(shopPacks)) {
      return json({ error: "The admin catalog is missing." }, 404);
    }

    const packNames = new Map(shopPacks.map((shopPack) => [shopPack.id, shopPack.name]));
    const enrichedShopItems = shopItems.map((item) => ({
      ...item,
      pack_name: packNames.get(item.pack_id) ?? item.pack_id,
    }));

    return json({ pack, items, shop_items: enrichedShopItems, shop_packs: shopPacks });
  }

  if (body.action === "update_car") {
    const carId = typeof body.car_id === "string" ? body.car_id : "";
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const rarity = typeof body.rarity === "string" ? body.rarity : "";
    const imageUrl = typeof body.image_url === "string" ? body.image_url.trim() : "";

    if (!/^[a-z0-9_]{3,64}$/.test(carId)) return json({ error: "Invalid car ID." }, 400);
    if (name.length < 1 || name.length > 40) return json({ error: "Car names must be 1–40 characters." }, 400);
    if (!RARITIES.includes(rarity as Rarity)) return json({ error: "Choose a valid rarity." }, 400);
    if (imageUrl.length < 8 || imageUrl.length > 2048) return json({ error: "Image links must be between 8 and 2,048 characters." }, 400);
    try {
      if (new URL(imageUrl).protocol !== "https:") return json({ error: "Use a secure HTTPS image link." }, 400);
    } catch {
      return json({ error: "Enter a valid image URL." }, 400);
    }

    const { data, error } = await admin
      .from("crate_items")
      .update({ name, rarity: rarity as Rarity, image_url: imageUrl })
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

  if (body.action === "update_shop_item") {
    const itemId = typeof body.shop_item_id === "string" ? body.shop_item_id : "";
    const price = body.price_coins;
    const enabled = body.is_enabled;

    if (!/^[a-z0-9-]{3,64}$/.test(itemId)) return json({ error: "Invalid crate contents selection." }, 400);
    if (!Number.isSafeInteger(price) || (price as number) < 1 || (price as number) > 10000) {
      return json({ error: "Vehicle prices must be whole coin amounts from 1 to 10,000." }, 400);
    }
    if (typeof enabled !== "boolean") return json({ error: "Choose whether this listing is available in its collection." }, 400);

    const { data, error } = await admin
      .from("shop_crate_items")
      .update({ price_coins: price as number, is_enabled: enabled })
      .eq("id", itemId)
      
      .select("id, pack_id, car_id, price_coins, sell_value_coins, is_enabled, sort_order")
      .maybeSingle();

    if (error) {
      console.error("Test Crate contents update failed:", error.message);
      return json({ error: "Those Test Crate settings could not be saved." }, 500);
    }
    if (!data) return json({ error: "That Shop listing could not be found." }, 404);
    const { data: pack } = await admin.from("shop_crate_packs").select("name").eq("id", data.pack_id).maybeSingle();
    return json({ item: { ...data, pack_name: pack?.name ?? data.pack_id } });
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
