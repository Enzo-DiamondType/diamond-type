# Diamond Type — Project Handoff
**Updated:** December 9, 2026  
**Repository:** `Enzo-DiamondType/diamond-type`  
**Active branch:** `development`  
**Production branch:** `main` — do not modify or merge without explicit user approval.

---

## 1. Source-of-truth documents

The original 24-section **“Diamond Type: Game Plan”** remains the primary source of truth for the original vision and rules. The separate **“Working Review & Next Milestone”** remains a separate document. This handoff supplements them; it does not replace or rewrite either one.

The newer crate-collection system is an addendum/newer direction. Preserve the distinction between original requirements and later decisions.

## 2. Current product direction and priorities

Diamond Type is a free browser-based typing race game with an original identity, inspired by the broad experience of Nitro Type and Klavia without copying their branding or exact designs.

Current priority order:
1. Garage.
2. Race.
3. Shop and crates.
4. Leaderboards.
5. Multiplayer racing, lobbies, friend invites, and related functions.
6. Clickable player accounts/public player profiles.

**Teams are deferred.** Gems and XP/levels are also deferred for now.

### Current economy direction
- Coins are the only active currency in the current product phase.
- Remove gems and XP from active UI and gameplay. Do not delete their database fields/tables just to hide them; leave them unused until a deliberate later migration.
- Coins must persist in Supabase and be awarded/spent only by trusted server-side operations.
- Race completions and statistics must save to the player's account.
- The client/browser must never be trusted to set its own coin balance, race count, WPM, inventory, crate outcome, or purchase result.
- No real-money purchases at launch; the game should remain free to operate during this phase.
- Cars are cosmetic only and must not grant racing performance advantages.

## 3. Account identity: permanent handle vs. editable display name

The intended account model now has two distinct names:

- **Account handle / username:** permanent unique identifier, used for login and account links. Example: `@carcarcar76`. It cannot be changed after signup.
- **Display name:** public-facing name shown in the Garage, navigation, races, leaderboards, and other player-facing areas. Example: `Enzo`. It can be changed in Account Settings.

Signup should collect:
- Permanent account handle.
- Display name.
- Password.

Login should collect:
- Permanent account handle.
- Password.

The handle is 3–20 characters and uses letters, numbers, and underscores. Display names are 1–24 characters. Passwords must be at least 8 characters.

The existing `profiles.username` column remains the permanent handle used by the username-sign-in Edge Function. A new `profiles.display_name` column stores the editable public name. Existing accounts were backfilled with their current username as their initial display name.

A database trigger prevents changing `profiles.username` after account creation. The display name can be updated by the signed-in user. Never implement a UI or backend path that changes the permanent handle.

## 4. Crate and car collection system

This is a newer direction, separate from the original 24-section plan.

### Rarity tiers
The planned rarity tiers, from most common to rarest, are:
1. Common
2. Uncommon
3. Rare
4. Epic
5. Legendary
6. Diamond
7. Admin
8. Event-win-only

Admin and Event-win-only are special acquisition categories and should not be ordinary drops in standard crates unless a deliberate event/admin rule says otherwise.

### Crate configuration and information
An admin panel should let authorized administrators configure each crate's:
- Name and description.
- Image/artwork.
- Coin price.
- Possible car rewards.
- Drop chances/odds.
- Availability, including limited or seasonal status.

Each crate should have an information (“i”) button/panel showing all possible cars and their exact drop chances. Displayed odds must match the server-side odds. The server chooses and records the reward; the browser only presents the result.

Crate opening must be an atomic trusted operation: charge the intended coin price and grant/record the selected reward together. A failure must not silently charge coins without a reward or grant a reward without the charge.

### Limited and seasonal crates
- Crates may rotate in and out of the Shop.
- Limited/seasonal items should eventually return; avoid permanent FOMO.
- Clearly communicate availability and seasonal/limited status.
- Availability and odds are trusted configuration, not browser-editable data.

### Opening animations
- Crate opening uses an animation.
- Common/basic openings can be simple and quick.
- Higher rarities should feel more special.
- Diamond openings should have a standout celebration, including confetti.
- Animation is presentation only. The server determines the reward before the animation plays.

### Duplicate cars and selling
- Duplicate cars should be handled transparently.
- Players can sell eligible duplicates individually or use sell-all.
- Duplicate sales return a small coin refund; exact refund values still need to be designed.
- An admin-only restore process for mistaken sales was discussed. It must be permission-restricted and logged.
- The client cannot invent ownership or set its own refund value.

### Garage collection rules
- The Garage displays only cars the player owns; missing/uncollected cars are hidden rather than shown as silhouettes.
- Cars are grouped into sections based on the crate/pack they came from, plus a separate **Miscellaneous** section.
- Within each section, cars are ordered Common through Event-win-only.
- The starter car is Common rarity, has a grey outline/treatment, and belongs in Miscellaneous.
- Players can click an owned car to equip it.
- Only one car can be equipped at a time, and players cannot equip cars they do not own.
- Cars have no performance stats.

### Details still undecided
Do not invent these values:
- Crate names, prices, and exact odds.
- Exact car list in each crate.
- Duplicate refund amounts.
- Detailed animation durations/effects beyond the stated direction.
- Admin permissions and event reward rules.
- Whether event-win-only cars can return through special events.

## 5. Race design and rules

Known original direction to preserve and verify against the original Game Plan:
- Five side-view racing lanes, player plus up to four other racers.
- Text length based on the average WPM of the player's last 10 races, targeting roughly 30 seconds.
- Anti-sandbagging: a sudden jump of more than about 40 WPM over the recent baseline should be reviewed/handled by race rules.
- WPM = `(correct characters / 5) / elapsed minutes`, measured from GO.
- Spaces and punctuation count as typed characters.
- Incorrect keys do not advance progress and affect accuracy.
- No backspace.
- Approximately 12 seconds idle can cause disqualification, with any lockout behavior to be designed carefully.
- Enter can start a new race after results.
- Friend races support up to four invited friends.
- Casual friend races may scale text; Competitive races use the same text for everyone.
- Speed bands and local bots can fill a lobby after a wait.
- Bots must be honest bots, not fake accounts, and bot races must not be farmable.
- Server validation determines accepted results and rewards.

## 6. Visual identity and design rules

Palette:
- Navy: `#0B1220`
- Diamond blue: `#4CC9F0`
- Coin gold: `#F5B83D`
- Gem violet: `#B66DFF` (unused while gems are deferred)

Design goals:
- Clean, cohesive, polished UI.
- Avoid unnecessary floating panels and disconnected-looking cards.
- Use clear section hierarchy and sensible scrolling.
- Use Nitro Type screenshot only as broad inspiration; Diamond Type must keep its own identity.
- Do not use real brand logos or copy another game's exact design.
- AI placeholder vehicle art is acceptable if treated as placeholder art.

## 7. Technical stack and environment

- React 19, Vite 8, TypeScript 6.
- Supabase Auth and Postgres.
- GitHub repository: `Enzo-DiamondType/diamond-type`.
- User works in GitHub Codespaces in a browser, not a local Node installation.
- Cloudflare Pages/Workers hosts the preview.
- Supabase project region: `us-east-2`.
- Development preview: https://development-diamond-type.playdt.workers.dev/
- Supabase dashboard: https://supabase.com/dashboard/project/zbdjyuknjmaavxsbdmel

Never commit `.env.local`, service-role keys, database passwords, auth passwords, or other secrets. Never put the Supabase service-role key in browser code.

## 8. Branching rules

- All ongoing work goes to `development`.
- `main` must remain untouched unless the user explicitly approves a merge or production change.
- Last verified `main` head before this milestone: `8c9d5a54109d3743ac7e1c412efd8c0345390a00`.
- Check GitHub for the latest `development` SHA before acting; this document is a snapshot.
- The user prefers significant changes discussed before implementation unless they explicitly ask for them.

## 9. Supabase schema and security

Current known tables:
- `profiles`: user id, permanent username/handle, editable display name, recovery email field, timestamps.
- `player_wallets`: coins and deferred gems.
- `player_stats`: race count, wins, character totals, best/average WPM, last race timestamp.
- `player_progression`: deferred XP, level, and season fields.
- `player_cars`: owned car instances, acquisition source/time, equipped state.

New-user trigger `handle_new_user()` creates the profile, wallet, stats, progression row, and starter car. Existing player data was backfilled without overwriting profile progress.

RLS is enabled. Authenticated users can read their own player data; browser-side INSERT/UPDATE/DELETE access to protected wallet/stats/progression/car tables is revoked. The service role is reserved for trusted backend operations. Keep these protections.

### New migration applied on December 9, 2026
Migration: `20261209120000_display_names_and_secure_car_equipping`
- Adds `profiles.display_name`.
- Backfills existing users' display name from username.
- Adds a 1–24 character display-name constraint.
- Adds a trigger that rejects changes to the permanent username.
- Updates `handle_new_user()` to save both username and display name.
- Adds `equip_player_car(uuid)`, a security-definer function that checks the signed-in user owns the car and atomically changes the equipped car. It serializes per-user equip requests and grants execution to authenticated users only.

The migration was applied successfully to the live Supabase project. The matching SQL is stored in `supabase/migrations/20261209120000_display_names_and_secure_car_equipping.sql` and appended to `supabase/schema.sql`.

## 10. Authentication status

The user confirmed on December 9, 2026:
- Login works.
- Successful login opens Garage.
- Refresh preserves the session and returns to Garage.
- Logout returns to the login screen.

Supabase Auth manages passwords and sessions. The app uses a synthetic email derived from the permanent username (`username@example.com`) to support username/password login. The Edge Function `username-sign-in` looks up the permanent handle in `profiles`, retrieves the corresponding Auth user, and validates the password through Supabase Auth.

Email verification and password recovery are postponed:
- Supabase default mailer is restricted/rate-limited.
- Custom SMTP is off.
- A free Cloudflare `workers.dev` sender domain was not accepted by the tested provider.
- The user explicitly chose to defer email work.
- Do not re-enable recovery UI until a safe email strategy is ready.
- Do not ask the minor user to create accounts with age-restricted services; any provider requiring an adult account holder must be adult-owned and operated.

## 11. Changes in the current Garage/account milestone

Changes are being made on `development` only.

### Account flow
- Signup now separates permanent account handle, display name, and password.
- Login uses permanent handle plus password.
- Account Settings shows the permanent `@handle` as read-only and lets the player edit display name.
- Navigation shows the display name and permanent handle.
- Teams navigation was removed while Teams are deferred.
- The database blocks changes to the permanent handle.

### Garage
- Removed gems and XP from the active Garage UI and data read path.
- Coins are the only displayed currency.
- Garage now has a clean overview with account name/handle, coin balance, equipped vehicle, and racing stats.
- Collection is scrollable and grouped by acquisition pack/source, with Miscellaneous separated.
- The starter vehicle is catalogued as Common and belongs in Miscellaneous, with a grey rarity treatment.
- Only owned vehicles are displayed.
- Car cards are clickable to equip; the client calls the protected `equip_player_car` RPC and refreshes player data.
- Current repository contains only `public/cars/starter.png`. Other vehicle art and catalog entries must be added as cars are designed.
- Current catalog only knows the starter car. Unknown future car IDs are displayed with an unassigned rarity until catalog metadata is added. Do not invent rarity or pack details.

### Important implementation limitation
The Garage reads persisted player data. However, valid race completions, race rewards, coin earning/spending, crate openings, duplicate sales, and leaderboard updates are not yet fully connected to trusted server-side write operations. Local practice race history still uses localStorage. Do not tell the user that race counts or coins are now being awarded from races until the secure race-result flow is implemented and tested.

## 12. Validation and current CI status

GitHub Actions workflow `.github/workflows/validate-development.yml` runs:
- `npm ci`
- `npm run build`
- `npm run lint`

An earlier intermediate build failed due to a stale AuthContext tuple destructuring and an outdated signup function signature. Those were corrected in commit `7f61a42e5c995d66b13e7478420e351c2fe0b953`, whose build workflow succeeded.

The latest workflow for the subsequent commits was still running at the last check. Recheck Actions before claiming final build/lint success. npm install previously reported two dependency vulnerabilities (one low, one critical); do not blindly run `npm audit fix` because dependency changes may break the project. Supabase Security Advisor previously noted Leaked Password Protection disabled; review separately.

## 13. Next priorities

1. User visually tests the new Garage and account-name flow in the development preview.
2. Fix any UI/UX issues from screenshots or testing.
3. Finish secure race-result submission and idempotency:
   - Validate a completed race server-side.
   - Calculate accepted stats and coin reward server-side.
   - Prevent replay/double reward.
   - Save race count, wins, character totals, WPM, and coin reward to Supabase.
4. Build Shop and admin crate configuration.
5. Implement secure crate opening: verify price, choose reward server-side, atomically debit coins and add car.
6. Implement duplicate sales/refunds and admin restore controls.
7. Build Leaderboards from validated saved stats.
8. Build clickable public player profiles with privacy-safe public data.
9. Build multiplayer lobbies, friend invites, synchronized starts, and fair Casual/Competitive rules.
10. Teams, gems, XP/levels/season progression, and email recovery remain deferred.

## 14. Security requirements for all future economy work

- Never expose service-role credentials to the browser.
- Never accept client-supplied coin amounts, WPM, wins, race counts, rarity odds, car ownership, or refund values as authoritative.
- Use Edge Functions, secured RPCs, or another trusted backend for writes.
- Validate the authenticated user on the server.
- Use database transactions/atomic operations for coin spending, crate rewards, duplicate refunds, and car equipping.
- Make economy operations resistant to replay and duplicate requests.
- Keep admin crate configuration and restore actions behind verified admin authorization.
- Keep RLS enabled and test access with both the owner and a different user.
- Avoid destructive migrations and never overwrite player data without a clear reason.

---

**Current handoff summary:** Account login/session persistence is confirmed working. The new account identity model separates an immutable login handle from an editable display name. The Garage has been redesigned around coins, equipped cars, racing stats, and owned-car collection sections. Secure car equipping and the display-name schema migration are in place. The next major backend milestone is trusted race-result validation and coin rewards, followed by the Shop/crates and Leaderboards.


## 15. Race rewards and persistent stats — December 9, 2026 update

Implemented on `development` and deployed to the connected Supabase project:

- Added `race_sessions` to record server-issued race IDs, passage IDs/text, server start time, completion status, accepted timing, WPM, accuracy, and coin reward.
- Added `race_reward_settings` with configurable JSON reward tiers. Default speed rewards: 0+ WPM = 1 coin, 30+ = 2, 50+ = 3, 70+ = 4, 90+ = 5, 110+ = 6, 130+ = 7, 150+ = 8. Accuracy bonus: 95% = +1, 98% = +2, 99.5% = +3. Maximum reward is 12 coins per race; server WPM validation cap defaults to 250.
- Added `player_coin_transactions` as an audit ledger. Race rewards are logged with the race ID and resulting balance.
- Added server-only `submit_race_result` database function. It locks the race row, checks ownership/status, validates elapsed time and input-count bounds, calculates WPM/accuracy/reward, and updates the race row, wallet, coin ledger, and stats in one transaction.
- The completed-race status and row lock make repeated submissions idempotent: the same race ID returns the already-saved reward instead of paying twice.
- Added authenticated Edge Functions `start-race` and `submit-race`, both with JWT verification enabled. The server chooses the passage, creates the race session, verifies the signed-in user, and submits results through the service-only database function.
- Updated the race UI to start with the server-issued passage/session, submit completed races, show the actual saved coin reward, refresh the player's Supabase data, and offer a retry if saving fails. Race again is blocked until the result saves. Disqualified races are not counted.
- Race statistics now update `races_completed`, `total_chars` (all typed keystrokes including errors), `correct_chars`, `best_wpm`, `average_wpm`, and `last_race_at`.
- Bot opponents are local practice simulations, not real player accounts. The `wins` stat is intentionally not incremented from local bot outcomes; only future server-resolved multiplayer matches should count as official wins.
- Race sessions, reward settings, and coin transactions have RLS enabled and no direct player access. The browser cannot directly update wallet, stats, reward settings, or race records. Only the trusted server role can perform those writes.
- Reward settings are stored in the database so a future admin panel can adjust tiers without changing frontend code.
- The coin ledger supports future crate purchases, duplicate sales, and admin adjustments, but actual Shop spending is not yet connected because the Shop/catalog/prices have not been implemented.

### Important security limitation

The server controls the passage, session start time, WPM calculation, reward calculation, database writes, and one-time payout. However, the current browser client still submits the total keystroke count used for the accuracy calculation. This is validated within bounds, but a determined user who modifies the browser can still falsify that count. Do not describe the current practice race as fully cheat-proof. Stronger input-event verification and server-authoritative multiplayer validation remain future anti-cheat work.

### Current validation state

- Supabase tables and reward settings were verified present.
- RLS is enabled on race sessions and direct authenticated access to race sessions and the coin ledger is denied.
- Database privilege checks confirmed service-role access to the race backend tables and no authenticated-player SELECT access to race sessions or coin transactions.
- The submit RPC is executable by `service_role` and not by `authenticated`.
- Supabase Security Advisor no longer reports the new race/ledger tables as RLS-without-policy findings. Existing warnings remain for the intentionally callable secure car-equipping function and disabled leaked-password protection.
- GitHub Actions did not return a workflow run or commit status for the latest connector-created commits. Do not claim build/lint success until it is run in Codespaces or Actions.
- No real race has yet been submitted by the user, so the end-to-end UI-to-database reward path still needs live testing in the development preview.



### Race-save bug fix — December 9, 2026

The first live test successfully created a server race session, but the submit RPC rejected the result with `Race finished faster than the allowed limit.` Supabase Postgres logs confirmed this exact exception. Root cause: the minimum-duration formula converted seconds to milliseconds using 60,000 instead of 1,000, making the allowed minimum 60 times too long. Corrected the deployed `submit_race_result` function and `supabase/schema.sql` to use `*1000.0`. This is a server-side validation fix; it does not relax the configured maximum WPM or client-side result protections. Re-test a fresh race in the development preview after this correction.


## 16. Server-side speed zones and scaled passages — December 9, 2026 update

Implemented on `development`; the updated `start-race` Edge Function is deployed to Supabase (version 4, JWT verification enabled).

- The server now reads the player's most recent 10 completed race results from `race_sessions` and calculates the rolling WPM average. If fewer than 10 races exist, it averages the available completed races. A new player starts with a 45 WPM fallback.
- Browser localStorage race history no longer influences matchmaking or passage selection.
- Anti-sandbagging uses a server-calculated floor: matchmaking WPM cannot fall more than 40 WPM below the player's verified career-best WPM. The actual rolling average is still returned separately for display.
- The server assigns speed-zone labels:
  - 1–10 and 11–20 WPM.
  - 5-WPM brackets from 21–70.
  - 10-WPM brackets from 71–120.
  - 20-WPM brackets from 121–180.
  - 181–269 and 270+ WPM.
- The server targets a 25-second passage using `average WPM × 25 / 12` characters, selects randomly from the three closest available passage lengths, and returns the rolling average, matchmaking WPM, speed zone, passage length, and target duration to the client.
- Expanded the server passage bank to 37 varied passages, including short passages for low-speed brackets and longer passages for faster typists. Passage text is stored with the server-issued race session, so the submitted result is validated against the exact passage assigned.
- Added `matchmaking_wpm`, `speed_zone`, and `target_duration_ms` to `race_sessions`. The live migration was applied successfully.
- Increased the server WPM validation ceiling from 250 to 400 so the 270+ bracket is supported.
- The race UI now displays the speed zone and rolling matchmaking average, and local bot speeds are based on the server-returned matchmaking WPM across the full supported range.
- Updated the typing text scroll behavior so the active character remains in view as longer passages move through the typing area.
- Garage overview now shows **Average WPM** instead of **Best WPM**. Best WPM remains saved in the stats table for the future Stats page.

### Boundaries and remaining work

- These are server-calculated speed brackets and server-selected passages, but there is not yet real human matchmaking or synchronized multiplayer. Current opponents remain local practice bots.
- Bot opponents are simulations and do not create fake accounts or increment official wins.
- The current accuracy calculation still uses a client-submitted keystroke count with server-side bounds. WPM, passage, start time, speed zone, and rewards are server-controlled, but full input-event anti-cheat is not yet implemented.
- The 25-second duration is a target, not a guarantee: the available passage bank has discrete lengths, and passage selection chooses among the three closest options.
- The user should test several races in the development preview, especially after the first few completed races, to confirm the rolling average, speed-zone label, passage length, scrolling, and saved rewards behave as expected.
- GitHub Actions build/lint checks passed for commits through `478d96e`; the follow-up stable-ref cleanup commit `cc7d396` should be checked in Actions before claiming the latest head is fully validated.
- All work remains on `development`. `main` remains untouched.


### Validation follow-up

The first CI run after the rolling-average UI change passed the TypeScript/Vite build but ESLint flagged an assignment to `currentAverageWpmRef.current` during render. The latest code moves that ref update into a `useEffect` (`e8a49cd`). This is the corrective change; recheck the Actions workflow for that head before claiming the latest commit passes lint.


## 18. Development sprint — December 15, 2026

### Public leaderboards and clickable player profiles

Implemented on `development` and deployed to Supabase:

- Added the authenticated Edge Function `player-directory` (version 1, `verify_jwt=true`). It validates the signed-in Supabase user before serving directory requests.
- Added three leaderboard views: most completed races, average WPM, and top WPM. The backend ranks saved records from `player_stats`, then attaches the matching public account handle and display name.
- Added clickable leaderboard rows that open a public player profile. Profiles show the public display name and permanent handle, completed races, official wins, average WPM, best WPM, vehicle count, and equipped vehicle ID/name.
- The directory response deliberately omits email addresses, coin balances, raw user IDs, recovery information, and other private account fields. The service-role key remains only in the Edge Function environment.
- Added loading, empty, retry, network-error, Escape-to-close, and stale-request handling to the player directory UI.

The leaderboard is based on saved player statistics. Local CPU opponents are not counted as official player wins. This feature has passed the repository build and lint workflow, but it still needs a signed-in browser test with more than one account to verify the actual displayed rankings and public profiles end to end.

### Expanded server passage library

Implemented on `development` and deployed to Supabase:

- Expanded `start-race` from the existing passage bank with 15 new original long-form passages, bringing the server bank to 52 passages total.
- The new passages range from 576 to 850 characters. The upper-range passages are 807, 816, and 850 characters, covering the approximately 833-character target required for a 25-second race at 400 WPM.
- Raised the server's target passage-length ceiling from 700 to 850 characters. The target formula remains `WPM × 25 / 12`, bounded to the available 20–850 character range.
- The text scroll component already keeps the active typing position visible as longer passages move through the viewport.
- Deployed `start-race` as version 6 with JWT verification enabled. The server still chooses the passage and stores the exact text on the race session before the client starts typing.

### Validation and deployment record

- Latest checked implementation commit before this documentation update: `0e664bdd55ebbf0887ab4455e4dc071c82f53904`.
- GitHub Actions run `49607974429` completed successfully on `71e715c538abce12a42cea4ec935878054f43086`, and run `49608291935` completed successfully on the latest implementation commit `0e664bdd55ebbf0887ab4455e4dc071c82f53904`. Dependency installation, TypeScript/Vite build, and ESLint all passed on both commits. The final handoff-only documentation commit should also be allowed to complete its normal workflow.
- Supabase reported `player-directory` ACTIVE version 1 with `verify_jwt=true`, and `start-race` ACTIVE version 5 with `verify_jwt=true`.
- The Supabase project status endpoint reported `ACTIVE_HEALTHY`. However, connected database table/migration inspection failed with database password-authentication errors, while the separate security/performance/health issue checks reported their check status as unavailable because the project was hibernated. These management responses are inconsistent, so a fresh database advisor audit is not confirmed. No database migration, table change, or destructive SQL was attempted in this sprint.
- No signed-in browser end-to-end test was performed by the assistant. The new leaderboard/profile views, updated passage assignment, and longer-passage scrolling must be tested in the development preview by the user.

### Not implemented in this sprint

- The Shop/crate system is not yet live. Pack definitions, car catalog entries, prices, odds, drop tables, duplicate refund amounts, and seasonal return rules still need to be decided. No fake crates or made-up odds were added.
- No admin panel was added. Admin identity/permissions and safe server-side editing of reward/crate settings need to be designed and verified before exposing privileged controls.
- No real human multiplayer, friend lobbies, synchronized starts, or server-resolved match wins were added. The current race opponents remain clearly labeled local CPU simulations.
- Email verification and password recovery remain deferred as previously requested.
- Full input-event anti-cheat remains unfinished because accuracy still depends on a bounded client-submitted keystroke count. The server controls race timing, assigned passage, WPM calculation, reward settings, database writes, and duplicate-submission protection, but this does not make the entire local practice race cheat-proof.

### Latest sprint handoff

The development branch now includes the original account/Garage/race work, secure race rewards and statistics, server-assigned speed zones, the longer server passage bank, and the new public leaderboards/player profiles. The two active deployed functions added or changed in this sprint are `player-directory` v1 and `start-race` v5. `main` remains untouched.

### Additional reliability fixes — December 15, 2026

- Added a shared `getFunctionErrorMessage` helper that reads the JSON error response from Supabase Edge Functions when available. Race start, race submission, leaderboard loading, and player profile loading can now show useful backend messages instead of only a generic non-2xx error.
- Corrected the race-start error overlay so its retry button receives pointer input and is usable.
- Improved leaderboard network-error handling, stale profile request protection, keyboard dismissal, and dialog accessibility.
- The race hint now distinguishes the raw rolling WPM average from the anti-sandbag-adjusted matchmaking speed used to assign the player's speed zone.
- The follow-up implementation commits also passed the GitHub Actions build and lint workflow.

## 19. Admin-only Test Pack prototype — December 15, 2026

### Admin identity and visibility

- Added the existing permanent account handle `@enzo` to `public.admin_users` with the `admin` role. This is the existing account, not a newly created login.
- Added the authenticated `crate-admin` Edge Function. It is deployed as version 2 with JWT verification enabled. The function verifies the signed-in user, checks the server-side `admin_users` table, and only returns the admin catalog or permits catalog edits/grants to approved administrators.
- The navigation shows the Admin entry only after the signed-in user's admin check succeeds. The App route also renders the admin panel only when that server check confirms the current account.
- Ordinary authenticated clients cannot SELECT the admin table, pack table, item table, or test grant ledger. Those tables have RLS enabled, deny policies for client roles, and service-role-only table privileges.
- The `get_owned_car_details` action is deliberately narrower than the admin catalog: it returns metadata only for Test Pack cars already present in the current signed-in user's own Garage. It does not reveal the hidden pack to ordinary users.

### Test Pack catalog

The seeded pack is named **Test Pack**:
- Admin-only and test-only.
- Free, with `price_coins = 0` enforced by a database check.
- Six seeded vehicle records, each with a stable car ID, name, rarity, image URL, enabled flag, and sort order.

| Car ID | Display name | Initial rarity |
|---|---|---|
| `test_reverse_runner` | Rightlane | Common |
| `test_red_enzo` | Red Enzo | Uncommon |
| `test_yellow_w1` | Solar W1 | Rare |
| `test_aqua_gt` | Aurora GT | Epic |
| `test_bugatti_chiron` | Bugatti Chiron | Legendary |
| `test_golden_laferrari` | Golden LaFerrari | Diamond |

The image URLs are the exact external links supplied by the user. The admin UI includes a fallback symbol if one of those external images cannot load.

### Admin panel and Garage integration

- Added a responsive admin page with a Test Pack catalog, rarity-colored car cards, and a test inventory panel.
- Added rarity-specific color variables for Common, Uncommon, Rare, Epic, Legendary, Diamond, Admin, and Event-win-only.
- Admins can edit a Test Pack car's display name and rarity. The updated database metadata is fetched for cars already owned by the current user and displayed in the Garage, so edits are not limited to the admin preview.
- Added a polished vehicle reveal animation after a direct test grant.
- The **Add to Garage** action gives the exact selected car to the signed-in administrator's Garage. It does not spend coins, alter race rewards, or randomly select a different vehicle.
- Test grants are audited in `public.crate_test_grants`. Each request is idempotent using a per-user request ID. The UI retains the request ID after a network failure so a retry does not accidentally create a second grant.

### Economy / chance mechanics intentionally excluded from this prototype

- No random crate opening or randomized reward selection is enabled.
- No rarity odds, probability sliders, chance boosters, or randomized loot-box mechanics are enabled.
- No coins or other currency are spent or awarded by Test Pack actions.
- This first prototype is a deterministic admin vehicle catalog and inventory test tool. The database migration that initially created a temporary chance simulator was followed by a cleanup migration that dropped its opening table, odds column, and random-open RPC. The current schema contains only direct test grants.

### Backend and permission validation

- Database migration `20261215181920_admin_test_pack_prototype` created the admin and Test Pack catalog tables.
- Database migration `20261215182027_replace_test_open_with_deterministic_grants` removed the temporary randomized simulator and installed the deterministic grant ledger/RPC.
- Verified the existing `@enzo` account has one admin record, the Test Pack has six enabled vehicles, the pack price is zero, and the test-grant ledger has zero rows before the user begins testing.
- Verified RLS is enabled on all four new admin/catalog/grant tables.
- Verified `authenticated` cannot read the crate catalog or admin table and cannot execute `grant_admin_test_car`; `service_role` can execute the grant function.
- Ran a rollback-only grant smoke test against the selected Red Enzo record. The function returned the correct car ID, name, rarity, and image URL; the surrounding transaction was rolled back, so no car was added to the account during the smoke test.
- Deployed `crate-admin` version 2 with JWT verification enabled and verified its deployed file content exactly matches the GitHub `development` source.
- The latest implementation commit `648e258930cfbeec6594e69c33d7feb5eebe4f46` passed GitHub Actions run `49615408963`; dependency installation, TypeScript/Vite build, and ESLint all succeeded.

### PostgREST and Auth health investigation

- Supabase project status reports `ACTIVE_HEALTHY`.
- The sampled `postgrest_logs` window contained 49 entries and zero messages containing `error` or `fatal`. PostgREST logged a successful database connection and successful schema cache load.
- The sampled `auth_logs` window contained 41 entries and zero messages containing `error` or `fatal`. GoTrue logged successful migrations and startup.
- The health investigation did not find evidence of a current Auth or PostgREST outage. No service restart, JWT configuration change, database password change, or API key rotation was performed.
- Security Advisor still reports two pre-existing warnings: leaked-password protection is disabled, and the signed-in user role can call the ownership-checking `equip_player_car` SECURITY DEFINER function. These are separate from the new Test Pack tables/RPC; review them deliberately rather than changing authentication or car-equipping behavior during the crate prototype.

### User testing update

- The user confirmed that the Test Pack panel works, the vehicles grant to the Garage, and all vehicles can be equipped from the Garage.
- The remaining issue reported by the user was that the Race lanes still showed the starter sprite. The December 15 follow-up now passes the equipped car's catalog image into the player's race lane and the player's result row. A signed-in browser verification is still needed after the preview rebuild.


## 20. Equipped race vehicles, public Shop collections, and image editing — December 15, 2026

### Race scene vehicle synchronization

- The race lane previously used a hard-coded starter sprite. The player's racer now reads the equipped player_cars row and chooses the current catalog image URL, with the static car catalog and starter sprite as fallbacks.
- The player row in Race Results uses the same equipped vehicle image. Bot cars continue to use the existing starter sprite and bot tint treatments.
- AuthContext now loads catalog name, rarity, image URL, and Shop resale value for the current user's own vehicles acquired through either test_pack or shop.

### Admin image editor

- The Test Pack vehicle editor now includes a direct image URL field, HTTPS validation, and an image preview.
- The authenticated crate-admin Edge Function validates that the image URL is valid HTTPS and stores it in crate_items.image_url.
- Garage, Race, Shop, and owned collection metadata reuse the same central catalog image, so changing it updates the places where that vehicle is displayed after player data refreshes.

### Shop collections

- Added a public authenticated Shop page with three curated collections: **Street Series**, **Velocity Series**, and **Apex Series**.
- The Shop currently lists six prototype cars across those collections:
  - Street Series: Rightlane (25 coins), Red Enzo (50 coins).
  - Velocity Series: Solar W1 (100 coins), Aurora GT (200 coins).
  - Apex Series: Bugatti Chiron (400 coins), Golden LaFerrari (800 coins).
- Each collection card previews a themed crate. Selecting it displays the exact vehicles, rarity labels, images, and prices. The player selects a specific vehicle; there is no random drop or surprise reward.
- Shop purchase actions run server-side. The RPC verifies the listing is still active, locks the coin wallet, verifies the available balance, deducts the exact price, inserts the owned vehicle, records the purchase, and writes a coin transaction. Requests use per-user idempotency IDs to prevent accidental duplicate purchases from retries.
- Shop purchases can be repeated, so a player may own extra copies. The Garage displays a **Sell extra copy** action only for un-equipped duplicate copies whose acquisition source is shop.
- Selling a Shop duplicate grants a fixed 20% refund: 5, 10, 20, 40, 80, or 160 coins for the six current vehicles. The backend checks ownership, confirms the vehicle is not equipped, requires at least two copies, requires the sold row to have acquisition source shop, and records the sale. Free Test Pack grants and starter cars cannot be sold.
- The public Shop catalog, purchase ledger, and sale ledger have RLS enabled; direct access from anon/authenticated client roles is revoked. The client calls an authenticated Edge Function which verifies the JWT and uses server-only RPCs.

### Database and Edge Function changes

- Added shop_crate_packs, shop_crate_items, shop_purchases, and shop_sales.
- Added purchase_shop_car(uuid,text,uuid) and sell_duplicate_shop_car(uuid,uuid,uuid) RPCs with execution limited to service_role.
- Applied migrations 20261215195922_shop_crates_and_duplicate_sales and 20261215200402_guard_test_pack_duplicate_sales.
- Extended crate-admin with get_shop_catalog, buy_car, and sell_duplicate actions; deployed version 4 with JWT verification enabled. It also returns only the current user's own catalog metadata to signed-in users.
- Verified the database currently has 3 enabled Shop collections and 6 enabled car listings, RLS is enabled on all 4 Shop tables, both RPCs are callable by service_role and not callable by authenticated, and the purchase/sale ledgers are empty at the time of verification.
- No actual coins were spent or refunded while implementing or smoke-testing the Shop.

## 21. Single Test Crate, leaderboard vehicles, public garage collections, and no vehicle resale — December 15, 2026

This section supersedes the three-collection and duplicate-sale details in section 20.

### One public Test Crate

- Consolidated the public Shop into one active collection named **Test Crate**. The old Street Series, Velocity Series, and Apex Series pack records were removed after all six listings were moved to the single pack.
- The six current prototype vehicles remain available with the existing fixed prices: Rightlane 25, Red Enzo 50, Solar W1 100, Aurora GT 200, Bugatti Chiron 400, and Golden LaFerrari 800 coins.
- The player sees the complete contents and each exact fixed price before buying. The player chooses a specific vehicle and the server grants that exact car after checking the signed-in user's coin balance.
- Admins can now change which existing catalog cars appear in the Test Crate (enabled/hidden) and adjust each fixed price from the Admin panel. Prices are validated server-side as whole coin amounts from 1 to 10,000.
- The crate is not a randomized reward system. The Admin panel does not include pull-probability settings or forced random outcomes. Instead, the **Preview opening** action lets the admin pick a particular vehicle and inspect its visual reveal without spending coins, changing inventory, or granting a car.
- Public purchase reveal animations are rarity-scaled: higher rarity tiers have longer and more elaborate effects. The admin preview uses the same rarity tiering.

### Vehicle resale fully removed

- The Garage no longer displays vehicle sale controls.
- Removed public.sell_duplicate_shop_car, public.shop_sales, and shop_crate_items.sell_value_coins.
- Removed the duplicate_sale transaction type from the player_coin_transactions allowed transaction types.
- Removed the sell_duplicate action from crate-admin. No car can be sold back through the current application backend.
- The prior sale ledger was empty and there were zero historical duplicate_sale coin transactions when these removals were applied.

### Leaderboards and public player profiles

- Leaderboard rows now include the currently equipped vehicle image alongside the player's display name.
- The signed-in public profile lookup now returns the player's complete owned-vehicle collection with display name, rarity, image URL, collection label, and equipped status.
- Clicking a leaderboard player opens a larger profile view with the equipped vehicle displayed prominently, player stats, and a collection grid sorted Common-to-rarest. Each card shows the vehicle image, rarity, collection, and Equipped label where applicable.
- The player-directory Edge Function remains authenticated with JWT verification enabled; it returns only the requested public profile fields and public vehicle catalog metadata.

### Admin panel and backend security

- Admin Vehicle catalog editing retains display name, rarity, and HTTPS image URL editing.
- Added the Public Shop Contents area to the Admin panel. It lists all current Test Crate vehicle options and lets an admin toggle whether a car is included and change its fixed coin price.
- crate-admin version 5 is deployed with JWT verification enabled. It adds the authenticated update_shop_item admin action, and keeps catalog updates/grants behind the server-side administrator check.
- player-directory version 2 is deployed with JWT verification enabled to supply equipped-car images and complete public collections.
- The Shop tables retain RLS and client roles cannot directly read or alter the catalog or purchase ledger. Purchases continue through the authenticated Edge Function and service-role-only purchase_shop_car database function.
- Applied migration 20261215201951_single_test_crate_no_vehicle_sales and 20261215202431_remove_vehicle_sale_transaction_type.
- Verified that the database has exactly one enabled Shop pack (test-crate) and six enabled car listings; the old sale table and sale RPC no longer exist.
- Verified the security advisor still shows the same two previously known warnings unrelated to these Shop/profile changes: equip_player_car is an ownership-checking SECURITY DEFINER function callable by authenticated users, and leaked-password protection is disabled. No auth or race configuration was changed.
- A purchase smoke test initially created one 25-coin Test Crate purchase because the SQL execution tool did not preserve the requested transaction rollback across statements. The exact purchase row, coin transaction, and newly added Garage instance were then removed, and 25 coins were restored. Verified the wallet returned to its pre-test balance of 29 coins, the Garage returned to its pre-test vehicles, and the purchase and duplicate-sale transaction counts are zero. No test purchase remains.


## 22. Corrected Shop direction, restored collections, and resale — December 15, 2026

This section supersedes section 21's single-Test-Crate and no-resale decisions. The earlier interpretation was incorrect: the public Shop is intended to keep distinct collections, and extra Shop-owned duplicates should be sellable.

### Public collections and inventory identity

- Restored the three public collections: **Street Series**, **Velocity Series**, and **Apex Series**.
- The six existing listings are back in their original collections: Rightlane and Red Enzo in Street Series; Solar W1 and Aurora GT in Velocity Series; Bugatti Chiron and Golden LaFerrari in Apex Series.
- Removed the database uniqueness restriction on `shop_crate_items.car_id`. A single vehicle can have separate listing IDs in more than one pack. Each listing keeps its own price and resale value.
- The Shop screen is back to separate collection cards and collection contents. Players can see the exact cars, rarity, prices, and duplicate resale values before choosing a specific vehicle.
- The Shop still uses direct selection rather than a paid random reward roll. Randomized paid pulls and rarity odds are not enabled.

### Duplicate resale restored

- Restored the Garage's **Sell extra copy** action for Shop-acquired vehicles only.
- The equipped vehicle cannot be sold; a player must own at least two copies of that car; and free Test Pack grants and the starter vehicle cannot be sold.
- The refund comes from the exact Shop listing that granted that particular owned-car instance, not from an arbitrary listing with the same car ID. Current refund values remain 5, 10, 20, 40, 80, and 160 coins for the six prototype listings.
- Sale requests are authenticated, idempotent, and processed through the service-role-only database function. The sale ledger and coin transaction record are restored.

### Rightlane pack-label correction

- The same car ID may exist as separate owned instances from different acquisition sources. The Garage now loads metadata by the unique `player_cars.id`, rather than collapsing every instance into one `car_id` map entry.
- The Test Pack Rightlane remains labeled **Test Pack**; the purchased Shop Rightlane is labeled **Street Series** based on its original Shop purchase record.
- Public player profiles use the same per-instance Shop purchase mapping when displaying collection labels.

### Backend and validation

- Applied migration `restore_shop_packs_and_duplicate_resale`.
- Restored `shop_sales`, `sell_duplicate_shop_car(uuid,uuid,uuid)`, the `duplicate_sale` coin transaction type, and `shop_crate_items.sell_value_coins`.
- Re-enabled `crate-admin` actions for per-instance owned metadata and duplicate sale, while retaining JWT verification and service-role-only RPC execution.
- The sale function was not tested by mutating the player's wallet or inventory.
