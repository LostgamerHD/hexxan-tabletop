# HEXXAN 0.9.9 — Formation & Counterplay

- Moved enemy Commander artwork to the upper-right rail, with a slim enemy identity display underneath. Removed the redundant own lower-left identity box.
- Added a visible Duel log control in the top toolbar (existing server-side room log remains the authoritative source).
- Added a gentle pulsing glow to currently legal attackers during Battle.
- Fixed missing Soul of Aegis artwork by assigning an existing Claymore sigil asset; also fixed Sigil of Silence, Reflexive Ward, and Soul of Denial missing sigil references.
- Revised negation: Sigil of Silence requires Chain 3+, 3 extra mana and is once per duel; Soul of Denial requires 3 extra mana, is once per duel and fractures itself after resolving. Negation still operates only in an existing response window.
- More Soul spells now require Chain 3+ or linked units. Convergence Rite and Soul of the Triad require a line/fork shape, respectively; Unravel Formation requires a fork.
- Guard now blocks an attack only if committed Guard Power equals or exceeds total attack Power. Insufficient Guard Power does not reduce attack Power; units may still survive through their own Power. Guard cards committed to an unsuccessful defense are spent.
- Incarnation was already implemented: Serph -> Varuna, rank 3, 3 mana, two linked Demonic units, open home front-row slot, once per duel. It remains in this build.

## Known limits
- Current formation shape detection uses the undirected linked-pair graph; this is a tactical distinction between linear and branching formations, not a fully general directed cycle classifier.
- The current starter ability scripting system supports one command per ability, so conditional effects and stack reactions are implemented, but true multi-command cards remain a future engine extension.
- Tests verify the existing 11 automated suites and release packaging; no browser-based visual QA was performed.
