# Supabase setup for Diamond Type

1. In Supabase Dashboard, open **SQL Editor**.
2. Open `schema.sql` from this folder in GitHub, copy its contents, paste into a new SQL query, and run it.
3. In **Authentication → Providers → Email**, disable email confirmations for this username-only prototype. The app uses a private synthetic email address for Supabase's email/password provider; players never see it. Because that address cannot receive mail, email confirmation must be off.
4. In Cloudflare Workers → diamond-type → Settings → Builds → Previews Base → Build configuration → Variables and secrets, set:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
5. Trigger a new commit on `development` so Cloudflare rebuilds the preview with those variables.

## Current prototype limitations

- Username/password sign-up and sign-in use Supabase Auth with a synthetic internal email address.
- Optional recovery email is saved to the player's profile, but password recovery delivery is **not implemented yet**. Do not promise players they can recover accounts by email until a trusted server-side recovery flow is added.
- Username changes are intentionally not enabled yet. Changing the synthetic login identifier safely requires a server-side operation.
- Never add a Supabase service-role or secret key to Vite variables, browser code, or GitHub.
