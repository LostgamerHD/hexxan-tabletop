# HEXXAN 0.8 — Phase 3: The Ritual Arena

## Update your existing GitHub repository
1. Download and extract the ZIP on your PC. Its root contains package.json, wrangler.jsonc, public, src, docs and tests.
2. In your existing local repository, copy the extracted files and folders into the repository root and accept replacement. Do not copy the ZIP itself or nest its contents in another folder. Keep your existing .git folder.
3. In GitHub Desktop, review Changes, commit as "HEXXAN 0.8 - Phase 3", then Push origin. Alternatively use GitHub's upload interface for the extracted files. No node_modules, .wrangler, .dev.vars or secret keys are included or needed in GitHub.
4. Cloudflare should deploy the pushed production branch. Use the existing Worker and its existing Durable Object bindings, not a new Worker. Do not delete the migration or change ADMIN_SETUP_KEY.
5. Check the deployment log and refresh the live URL with Ctrl+F5. The footer should read PLAYTEST 0.8. Existing stored accounts, decks and card catalog are not wiped. Open a new room for the new mode.

Optional local check: open a terminal in the root and run npm test (Node.js required; no installed dependencies needed for tests). For local Worker development run npm install and npm run dev.

## Playing
In Duels, choose Automatic, your Covenant starter, then Create solo room or create an online room. Manual uses the same arena with tabletop controls; Assisted preserves the previous interface and semantics.

* Select opening hand cards to replace once, or keep the hand.
* Click the highlighted Deck on Draw. Standby automatically readies units and existing mana. During Recharge, choose promotion before charging, and choose up to two eligible hand cards to turn into mana cores. Each charge draws a replacement. Skip to Main when done.
* Select a Unit or drag it to an illuminated legal slot. Costs are displayed. Select a glowing ACT source and click its ability, then a legal target if required. Hand spells and sealed rituals go directly to the grave after resolution. Select a ready unit to move once in Main.
* End Main, then select an attacker, legal target, and linked supporter or skip. The other player chooses guard if available, then legal scripted responses. Power comparison, exhaustion and damage are server-side.
* Both ordered Soul rows begin face up. The next intact card is outlined. Fracture permanently removes it into the public Fractured Soul pile; its spell is unavailable. Casting an intact Soul does not consume it. The rulebook's one Soul cast per Standby interval remains in use. The next successful direct attack after the final Soul is lost wins.
* The Covenant Commander can transform once per duel at rank III with a valid Demonic link and 3 ready mana. Defeat returns it to standard form, fractures one Soul if available, and never resets the transformation marker.
* Solo automatically changes the controlling seat when a turn or automatic decision belongs to the other side. Manual mode also offers a switch-seat option.
* Right-click a visible card to enlarge; hide the inspector for more field space. Toggle perspective/top-down, fullscreen, sound, reduced motion and activity log in the arena toolbar.

## Implementation scope
Automatic is a **starter playtest**, not a universal card scripting interpreter. The supplied Covenant cards with v2 commands support ACT, draw, power modifiers, weakening, movement/removal, ritual and Incarnation. Supported v2 BLITZ commands have alternating priority, automatic passing when no legal response, and last-in-first-out resolution (maximum four additions). A supported optional v2 on-summon AUTO has Activate/Pass. Strategic selection remains manual. Unscripted card text, general CONT effects, other AUTO event triggers, arbitrary advanced keywords, equipment, sealed units, generic custom Incarnation conditions and arbitrary JavaScript are not automatically implemented. Use Manual/Assisted for these. The underlying effect commands are deliberately restricted rather than evaluating untrusted JavaScript. Some starter-specific conditions are hardcoded. BLITZ power changes use existing end-of-turn duration logic, not general battle-only durations.

Existing rules that govern the first prototype remain: fixed 50-card Main, 6 distinct Souls, 1 Commander, up to 7 distinct Sealed cards, first-player draw/battle skip, rank caps, lane targeting, permanent Soul loss, once-per-duel Incarnation with recoil. No new balance values were introduced. The version continues to use authenticated polling rather than WebSockets.

Visuals retain the existing player-provided art, fonts, playmat and sound assets. Effects are CSS-based (not 3D). Browser rendering should be playtested on your actual desktop and phone; no live Cloudflare deployment was performed for this package.
