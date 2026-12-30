# HEXXAN 0.9.2 — Presentation & Rules Playtest Patch

Includes: hover-only card inspector, animated draw cue and sound, rank/effect presentation, power change arrows, link-support sacrifice on attack resolution, breach-limited hand Guard, and a browsable rulebook with amendments. The base engine, accounts and Durable Objects are retained.

## Important gaps
- The new Guard cards are represented as VFX markers, not independent battlefield blockers; they still add their printed Guard to the declared defender. There is no separate per-breach assignment and no blocker combat chain yet.
- The animation sequence is simplified; exact Duel Links-style timing and the Commander background placement are not completed.
- No live multiplayer two-client test or Seat B screenshot reproduction was performed. First-player Battle skipping, summoning sickness and lane targeting may explain why a player cannot attack.
- Existing SFX files are reused for draw and ability cues; there is no newly recorded sound asset.
- The effect banner currently shows a short activation label, not a fully resolved, target-specific effect summary.
- The uploaded v0.3 rules have differences from the latest design. The 0.9.2 amendments are explicitly shown at the beginning of the website rulebook.

Run `npm test` and create fresh automatic rooms for new rules. Deploy with `npm run deploy`. Keep the same Durable Object bindings.
