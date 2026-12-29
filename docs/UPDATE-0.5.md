# Hexxan tabletop alpha 0.5 — Ink & Ivory

## Upgrade your existing Cloudflare deployment
This is a full replacement project ZIP, not a new account or Worker.

1. Download and extract the ZIP into a new clean folder. Do not upload the ZIP itself.
2. Open the **existing** GitHub repository connected to your Hexxan Worker (same branch, normally main). Choose Add file → Upload files.
3. Drag the extracted **contents** into the upload area (public, src, tests, docs, package.json, wrangler.jsonc, README.md, .gitignore and .dev.vars.example if accepted). Preserve all folders. In particular, include public/assets/fonts, public/assets/seed-cards, public/fonts.css and public/visual.css.
4. Commit to main. Cloudflare should automatically deploy if Workers Builds is connected to that branch. Check Workers & Pages → hexxan-tabletop → Deployments/Builds and wait for success.
5. Open the same existing URL. Hard refresh (Ctrl+F5 on Windows) if necessary.
6. Sign in with your existing account. Do not register another admin or reset the secret.

If automatic deployment is not enabled, open CMD inside the new extracted folder, run npm install, then npx wrangler login if needed, then npm run deploy. The existing worker name, Durable Object bindings, storage names, and migration are unchanged. Deployment should retain existing accounts, decks, catalog, rooms, and the ADMIN_SETUP_KEY. Do not delete the Worker or Durable Objects. The ZIP does not contain any secret.

Never upload node_modules, .wrangler, .dev.vars or .env.

## Visual changes
- Text-only HEXXAN wordmark, monochrome manga-inspired layout, original card and board artwork.
- Self-hosted Cormorant Garamond, Barlow Condensed and IBM Plex Sans (licenses at public/assets/fonts).
- Unit titles fit the supplied header; long names wrap to two lines. Separate cost, rank, critical, and Link labels. Numeric stats are centered in the bottom wells. Link arrows are drawn as geometry rather than relying on installed fonts.
- Distinct Soul, Spell, Commander, Incarnated Warlord and Sealed Ritual layouts. No corner gems on the custom Soul/Spell frame. Sealed patterns show Vessel/Witness positions. Effects are separated by bold inline capsules and fitted to the available text area; overlong effects warn and block publishing (PNG export can be overridden deliberately).
- The Art & Layout tab retains independent layer and text controls. Reset all layer positions uses the new layout. Imported 0.4 faces migrate old default offsets where unchanged; non-default offsets remain intact. JSON schema remains 0.3 for compatibility.
- Deck Builder and Databank previews can be clicked to inspect effect text and switch Commander forms. Unchanged starter cards without a published render use new 0.5 generated placeholder faces. Existing flattened uploaded card images stay as published until edited and republished.
- Duel views now include labeled rows, clearer stats, camera selection, Soul fragment indicators, card arrival, form-change, rotation/flip and Soul fracture feedback. Perspective mode uses separate foreground art, if supplied; this is a CSS perspective, not true 3D models. Reduced-motion preference disables animation.

## Important limits
Rules, deck legality, account management and manual/assisted game logic remain the same. No storage migration or rule balance changes. Existing published renders are not automatically regenerated. A flattened image does not contain editable artwork layers; when editing such cards, upload the original separate foreground and background files before republishing if you want to retain the illustration. The editor warns before replacing a flattened-only render. Existing card exports can be backed up using Export library/Card JSON.

The sample card images with no uploaded artwork intentionally use neutral symbols. Bring your own illustrations to make them final.

## Validation
Backend integration tests and JavaScript syntax checks passed. The canvas renderer was exercised with all starter placeholder cards and the supplied unit frame, Commander forms, Soul, Spell and Ritual cards, plus a long name, maximum numeric stats and all eight Link directions. A local headless browser could not launch in the build environment; desktop/mobile browser layout and two-player visual interaction should be verified after deployment.
