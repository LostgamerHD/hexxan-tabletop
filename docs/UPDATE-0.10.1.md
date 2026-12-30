# HEXXAN 0.10.1 — Source rebuild and compatibility pass

Built from the uploaded 0.10.0 project, not the live Cloudflare deployment.

## Changed
- Repaired four broken defensive spell assets using distinct Claymore sigils 15–18 extracted from the included sigil reference sheet.
- Replaced the 0.9.6 starter Sealed Ritual with **Abyssal Covenant, the Unbound**, a Sealed Unit. A legal Sealed summon consumes a Rank II+ Demonic center Vessel while Demonic witnesses occupy both flanking front slots. The Sealed Unit enters the vacated center slot, emits the existing `breach` visual event, and is limited to one Sealed play per turn.
- Added alternative activated abilities to five existing starter units. The automatic engine still supports **one effect command per activation**; these are multiple choices, not arbitrary multi-command effects.
- Tightened Soul of Denial to require Chain 3+ in addition to its high mana cost, once-per-duel restriction and fracture penalty.
- Added a new 0.10.1 starter-deck provision for existing accounts. Older cards, artwork, and saved decks remain archived/available, not deleted.
- Added dedicated UI presentation CSS: enemy Commander upper-right with profile beneath, visible local profile at bottom-left, right-aligned incantation-style confirmation controls, stronger perspective pop-outs and aura, and reduced-motion support.
- Added tests checking art existence, legal starter lists, sealed unit type and chain mechanics.

## Known limitations — not represented as complete
- The original unit artwork pool is smaller than the number of starter units, so some unit illustrations are still reused. The four broken sigil images are now distinct.
- The original effect engine still permits only one scripted command per activation, so this is not yet a full combo-system rewrite. Compound trigger/effect chains and more formation shapes need a separate engine migration.
- Existing legacy cards may include Sealed Rituals; the new 0.10.1 starters do not.
- No live browser/end-to-end Cloudflare duel test has been completed.
- This project retains the original deployment bindings and authentication settings; configure Cloudflare secrets and migrations as in the repository documentation.
