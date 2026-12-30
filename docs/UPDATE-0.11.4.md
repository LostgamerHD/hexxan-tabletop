# HEXXAN 0.11.4 — Combat Clarity

The Automatic duel rules and presentation now use one predictable battle targeting model. This update preserves the 0.11.2 synchronization system and 0.11.3 paper interface audio, all existing visual assets, battle music, accounts, decks, and Cloudflare configuration.

## New combat rule

- An untapped, eligible Unit can declare an attack from either home row or a Breach. Newly summoned Units still need HASTE to attack; the first player still skips their initial Battle.
- Any opposing Front Row or Barrier Breach Unit is a valid target from any attack position. Rank and target rotation do not prohibit attacking it. The opponent's Front Row and Breach are a formation-wide screen.
- Once the screen is empty, the attacker may target an opposing Back Row Unit or Soul. An attacker in a Breach may target the Soul through an intact screen. That particular direct attack can be defended with hand Guards only.
- Power, not Rank, determines normal Unit combat: the final attacking Power must strictly exceed defending Power. A committed total Guard equal to or above attack Power blocks it, including a Link Attack's supporting Power. Insufficient Guard does not partially reduce Power.
- Commit any number of eligible Guard cards, without a two-card cap or a Breach-slot limit. Field Guards must be untapped; the attacked Unit and Warlord cannot be committed as supporters. Committed Guards are sacrificed, win or lose. Link supporters are also sacrificed.
- Summoning, including Sealed Summoning and Incarnation, is immediately resolved once legal and paid. On-summon AUTO effects may still be offered to the summoning player. Genuine announced ACT effects and attacks still offer legal BLITZ windows.

## Interface

The character art and card itself are clickable, the occupied slot is a fallback hit target, and Battle cards no longer initiate accidental card drags. A harmless room revision preserves and revalidates the current attack selection or Guard choices. Explanations appear when an exhausted or newly summoned Unit cannot attack.

Tapped field character art is dimmed, a TAPPED marker is visible, and the inspector shows its state. A persistent directional line connects the declared attacker (and optional supporter) to the target during guarding and BLITZ. Both clients see attack Power, committed Guard, and reaction priority; the defender sees their currently selected total Guard before confirming. The enemy profile indicates when they are choosing Guards or considering a response.

Graveyard, Banished and Fractured Soul piles open card lists; clicking a visible card opens its full information. Destruction triggers particles that move from the defeated Unit or committed Guard toward its owner's graveyard. Guard events are grouped to keep the cue buffer and animation runtime bounded even with large hands.

## Recharge

With eight physical Mana cores, drawing automatically proceeds to Main. Charging the eighth core also ends Recharge immediately. Temporary Breach Mana is not a permanent core and does not skip the phase by itself. This preserves promotion/charging opportunities when the total ready Mana happens to be eight due to the Breach bonus.

## Verification

Run `npm run build` and `npm test`. Added two-seat integration tests cover a Rank I Back Row attacker targeting a tapped Rank III defender, more than two Guards, invalid/duplicate Guards, shared attack Power and destruction events, full-Mana Recharge skipping, and summon vs. genuine ACT response windows. UI handler tests exercise targeting continuity, tapped inspection, guard selection, and clicking a graveyard card. Existing synchronization/audio/gameplay tests remain in the suite. This environment has no launchable local browser, so exact rendered hit-testing and particle appearance require a production-browser playtest after deployment.

Start a fresh duel after deploying. No new Cloudflare bindings or migration tags.
