# HEXXAN 0.9.7 — Reactive Counterplay

Builds on 0.9.6 starter selection. Automatic duels now offer BLITZ response windows with alternating priority and a last-in-first-out response chain (maximum eight reactions). A player can pass or activate an eligible reaction; two consecutive passes resolve the chain in reverse order. Players without legal reactions auto-pass. Mana is paid when a reaction is announced.

New reactive cards:
- **Sigil of Silence** (Rupture): BLITZ negate the most recent unresolved queued effect.
- **Reflexive Ward** (Weave): BLITZ grant +1500 Power to a friendly unit.
- **Soul of Denial** (Rupture): BLITZ negate the most recent queued effect.
- **Soul of Aegis** (Weave): BLITZ grant +1000 Power to a friendly unit.

Both 50-card starter plans now include different response options while retaining their shared base. Reactions can alter the state before earlier effects resolve, so earlier targets and conditions are checked again at resolution. Negated effects do not execute; mana remains spent. Soul activations and unit once-per-turn uses are reserved at announcement to prevent double activation in one response window.

**Scope:** This implements executable BLITZ timing, negation, buffs, target invalidation and linked ability sequencing for the included scripted cards. It is not a universal rules engine for arbitrary custom scripting, replacement effects, every trigger category, or all possible simultaneous triggers.

Upload the *contents* of hexxan-tabletop to the repository root. Existing data remains intact.
