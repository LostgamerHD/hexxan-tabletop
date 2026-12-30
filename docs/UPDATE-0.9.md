# HEXXAN 0.9 — Art & Gameplay Expansion

- Adds seven artwork-backed, playable Neutral Unit cards to the persistent catalog. They use standard rank, power and link-port mechanics; no unapproved abilities are invented.
- Adds the 47-image Claymore Sigil Codex, with individual inspection and mobile layout. Sigils are visual references, not yet game effects.
- Uses lazy image decoding for expansion cards and the sigil archive.
- Preserves existing accounts, decks, rooms and administrator-edited cards. A one-time `expansion-09` Durable Object storage marker seeds new cards only if missing.
- Updates client asset version strings and `/api/version` to 0.9.0; duel protocol stays 3.

## Deploy
Upload the **contents** of this repository to the existing GitHub repository root (not as a nested folder). Keep existing Worker name, Durable Objects, secrets and bindings. Do not delete the live Worker or storage. Deploy with Cloudflare Git integration or `npm run deploy`. Hard refresh. Confirm `/api/version` returns build 0.9.0.

## Notes
The new Units are legal card-catalog entries, not automatically inserted into existing decks. Use Deck Builder to add them. The 47 sigils have no assigned abilities or card rules. The production website and interactive visual behavior still require post-deployment checks.
