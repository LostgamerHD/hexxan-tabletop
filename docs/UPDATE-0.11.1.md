# HEXXAN 0.11.1 — Ritual & Interface Audio

This update adds original non-musical sound effects to the entire interface without changing deck construction, cards, battle rules or the battle playlist.

## Audio
- 26 new compact local MP3 effects, including three distinct card-hover textures, soft navigation, clicks, card selection, confirmation and cancellation, pickup, placement, draw, shuffle, tap/spend and charge, ready, priority and Guard alerts, success/error, sacrifice, stat changes and win/loss.
- The portal, deck builder, administration, standalone rulebook and Card Atelier use one delegated interaction sound system per page. Nested button content triggers a single click; native text fields and audio players are not sonified on every keystroke or click. Hover sounds vary subtly, use restrained gain, pan gently with the pointer and are rate-limited.
- A single gain bus per page enforces the master and SFX volume on active sounds; the existing music volume and administrator playlist stay independent. The master mute cuts off current voices. The main menu footer exposes Audio settings in addition to the duel settings.
- A voice limit, gain hierarchy and compression help preserve loud combat cues while the user moves through the hand. Prewarming follows a real gesture; a missing/slow sample falls back to a short quiet tap. Browser autoplay restrictions still apply.
- Guard and BLITZ alerts only fire for the seat receiving priority, including automatic solo seat transitions. Server-version deduplication prevents replaying cues on UI redraw or polling. Mana changes and card draws are derived from public count changes when the server does not supply an explicit event. Existing combat animation, summon alarm/roar and Incarnation SFX remain.
- The existing duplicated stat-change visual cue has been removed. Manual shuffle, ready-all and a confirmed opening hand replacement now emit explicit public sound cues.

## Deployment
Use the full replacement ZIP with the existing Worker name, existing Durable Objects and secrets. No new Cloudflare bindings or migration tags. Existing rooms remain compatible; reload the page after deployment. The game rules and playlist are unchanged from 0.11.0.
