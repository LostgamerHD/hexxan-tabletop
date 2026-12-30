# HEXXAN 0.9.6 — Starter Deck Choice

Two ready-to-play, legal 50-card starter decks are added for each account, without removing existing decks or artwork.

- **Weave & Convergence**: shared core, Chain (3+) payoffs, Soul of the Triad.
- **Rupture & Control**: shared core, removal, weakening, and reactive positioning.
- The Deck Builder has a starter-plan dropdown; Rooms and Solo Practice show both saved variants.
- Both use Serph / Varuna and a shared 44-card main-deck base, plus 6 different plan cards.
- The two variants each use 6 distinct Soul cards, one Commander, one Sealed Ritual.
- Soul and Normal Spells use individual cropped Claymore sigils. Full source sigil sheet is retained.
- All existing catalog cards, uploaded visual assets, and saved decks remain intact.

## Chain rules

`Chain 3+` means a connected component of at least three friendly field units under the current link-ports adjacency model. A unit need not have reciprocal arrows: one port pointing at its neighbor creates a link. The effect requires a qualifying chain at activation, and targeted friendly units must belong to that chain. This is checked on the server for scripted ACT abilities.

## Scope and limits

This update implements the two starter strategies using existing ACT ability primitives (draw, Power, weaken, return, destroy). It does not claim a complete new BLITZ reaction stack or all proposed multi-ability timing interactions. Existing automatic and assisted duel rules still apply. Existing cards are deliberately preserved, not deleted.

## Upload

Extract the zip and upload **the contents of `hexxan-tabletop/`** to the root of your GitHub repository. Do not upload the containing folder as a nested folder. Deploy via existing Cloudflare configuration.
