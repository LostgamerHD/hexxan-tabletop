# HEXXAN 0.9.1 — Arena usability and formation update

- Framed Commander portrait with Rank marker, while the existing Commander/Warlord card remains authoritative.
- Persistent left inspector, with card hover previews, statistics, and printed effects.
- Soul cards are shown as overlapping horizontal cards. Activated Soul cards rotate/tap and refresh at Standby; fractured cards remain in Lost Soul.
- Ready and tapped mana piles are split by core exhaustion, not alternated by card index. Ready mana is displayed prominently.
- Mat zoom via + / − / Reset and Ctrl + wheel; no board rotation control.
- Slightly enlarged hand.
- Automatic summoning rule CHANGE from v0.3: first Unit must be summoned into BL or BR; later Units must be placed in vacant adjacent friendly home slots. Multiple summons per Main phase remain allowed as long as rank, mana and space permit. This is the latest requested playtest override.
- Rank promotions use the existing Commander card and emit a Rank visual event. Incarnation remains once per duel.
- Automatic combat retains the v0.3 targeting, two-card hand Guard, Link Attack, strict Power comparison and Warlord recoil.
- Multiplayer still uses Durable Object server authority and 1.3-second polling. It has not been live-tested with two distinct remote clients in this release.

Deploy from the repository root with `npm run deploy`. Existing Durable Object bindings and persisted data must remain unchanged. Create a NEW automatic room after deploying for consistent rule enforcement.
