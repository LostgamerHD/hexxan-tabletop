# HEXXAN 0.7 — Covenant of the Hollow

## Existing installation (GitHub + Cloudflare)
1. Download and extract the ZIP on your PC. Do not upload the ZIP itself.
2. Open your existing hexxan-tabletop GitHub repository, preferably in GitHub Desktop. Copy the extracted contents into its working directory (the same level as package.json and wrangler.jsonc). Replace matching files, retain unrelated custom files. Use GitHub Desktop or Git rather than a browser upload, which may flatten directories. For a clean replacement, follow [DEPLOY_FIRST.md](../DEPLOY_FIRST.md).
3. Commit and push to the branch Cloudflare already deploys from.
4. In Cloudflare, check that the existing Worker deployment succeeds. If your deployment is manual, run `npm install`, `npm test`, then `npm run deploy` in the repository after logging in with Wrangler.
5. Refresh the site (Ctrl+F5). Sign in and open Deck Builder or Duel Rooms. A starter named Covenant of the Hollow is automatically saved once per account if there is a free deck slot. Existing decks, accounts, catalog cards and room storage are not reset.

Do not create a new Worker, delete Durable Objects, change the migration tag, or reset ADMIN_SETUP_KEY. Do not upload node_modules, .wrangler, .dev.vars, or .git. The example .dev.vars.example is not a real secret. An existing account with 50 saved decks must free a slot first. If you delete the gifted deck you can recreate it with the Starter button and save it.

## Starter design
21 unique cards, 22 faces: 11 Units, 2 Spells, 6 Soul fragments, 1 Commander with paired Warlord, and 1 Sealed Ritual. The legal list (50 Main cards, 6 distinct ordered Soul, 1 Sealed, 1 Commander) is in COVENANT-STARTER.txt.

The game plan is to establish cheap Demonic units, build physical Links, then use positioning, temporary Power and removal to open lanes. Preserve Soul spells for flexibility. Incarnate Serph at Rank III when two Demonic units are linked and a front slot is open. Varuna strengthens linked allies but risks recoil upon defeat. The sealed ritual consumes the center Rank II+ Vessel with two Demonic witnesses.

All card values are provisional playtest values, not competitively balanced. Art is supplied by the user; confirm rights before a publicly distributed release. Image files are optimized WebP, with original distinct illustrations retained. A few symbols are reused across spells and Soul fragments.

## Solo mode
- Open Duel Rooms > Solo practice, choose a legal saved deck for each seat (same deck is fine), then choose Manual or Assisted.
- Start solo practice. Each seat has a separate shuffled deck, hand, field, Soul and commander.
- Use Switch to seat A/B to change control and perspective. The other hand remains hidden until you switch. You may switch at any phase, including to handle responses.
- Only the active seat can advance the phase. Switch to the next active seat after End.
- Practice rooms are private to the account that created them; nobody else can join or inspect them.
- No AI opponent; the two seats are both controlled by you.

## Assisted effects
Choose Assisted at room creation. Summoning, rank/mana progression, attacks, guarding, reactions and combat outcome remain manual. Use existing controls to set rank and ready mana and move cards. Advance to Main; select a card and click Resolve assisted effect. Choose a target when prompted. These new effects validate zone, rank (spell/ritual), target, costs, formation and usage limits as applicable. Temporary Power changes clear when the turn ends or the affected card leaves the field. Soul spells remain in the Soul zone after use, share one activation per owner Standby interval and cannot be accessed once lost. Spells and rituals go to the grave after use. The separate printed Warlord ability is limited per form; select Commander and click Incarnate Warlord to transform. If defeated in battle, switch to its owner if needed, select Varuna and click Resolve Warlord defeat to return it to Commander and fracture a Soul. Manual mode retains the original manual flip/move controls.

Battle cues and animations remain available in either mode, but do not determine actual combat results. A newly summoned unit or Warlord cannot attack/support until its next Standby under the rulebook; players enforce this manually. Players also enforce the final hit after all six Soul fragments are lost. Use Concede to close a completed duel.

## Card scripting
`src/starter-v07.js` is the authoritative seed data, and `src/worker.js` contains the server-side bounded JS command resolver. No arbitrary uploaded JavaScript is evaluated. Existing cards retain their original approved-command behavior. New v2 effects are ACT-only and use one command from draw, power, weaken, move, destroy or ritual. Optional modifiers include maxRank, affinity, sourceLinked, targetLinked, linked and breach. Export the script package in Admin to inspect and share effects. New scripts or card text changes should be checked against the resolver; do not assume arbitrary new rules automatically execute.

## Verification
Run `npm test` (Node.js 22+ recommended). Tests cover original multiplayer features, the starter deck and assets, solo authorization, targeting, mana, once per turn, Soul limits, Incarnation and recoil, ritual consumption, and end-of-turn Power expiry. These use an in-memory Durable Objects simulation and do not deploy the site.
