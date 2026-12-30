# HEXXAN — The Barrier, 0.10.5: Ritual Interface & Typography

**Current release:** [0.10.5 update notes](docs/UPDATE-0.10.5.md). For player rules, see [the in-game rulebook](public/rulebook.html). Earlier release notes below are historical.

**Updating from 0.8.1? Read [docs/UPDATE-0.8.2.md](docs/UPDATE-0.8.2.md).** Deploy both the frontend and Worker together.

**Updating from 0.8? Read [docs/UPDATE-0.8.1.md](docs/UPDATE-0.8.1.md).** This release is a client-side sizing and layout correction; your server data and rules are unchanged.

**Updating from 0.7? Read [docs/UPDATE-0.8.md](docs/UPDATE-0.8.md) first.** Includes the new automatic starter playtest and redesigned manual arena.

**Updating from 0.6? Start with [docs/UPDATE-0.7.md](docs/UPDATE-0.7.md).** The existing Worker, Durable Objects and secret stay unchanged.

**Updating from 0.5? Start with [docs/UPDATE-0.6.md](docs/UPDATE-0.6.md).** Use your existing repository and Worker.

**Already deployed v0.4? Follow [docs/UPDATE-0.5.md](docs/UPDATE-0.5.md) first. Do not create a new Worker or reset your administrator secret.** The original installation guide below is for a fresh deployment.

A GitHub-ready Cloudflare Workers project. This is a private-room manual/assisted tabletop and automatic starter playtest, not a fully automated competitive game. The current player-facing rules are in public/rulebook.html; docs/RULEBOOK.md is historical.

## What is included

- Monochrome portal, registration/sign-in, basic profile display name/bio, saved decks and private two-player room codes.
- Administrator-only shared card databank and Card Atelier. The custom Spell/Soul frame corner gems have been removed. Edit/upload independent art layers, adjust placement/typography, design both Commander faces, preview/export PNG and publish directly to the shared catalog.
- Deck validation at room entry: 50 Main Cards, maximum 4 copies, up to 7 distinct Sealed cards, 6 distinct ordered Soul cards, one Commander, affinity compatibility. Invalid drafts may be saved but cannot enter rooms.
- Plain-text import/export with exact card names including 1x Dragon of Damnation; section headers preserve Soul order. A provisional alpha starter is available in Deck Builder.
- Persistent two-player manual tabletop: private hands/decks, draw, shuffle, inspect/search/reorder own deck, move, rotate, flip, stats, mana/rank, phase, ready cards, ordered Soul fracture, concede, reconnect via code. Manual mode deliberately leaves effect timing, turn legality, opponent actions, win conditions, guarding, Link/ritual/Incarnation costs and other game restrictions to the players.
- Two camera modes sharing the same board state and your playmat: top-down and CSS perspective with separately uploaded character art displayed upright above field cards and floating stats. No external 3D models or Three.js dependency. Cards without separate art show the card only.
- Script package export/import, safe approved data commands, assisted effects on manually selecting a card/target. No arbitrary JavaScript execution. Unsupported effects are manual.
- Durable Objects with SQLite-backed storage for accounts/catalog/decks/assets and separate per-room match state. No D1/R2 provisioning is required in this alpha. State synchronizes through authenticated 1.3-second polling, not WebSockets yet.

## 1. Local setup (Windows, PowerShell)

Install an active Node.js LTS release and Git from their official websites. Extract this ZIP into a new folder. Open PowerShell in that folder (where wrangler.jsonc and package.json live).

    npm install
    npm test
    Copy-Item .dev.vars.example .dev.vars
    notepad .dev.vars

Replace the example ADMIN_SETUP_KEY in .dev.vars with a long random secret you control. Do not commit .dev.vars. Then:

    npm run dev

Open the local address displayed by Wrangler (typically http://localhost:8787). Register via Become a Warlock. Expand Administrator setup, enter the same setup key, and register your first admin account. Other players register normally without it. Only one administrator is bootstrapped; the setup key cannot create a second admin later.

Local Wrangler data is separate from production data. Register another admin in production once deployed.

## 2. Upload to GitHub

Create a new private repository named hexxan-tabletop. Don't initialize the repository with conflicting starter files if using the CLI.

From the extracted folder:

    git init
    git add .
    git commit -m "Hexxan tabletop alpha 0.5"
    git branch -M main
    git remote add origin https://github.com/YOUR_USERNAME/hexxan-tabletop.git
    git push -u origin main

Replace YOUR_USERNAME. Or upload all extracted files/directories through the GitHub web interface, preserving the root directories. Keep .dev.vars, node_modules and .wrangler out of the repository.

## 3. Deploy the site on Cloudflare Workers

Option A — deploy first from your terminal (recommended):

    npx wrangler login
    npm run deploy
    npx wrangler secret put ADMIN_SETUP_KEY

Wrangler prompts for the secret. Use a new strong production setup secret. Store it privately. Use the workers.dev address printed after deployment.

Option B — deploy through GitHub integration:

1. In Cloudflare dashboard, open Workers & Pages → Create application → GitHub.
2. Connect your GitHub account and authorize the selected private repository.
3. Choose hexxan-tabletop and the main branch. Project/Worker name must match wrangler.jsonc (hexxan-tabletop).
4. Root directory: repository root. Build command: leave blank. Deploy command: npx wrangler deploy. Wrangler reads the static assets and Durable Object migration settings from the included config.
5. Save/Deploy. Under the deployed Worker's Settings → Variables and Secrets, add ADMIN_SETUP_KEY as an encrypted Secret, not a plain text variable.
6. Visit the Worker URL. Register the first admin using the setup key.

If you deployed with option A first, you can then connect the existing Worker to GitHub from Settings → Builds → Connect. Future main-branch pushes deploy automatically.

**Use Cloudflare Workers, not a Pages-only static project.** The Worker API and Durable Objects are necessary for authentication, storage and match rooms. No manually created D1 database, R2 bucket or SQL migration is required. The first deployment provisions both classes using the new_sqlite_classes migration. Keep the existing migration tag and class names during future updates; do not casually reset them or create a new Worker if you want to retain stored data.

Official documentation:
- https://developers.cloudflare.com/workers/ci-cd/builds/
- https://developers.cloudflare.com/workers/ci-cd/builds/git-integration/
- https://developers.cloudflare.com/workers/static-assets/binding/
- https://developers.cloudflare.com/durable-objects/reference/durable-objects-migrations/
- https://developers.cloudflare.com/workers/configuration/secrets/

## 4. Try an online match

1. Open the production URL on two separate browsers or use one ordinary window and one private window.
2. Register two distinct player accounts (or use admin + player).
3. Each opens Deck Builder → Load alpha starter → Save deck. Valid deck status must show.
4. Player 1 opens Duels, chooses saved deck, manual or assisted mode, creates a room. Send the displayed 10-character code to player 2.
5. Player 2 opens Duels, chooses own deck, pastes code, joins.
6. Select a card then click a free board slot, or drag an owned card onto a slot. Use Card controls to rotate/flip/move to hand, grave, banished, Mana, Soul, Sealed or deck. Own deck inspection is manual, not a forced rule.
7. Click Perspective or Top-down independently on each device. Foreground images appear on the board when the card has separately uploaded artwork.
8. The next-phase control is held by the current active player. Other actions stay manually controlled. Players handle costs, temporary effects, defending, opponent's card removal, ritual checks, Soul loss and win conditions. Concede when defeated. Warlord transformation is manual: place Commander into your Arena then flip; to revert, return it to Commander Zone. Apply Soul recoil yourself.
9. Reconnect using the previous code in the Duels page. The room allows only its two registered participants after it fills.

## 5. Card editing and script workflow

Sign in as the admin. Open Administrator. The databank shows published cards and revision numbers; archive unwanted cards (archived cards are excluded from new rooms). Open Card Atelier or Edit on an existing record. Use CARD, ART & LAYOUT, EFFECTS and RULES tabs. Upload separate background and foreground images. The foreground should be a transparent PNG or WebP to float nicely above the card. Compress each online image below 3 MB. The editor exports individual 1024 x 1536 PNGs and v0.3 JSON; the database uses compact WebP render snapshots. Click Publish to databank to publish the card and both Commander faces, including images. Refresh the administrator databank afterwards.

A draft imported from the older standalone studio may be opened using Import JSON in Atelier. Publish desired records individually. The current local library is independent of the shared server catalog until publication. Keep the exported JSON as a backup of art/layout/printed effect definitions.

Administrator → Export script package produces a JSON containing card IDs, revisions, text, stats and structured effects, without embedding large artwork. Send that file for script creation or edit an individual card's Scripts dialog. Import script package attaches approved commands to matching card ID/revision/effect indices. Do not add arbitrary JS; untrusted scripts must never be evaluated in the multiplayer service. In Assisted room mode, choose a card and its supported ability, then select an owned target if needed. Players remain responsible for conditions, costs other than supported Pay mana, targets, timing and duration. No automated triggered passives yet.

See docs/SCRIPTING.md for the safe format and docs/DECK_EXAMPLE.txt for a starter export.

## Alpha verification & limitations

npm test uses a local in-memory Durable Object storage harness. It covers accounts, server-side admin rejection, card publication, deck validation, room creation/join, hidden hand isolation, hidden field card identities, version conflict and synchronized draw/movement, Soul fracture and login. JavaScript syntax checked. Actual Cloudflare deployment, full browser visual QA and remote multi-device latency were not tested in the authoring environment. Test on a private deployment before inviting a large community.

Do not expose the site as production-ready. Account recovery/email verification, persistent player bans, account management, invite-only registration, asset garbage collection, room expiration, and broader load/security testing are future work. This alpha stores assets in the Hub and room snapshots in separate Durable Objects; storage and frequent polls can consume Cloudflare quotas. Review your usage before opening to the public. Persisted sessions expire after 7 days; stale session/rate-limit records and archived asset revisions are not yet purged. Rooms are private by code and require a valid authenticated deck, but no chat, ranked matchmaking or spectators yet. All art supplied by the designer remains in the project; the example Vanguard / Duel Links references are not used in the UI.

To update the site: commit and push changes to the connected repository. Keep the database IDs, Durable Object class names, and migration history. Export important card/deck data before making breaking changes.
