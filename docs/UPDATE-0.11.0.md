# HEXXAN 0.11.0 — Breach & Blitz

## Combat and formation
- Hovered Units reveal their printed directional ports, animated outgoing connections and incoming friendly links on the board. The inspector mirrors the printed ports, and enemy field Units use a red glow relative to the viewed seat.
- At each Standby, gain 1 bonus Mana per own Unit occupying a shared Breach slot. Bonus Mana is spent first, remains available through the opponent’s turn, and resets at next Standby. Physical Mana cores are separate.
- A Breach Unit can target the opposing Soul despite a front-line Unit in its lane. Up to two hand Guards can defend that attack regardless of shared slot occupancy. Other attacks retain the existing slot-based Guard capacity.
- Every committed Guard, including inadequate field/hand Guards, is sacrificed after resolution. Guard only succeeds if combined Guard matches or exceeds attacking Power; insufficient Guard does not reduce Power. 
- HASTE permits a ready newly summoned Unit to attack or act as a linked attacker support. Every Sealed Unit has HASTE; the normal first-turn Battle restriction remains.
- Built-in one-card draws become paid two-card draws (1 Mana, retaining existing formation requirements). The catalog migration preserves custom cards and historical art files.
- BLITZ selection explicitly presents legal abilities, targets and Pass. Server still validates costs, legal timing and targets.

## Sound
- Separate master, sound effect and music volumes persist in each player's browser.
- New non-musical phase slide, Interdimensional Breach alarm, sealed summon roar, and Incarnation transformation cues.
- Your supplied battle MP3 is the initial enabled playlist entry. In Admin → Battle music, administrators can upload MP3s (up to 16 MB each, up to 12 tracks including the default), replace, preview, rename, enable/disable, order and delete tracks, set default volume, and choose loop-one, sequential repeat, or shuffle. Changes persist in the existing HUB Durable Object; no additional binding is necessary. A new duel loads the latest playlist. Removing the bundled default removes it from the playlist, not from the source archive.
- Music starts when entering a duel, follows the player across solo seats, and stops when leaving. A browser may require a click before playing audio. Manual volume preferences override the administrator's default.

## Deployment
Use the full project archive. Keep the existing Worker name, Durable Objects, migrations, secrets and Git history. See DEPLOY_FIRST.md. Existing rooms contain card snapshots; create new rooms to play with the updated cards. Manual tabletop rules remain player-managed.
