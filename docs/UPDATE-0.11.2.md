# HEXXAN 0.11.2 — Online Synchronization

The server is still the authoritative source of every duel. Existing accounts, decks, artwork, rooms, audio, card rules, Durable Object bindings and migration tags are preserved.

## Why a duel could appear frozen

The old browser poll stopped after any request error, including network or session errors, and silently discarded room snapshots if the returned seat was different. Normal tabs within one browser profile share the same HTTP-only authentication cookie. Signing into a second account there replaces the first account's cookie, so the first tab can receive a forbidden response or the other player's seat.

## Fixes

- One in-flight, cache-bypassed state request per tab, normally every 950 ms in the foreground and every 3 s when hidden.
- A conditional version read validates membership and returns a small unchanged response if there has been no action. Full authoritative snapshots are returned when a guest joins or when the version changes.
- Temporary request failures, HTTP errors and timeouts retry automatically with bounded backoff. Returning to the tab, regaining connectivity, or manually reconnecting refreshes the state.
- A visible connection badge shows waiting/connected status, player count and room revision. Account mismatch, expired login and access denial display actionable explanations instead of silently appearing frozen. The reconnect control can explicitly resume blocked connections once the account is corrected.
- Every authenticated app request includes the account identity the tab expects. This header is only a guard, not an authentication credential; the cookie remains authoritative. Cross-account actions cannot be accidentally sent from an outdated tab. Previously remembered rooms are scoped to the logged-in account.
- Incoming snapshots cannot overwrite a newer board, another account, or another room; action submission pauses polling and refreshes after completion. Network-lost action requests are not automatically repeated.
- Simultaneous opening hand confirmations from different players can succeed even if the other confirmation advanced the room revision, provided the submitting player's mulligan is still pending and valid. All other stale mutations retain conflict protection.

## Two-account playtest on one computer

1. Open a normal browser window and log into Account A.
2. Open a private/incognito window, a separate browser profile or another browser. Log into Account B. Do not use two normal tabs in the same profile.
3. On A, go to Duels, choose a legal deck and Automatic, then Create room.
4. Copy the room code and on B choose Join a duel using that code and a legal deck.
5. The host should update from waiting to 2/2 without refreshing. Both players can confirm their opening hands and proceed through the duel.
6. On a network interruption, the synchronization indicator retries. If the indicator reports an account mismatch, use the correct isolated browser session and reconnect.

The synchronization transport remains reliable versioned polling rather than WebSockets; the normal foreground update delay is roughly one second plus network/processing time. No new Cloudflare bindings or services are required.

## Verification

The local automated tests use two independent authenticated clients against the actual Worker and Durable Object classes with an in-memory transactional storage harness; they cover join, simultaneous mulligan, turn transfer, live Mana and field updates, reconnect, account isolation, stale revisions and timeout recovery. Production network latency and deployment still need to be tested on the live Worker.
