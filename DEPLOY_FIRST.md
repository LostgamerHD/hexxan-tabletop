# HEXXAN 0.11.4 — clean repository replacement

This package uses the original Cloudflare Workers layout. No dist folder is needed.
Do not upload this ZIP itself or flatten the directories. Preserve the existing
Cloudflare Worker named hexxan-tabletop, its Durable Objects and ADMIN_SETUP_KEY.

## Replace the GitHub project safely

1. Download this ZIP and extract it to a new folder. The extracted root must contain
   package.json, wrangler.jsonc, public/, src/, tests/, scripts/ and docs/.
2. Clone your existing GitHub repository with GitHub Desktop or Git. Back up
   your existing repository first (e.g. create a local backup branch).
3. In the clone, remove old project files/folders, but NEVER remove the .git
   directory. Preserve the existing LICENSE file in the clone (the original 0.7 archive did not include it). Keep any unrelated custom/private local files in a separate backup.
4. Copy the complete extracted contents into the clone, including .gitignore and
   .dev.vars.example. Do not copy the parent folder or a ZIP into the clone.
5. In a terminal at the clone's root run:
   npm install
   npm run build
   npm test
6. Commit ALL changes, including deleted stale root files and package-lock.json
   produced by npm install, then push to main. Use GitHub Desktop to preserve
   directory paths; do not select search results or individual files recursively.
7. Make sure Cloudflare is connected to that repository and production branch main.
   Trigger a new build from the new commit instead of retrying an older one.

## Cloudflare Workers build settings

- Root directory: repository root
- Build command: leave blank
- Deploy command: npm run deploy
- Worker name: hexxan-tabletop
- Asset directory: ./public (already set in wrangler.jsonc)

The deploy script runs release validation before invoking Wrangler. Look for
HEXXAN 0.11.4 RELEASE VERIFIED and Wrangler reading /opt/buildhome/repo/public.
The deployed commit must match the new commit in GitHub.

Alternative: from the clone, after npm install and npm test, run
npx wrangler login
npm run deploy

Only deploy from the account that owns the existing Worker. Do not create a new
Worker, change the name or migration tag, delete bindings, or reset the secret.
After deployment, refresh the site and check the footer for 0.11.4. Solo practice is
under Duel Rooms after signing in and saving a legal deck.

The release checker and tests run locally without Wrangler or Cloudflare access.
Live deployment and existing account data are not modified by the checker.

This update revises Automatic combat and recharge rules. Start a fresh duel after deployment; existing profiles, decks, audio settings, and Cloudflare bindings are preserved. No new binding is needed.

Multiplayer testing: use two independent browser sessions (normal window + private window, two browser profiles or two devices). Normal tabs of one profile share the same login cookie. Create an Automatic room on the first account and join its exact code from the other account. The connection badge should show 2/2 players. If either account was previously signed in in another normal tab, open an isolated private window instead.
