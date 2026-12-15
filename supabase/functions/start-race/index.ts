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
  { id: "long-01", text: "Modern transportation depends on thousands of small systems working together. Schedules coordinate people and vehicles, sensors monitor important equipment, and maintenance teams look for early signs of trouble. A single improvement may seem minor, but across a large network it can save time and make journeys more dependable. Good planning also leaves room for delays, because weather, repairs, and unexpected demand can change a carefully prepared schedule. Reliable service is the result of many careful decisions repeated every day. Travelers benefit when clear information is available, connections are planned sensibly, and people can make adjustments without guessing what will happen next." },
  { id: "long-02", text: "An old photograph can tell a story that a short caption cannot explain. The buildings, clothing, signs, and expressions all offer clues about the people who once stood in front of the camera. Historians compare those details with letters, maps, newspapers, and other records to understand what may have been happening at the time. Some questions remain unanswered, and that is part of the process. Careful research separates what the evidence supports from what someone might simply imagine. It is important to record where each detail came from, because a small mistake can change how a larger story is understood." },
  { id: "long-03", text: "Weather stations gather information from many places so forecasters can understand how conditions are changing. A reading from one town is useful, but a wider network can reveal how wind, temperature, and pressure are moving across a region. Computers compare those observations with models of the atmosphere and estimate what may happen next. Because the weather is constantly changing, forecasts are updated as new measurements arrive. Checking a recent forecast is especially helpful before planning an outdoor activity. A careful forecast describes both the most likely conditions and the uncertainty that remains when the atmosphere behaves differently than expected." },
  { id: "long-04", text: "Building reliable software takes more than writing code that works once. A useful program should continue to behave correctly when someone refreshes a page, loses a connection, enters unexpected information, or uses a smaller screen. Developers test ordinary situations as well as unusual ones, then improve the parts that cause confusion. Clear error messages help people recover when something goes wrong. Saving important information safely is just as valuable as making the interface look polished. Good teams keep track of decisions, review changes before release, and make sure a new feature does not quietly damage something that already worked." },
  { id: "long-05", text: "A healthy forest contains many kinds of living things, each connected to the rest of the environment. Trees provide shelter and shade, insects help with pollination, and fungi break down fallen material so nutrients can return to the soil. Birds and mammals move seeds to new places, while streams carry water through the landscape. When one part of the system changes, other plants and animals may be affected too. Protecting a forest means caring for the relationships that keep it thriving. Scientists study these connections over time, because the condition of a habitat cannot always be judged from one quick visit." },
  { id: "long-06", text: "A science team rarely begins an investigation with every answer already known. Researchers first decide what they want to understand, then gather observations that can help test an idea. They record methods carefully so another team can repeat the work and compare results. Sometimes the evidence supports the original prediction, and sometimes it points in a different direction. Either result can be useful when the measurements are honest and the conclusions match what was actually observed. Good research also explains its limits, shares enough information for others to check the work, and welcomes corrections when stronger evidence becomes available." },
  { id: "long-07", text: "Preparing for a long trip is easier when the important details are organized ahead of time. Travelers check the route, confirm reservations, and make sure everyone knows where to meet if plans change. They also leave some flexibility in the schedule, because an interesting place or an unexpected delay may deserve extra time. A useful packing list keeps essential items from being forgotten without encouraging people to bring everything they own. The goal is to feel prepared while still enjoying the journey. Clear communication makes a difference too, especially when several people are traveling together and each person has a different responsibility." },
  { id: "long-08", text: "Public parks give people room to exercise, learn, and spend time outside. Some visitors come to walk along quiet paths, while others use the fields, courts, and playgrounds. Trees can provide shade on warm days, and gardens make space for flowers and pollinating insects. Keeping a park welcoming requires regular care, clear signs, and respect for shared areas. Small actions, such as taking litter away and staying on marked paths, help protect the space for the next visitor. Parks are most successful when they are accessible, safe to use, and cared for by the whole community." },
  { id: "long-09", text: "A large engineering project begins with a clear description of the problem it needs to solve. Designers study the site, identify important limits, and compare several possible approaches before choosing one. Models and small experiments can reveal problems while changes are still easy to make. During construction, teams check measurements and document decisions so later workers understand what has been completed. After the project opens, inspections and regular maintenance help keep it dependable. No design can predict every event, so a strong plan includes ways to monitor performance and respond when conditions change." },
  { id: "long-10", text: "A busy school day is easier to manage when students know what they need to do and where to find help. A calendar can keep track of important dates, while a short list makes a large assignment feel more manageable. Taking notes in your own words helps you remember the main ideas instead of copying sentences without understanding them. When a question is confusing, asking for another example can reveal the part that was missing. Progress does not always happen at the same speed, but a steady routine makes it easier to notice what is improving and what needs more practice." },
  { id: "long-11", text: "A museum collection is cared for long before an object is placed in a display. Staff members record where an item came from, check its condition, and choose storage materials that will help protect it. Light, moisture, temperature, and handling can all affect fragile objects over time. Researchers study the collection and compare it with other evidence to learn more about its history. Labels and exhibits then help visitors understand why the object matters. Good museums explain what is known, acknowledge uncertainty, and make room for new discoveries as research continues." },
  { id: "long-12", text: "Reliable computer networks need careful planning because information travels through many connected devices. Routers direct traffic, security systems help protect accounts, and monitoring tools can reveal when a service becomes unusually slow. Engineers design for ordinary demand while preparing for sudden increases in activity. They also test backup systems so a problem in one location does not cause every part of the network to stop working. Clear procedures help teams respond calmly, record what happened, and restore service without making the original problem worse." },
  { id: "long-13", text: "Space missions rely on a long chain of careful planning, testing, and teamwork. Engineers check how each part behaves on its own, then study how the full system responds when everything is connected. Teams review possible problems before launch and prepare backup plans for situations that cannot be tested completely on the ground. During a mission, operators compare incoming measurements with expected values and decide whether a change is needed. The information gathered can help researchers understand distant worlds, improve instruments, and answer questions about how our solar system formed. Each result becomes more useful when the team records its methods and shares the evidence with other scientists. Even a small discovery can lead to a much larger investigation. A careful record helps future teams understand why each choice was made." },
  { id: "long-14", text: "A community library serves many different purposes throughout the day. Some visitors come to borrow books, while others use computers, attend a class, or find a quiet place to study. Librarians help people locate trustworthy information and learn how to compare sources instead of accepting the first answer they see. Children can discover new interests through stories and activities, and adults can build practical skills with workshops or reference materials. A well-run library also protects its collection, organizes new donations, and keeps useful resources available to everyone. Its value is not measured only by the number of books on the shelves, but by the opportunities it creates for people to learn and take part in their community. Access to these resources can make a neighborhood stronger over time." },
  { id: "long-15", text: "A professional racing team studies much more than the final position on a results screen. Engineers compare measurements from practice sessions, drivers describe how a vehicle responds, and mechanics inspect parts for signs of wear. Small changes can affect balance, comfort, and reliability, so teams record each adjustment and evaluate the result before making another. Preparation also includes communication, because every person needs to understand the plan and respond calmly when conditions change. A strong team learns from both successful sessions and disappointing ones. The goal is not to guess which decision will work, but to collect useful evidence, make a sensible choice, and keep improving through careful practice. Good preparation makes the work more consistent when the pressure is high." },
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
  // The 850-character ceiling covers a full 25-second target at the 400-WPM cap.
  const targetCharacters = Math.min(850, Math.max(20, Math.round(matchmakingWpm * 25 / 12)));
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
