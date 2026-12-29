# HEXXAN 0.6 — Resonance (Phase 2, combat presentation)

## Update the existing site
This is a full project release, compatible with the 0.5 Worker and data.

1. Extract the ZIP to a new folder. Upload its **contents**, not the ZIP, to the existing GitHub repository and main branch.
2. Keep the structure of public, src, docs and tests. Include public/combat.css, public/battle.js, public/duel-fx.js and public/assets/sfx.
3. Commit, wait for the connected Cloudflare Workers build/deploy to finish, then refresh with Ctrl+F5.
4. Sign in with your existing account. The same worker and Durable Object class names, storage keys and migration v1 are retained. Do not delete the Worker or reset your administrator secret.
5. For manual deployments: use CMD in the extracted folder, run npm install, then npm run deploy. Never upload node_modules, .wrangler, .dev.vars or .env.

## Profile pictures
Profile → Choose image → Save changes. PNG, JPEG or WebP, up to 12 MB input. Browser centre-crops and compresses the image to 256 × 256, maximum 90 KB encoded image. The asset is identified by a random user ID/version and is shown alongside the user's name and in duel rooms. Profile pictures are visible to other players in rooms; the image URL can be shared. Remove picture → Save changes deletes the current server copy. Existing accounts without avatars get initial-letter portraits. Profiles update in existing rooms on reconnect or the player's next state request.

## How to fight
The simulator is still a manual tabletop. You may use the following guidance and presentation in both manual and assisted rooms.
- Select your face-up field Unit/Sealed Unit or Incarnated Warlord.
- Choose Attack / Link attack in Card Controls. Select a target; standard lane targets are suggested. Select an optional supporter; existing printed Links are shown first. The modal displays attack Power and defender Power/Soul Ward before Guard and effects.
- Click Declare attack. Both players receive the same slide animation and, for support, a Link flash.
- Resolve responses, costs, and outcomes according to the rulebook. Select Confirm hit or Guarded to broadcast the appropriate effect. These presentation actions **do not** exhaust cards, change stats, destroy a card, or cause Soul loss. Use existing tabletop controls to apply the actual outcome (rotate, move, Fracture 1/2, etc.).
- You can override lane or Link recommendations for card effects/agreed exceptions. No new hard gameplay rules are enforced.
- The Battle guide summarizes formation, attack, Soul and Incarnation rules. Soul Ward uses 1500/2000/2500/3000 at ranks I/II/III/IV.

## Presentation
- Formation lines show friendly adjacent units with at least one directional Link port. Mirrored player-B coordinates are handled explicitly; there is no automatic Power bonus. Formation changes trigger a Link flash. Back/front/breach adjacency follows the 0.3 rulebook.
- Summon (arrival and expanding circles), maneuver, Incarnation, flip, attack slide, hit flash, guard effect, card departure and Soul fracture feedback. New visual events are versioned and kept in a bounded queue. New room clients do not replay old events. The last attack announcement is shared by the room. Standard polling means remote animations appear with network/polling delay.
- Sound on/off, volume, motion reduction and persistent Link line toggle. Sound requires a first click/tap due to browser audio autoplay controls. Local settings are remembered. System reduced motion is respected.
- Original generated short sound cues, sliced and gain-adjusted into seven MP3 assets (summon, link, attack, impact, fracture, incarnate, card). No background music. Asset source and continuation files are not included in the repository.

## Limits / verification
The 0.3 game rules, deck validation, balancing formulas, and assisted command engine are unchanged. This release adds playtest guidance and presentation, not automated combat adjudication or a new ruleset. Six automated test cases cover deck legality, account/admin and room permissions, avatar persistence/removal and validation, mirrored adjacency, lane suggestions, and synchronized battle cues without hidden-card leaks or changes to combat state. JS syntax and generated HTML smoke tests passed. All seven MP3 cues decode; the sound bank was checked using cue timing and levels, but auditory playback and the full two-player browser animation timing could not be visually/audibly verified in this environment. Verify both camera modes and sound volume after deployment.
