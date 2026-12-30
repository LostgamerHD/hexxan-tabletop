# HEXXAN 0.9.3 — Combat staging patch

- Commander portrait no longer uses the card-like ridge frame; transparent cutout styling.
- Seat A and Seat B Battle phases now explain why none of their units can attack (newly summoned, exhausted, or unreachable lane). This is a diagnostic UI change, not a bypass of attack rules.
- Server assigns legal Barrier Breach slots to committed Guard cards, including their location in synchronized events.
- The client stages temporary Guard visuals in those slots and clears them with an impact on combat resolution.
- Existing attack slides, return movement, sound, screen shake, and authoritative room system remain.

## Not yet validated

This release does not implement defender-selected individual Breach slots or a full multi-actor attacker-versus-blocker choreography. Multiplayer was not verified using two live browser clients.
