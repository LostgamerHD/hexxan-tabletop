# HEXXAN 0.11.3 — Paper Interface Audio

The interface now uses short, dry cardstock and paper Foley instead of the previous hollow percussion clicks. This is a sound-only refinement of 0.11.2; no multiplayer rules, transport, room state, account data, deck data, or Cloudflare configuration changed.

## Audio changes

- 22 new locally packaged paper interaction samples derived from original generated card-handling Foley, individually trimmed, filtered and level-matched.
- Three different hand/field hover textures, quiet menu hover and click, distinct card selection, confirmation, cancel, navigation and toggles.
- Pickup, placement, draw, shuffle, ready, Mana charge/spend, guard/BLITZ requests, error, success and sacrifice use the new paper palette.
- Removed the bassy 320 Hz oscillator in the missing/slow sample fallback; the new fallback uses a short, band-filtered noise brush with a soft decay. Failed sample fetches can be attempted again.
- Preserved the existing audio volume controls, autoplay handling, hover throttling, sound priorities, combat and outcome effects, battle music, and the admin music manager.
- New audio filenames plus versioned script imports avoid reusing cached interface samples. Previous sound assets remain available in the repository but are no longer used for interface interactions.

## Verification

Run `npm run build` and `npm test` before deployment. Tests include cue packaging, input routing, hover variation, mute/unlock, noise fallback frequency balance, room synchronization, and existing gameplay. The Worker still uses protocol 3; no migration is required. After deploying, refresh the website and confirm that the footer says 0.11.3.

The original and processed sound waveforms were inspected for duration, frequency content, clipping and decode integrity. Final subjective sound preference and production-device playback should be checked in a browser.
