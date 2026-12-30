# HEXXAN 0.8.2 — Playmat & Commander Hotfix

## Upgrade your existing GitHub repository
1. Download and extract this ZIP.
2. Upload the contents to the root of your existing repository, replacing matching files. The archive contains the full project; do not nest it in a new directory. At the root you should see public/, src/, docs/, tests/, package.json and wrangler.jsonc.
3. Commit and allow the existing Cloudflare Git integration to deploy to Production. If deploying manually, use npm install then npm run deploy.
4. Keep your existing Worker, Durable Objects, bindings and ADMIN_SETUP_KEY. Do not delete your database or recreate the Worker.
5. Visit https://hexxan-tabletop.mjjuarez06.workers.dev/api/version — it should report build 0.8.2 and duelProtocol 3. If not, the new Worker is not serving production.
6. Hard refresh the website with Ctrl+F5, then start a new Automatic Solo or multiplayer room. Old manual rooms cannot be converted into automatic rooms.

## Verify the change
- Both opening-hand choices should be accepted. Select cards to replace or use Keep hand. In solo, control moves to the other player to confirm their opening hand.
- Each player HUD shows their selected Commander's art, changing to the Incarnated face when the corresponding card transforms, if face artwork is available.
- Drop targets use coordinates measured on the supplied 1728×2048 playmat, including both mana positions per side, Soul, Commander, Sealed, grave, banished and shared breach. Perspective and top-down share one coordinate system. The mat is gently widened on desktop while the card faces retain their proportions.
- The six visible Soul cards remain in their Soul area. Fractured Souls remain a separate pile inside the visual Soul section.
- Existing user and deck data are not migrated or reset.

Run npm test for local Worker and geometry tests. Full live Cloudflare deployment and interactive browser visual checks must be verified after deployment.
