# HEXXAN 0.9.2 — Live playtest amendments

**Status:** This page includes the original v0.3 rules below. The following amendments take precedence in automatic rooms. Some mechanics are still in development; the simulator is not yet a full implementation of every printed ability.

1. **Summoning:** First ordinary Unit must enter an empty friendly BL or BR. Further ordinary Units must enter a vacant adjacent friendly home slot; multiple summons are legal when mana and rank allow. This replaces v0.3 §4 and §8 free-home-slot placement.
2. **Link support:** An ordinary supporting Unit is sent to Graveyard after a Link Attack resolves, whether it hits or is guarded. This changes v0.3 §4 and §9, where the supporter merely exhausted. An Incarnated Warlord cannot be sacrificed this way and therefore cannot be selected as support under this amendment.
3. **Guard capacity:** During a declared attack, the defender may commit at most two hand Guard cards, and no more than the number of shared Breach slots (XL/XC/XR) that are empty or occupied by that defender. A Breach occupied by the attacker does not count. Guard is committed before the BLITZ response window and goes to Graveyard. This replaces the unrestricted two-card maximum in v0.3 §9. These are Guard placements, not extra units.
4. **Commander rank:** A single Commander card displays its current shared Rank I–IV; promoting does not require separate rank art. The original cost, timing, Ward and Incarnation requirements remain.
5. **Combat:** Strict Power greater-than defense; defender ties. Newly summoned units cannot attack until their next Standby. The first player skips their first Battle phase. Home Front units cannot directly attack the Soul; Breach access and legal lane targets govern attacks.
6. **Presentation:** Animations and sound are cosmetic, never substitutes for server validation.

---

# HEXXAN
## Core rules and design specification — v0.3 — Incarnation Update (playtest)

A duel of mind and strength. Two Warlocks, chosen by rival deities, contend for succession to the Administrator and stewardship of the Barrier between Urath and Hex.

**Status:** Playtest revision of v0.2. The Commander / Incarnated Warlord pair replaces the independent Ruler system. This is a new version, not a balance-tested release. All numbers are baseline playtest values. A card's executable rules must use the timing and targeting model in this document.

## 1. Design pillars

- **Dominion:** Fight to control lanes and the three shared Barrier Breach spaces. A creature's position defines its reach, its allies and its ritual potential.
- **Divinity:** The Commander is the human Avatar of a Sponsor deity. Incarnation lets that same Warlock enter the Arena as an Incarnated Warlord. The Sponsor is lore and deck identity, not a separate card.
- **Soul Fragmentation:** Six public Soul cards are both health and a reusable spellbook. Damage permanently removes the next spell from the book.
- **Commitment:** Mana, a creature's readiness, hand guard cards and formation are different costs. Powerful actions should trade one for another.
- **Counterplay:** Players can anticipate threats from public formations and visible Soul cards. No random damage triggers or unbounded response loops in the first version.

## 2. Components and deck construction

Each player brings:
- One double-sided Commander / Incarnated Warlord card, outside all decks. Use a single Rank marker (I–IV), a once-per-duel Incarnation marker and the ordinary ready/exhausted indicator.
- Exactly 50 Main Deck cards. Unit, Spell and Equipment cards; maximum four copies of the same card ID. Deck-out is a loss only when a required draw cannot be made.
- Up to seven Sealed Deck cards, maximum one copy per identity in the initial format. Sealed Units and Sealed Rituals live here and cannot be drawn.
- Exactly six distinct Soul cards, in a chosen order, face up. This is the Soul Deck. No Soul card enters the Main Deck.
- Mana cores and spent/ready markers can be represented by cards or interface counters.

Each Commander has one primary affinity (e.g. Demonic/Purple, Holy/White) and permits that affinity plus Neutral cards across all decks. The two faces share the same identity and primary affinity. A Commander may explicitly permit another affinity at deck construction; it cannot bypass universal limits. A card's species/type is separate from affinity.

## 3. Card families and attributes

| Family | Role |
|---|---|
| Commander / Incarnated Warlord | One double-sided Avatar card. Commander form governs affinity, Rank and a personal ability outside the Arena; Warlord form is a combat unit with its own ability, stats and links. |
| Unit | Rank, Power, Guard (printed as Defence if desired), affinity, species, skills, link ports. |
| Spell | Main (ACT) or reactive (BLITZ), paid from hand; World Order is a persistent spell. |
| Equipment | One per unit; discarded when host leaves. |
| Sealed | Special Unit or Ritual with explicit pattern, roles, costs and output. |
| Soul | One spell; accessible while intact, reusable after refreshing, permanently lost on fracture. |

Rank I–IV restricts when cards can be used. Ordinary cards cost mana equal to their rank unless printed otherwise. Guard means contribution from hand, NOT a unit's ability to survive on the field. A unit usually uses Power when defending. Critical (default 1) is the number of Soul cards fractured by one successful direct attack against the opposing Soul; cap 2 for the first set, even after modifiers. All Power and Guard values use increments of 500 where practical.

## 4. Arena and adjacency

There are five home slots per player: Front Left (FL), Front Centre (FC), Front Right (FR), Back Left (BL), Back Right (BR). Three shared Barrier Breach slots (XL, XC, XR) connect the two sides. The older text mentions four middle slots; this version follows the actual uploaded three-slot playmat.

From a player's view:

    Enemy BL           Enemy BR
    Enemy FL  Enemy FC  Enemy FR
        XL       XC       XR
    Your FL   Your FC   Your FR
    Your BL            Your BR

Lane L/C/R labels describe shared physical lanes from player A's view; player B's card-facing left and right mirror automatically. Front neighbours FL–FC–FR; BL touches FL and FC; BR touches FC and FR; BL touches BR. A breach touches the corresponding front slot on BOTH sides and its immediate neighbouring breaches. No other adjacencies.

Home slots are permanently reserved for their owner; a shared slot is claimed only by its occupant. A player may summon into any free home slot. No direct summoning into breach except explicit card abilities. Units cannot enter enemy home slots. Only one unit per slot; Equipment does not occupy a slot.

**Maneuver:** During your Main phase, one ready, non-newly summoned unit per turn may move to one vacant adjacent legal slot. Exhaust it, spending its attack opportunity. Movement never counts as summoning. There is no separate per-turn claim cap or total controlled rank cap.

### Link ports
A unit can print directional ports to specific adjacent slots (e.g. front-left, left, forward). Directions are relative to its controller. Two friendly adjacent units form a Link if at least one unit has a port pointing at the other. Mutual ports are unnecessary. A normal unit with no ports forms no links on its own. Ports never connect to enemies or empty slots. Positions and links are recalculated after every move or removal.

Links are used by:
- Link Attack: one ready, non-newly summoned linked ally joins an attacking unit, adding its Power. Both exhaust; only the primary attacker's Critical applies. Back row allies may support a legal attacker. The supporter spends its entire attack entitlement for the turn.
- Triggered and continuous card abilities that explicitly refer to linked units.
- Sealed formation rituals. Adjacency alone satisfies a pattern when the card does not explicitly demand a Link.

No automatic stat bonus merely for having a link.

## 5. Commander and Incarnated Warlord

### 5.1 Shared identity and rank

The Commander represents the human Warlock chosen by a Sponsor deity. The Incarnated Warlord is that same Warlock with divine power manifested physically. The Sponsor does not have a separate card, action, resource or zone. Both faces are public information from setup. Rank, deck affinity, mana capacity and once-per-duel usage belong to the player's Commander identity and persist through all form changes.

| Rank | Base Soul Ward (direct defense) | Maximum mana cores |
|---|---:|---:|
| I | 1500 | 2 |
| II | 2000 | 4 |
| III | 2500 | 6 |
| IV | 3000 | 8 |

Start at Rank I. Beginning with your second turn, once per own turn during Recharge, you may pay 1 ready mana to advance one rank. Update mana capacity immediately; rank cannot decrease without an explicit rule exception. Promotion works in either form, including after defeat. Main and Sealed cards above your Commander rank cannot be played, unleashed or cast (but may be charged or used as hand guard if allowed). Soul spells are not rank-gated. A Warlord's effective unit Rank is the shared current Commander Rank; its printed Power remains fixed unless a card modifies it. The Soul Ward is a direct-defense stat, not the Warlord's Power.

### 5.2 Standard Commander form

The front face remains in the Commander Zone, outside the Arena. It cannot attack, move, block a lane, form Links, be sacrificed, equipped or targeted as a unit. The front face normally has one defining ability (ACT, AUTO or CONT), and an Incarnation condition and cost. It has no separate ultimate, invocation or resource pool. It is not a target for ordinary unit removal.

### 5.3 Incarnation (action during Main)

Incarnation is an optional paid action, not an automatic rank-up or ordinary summon. Each card specifies its minimum Rank, mana cost and optional extra requirement/cost. For the initial set choose a minimum of Rank III or IV, 2–3 mana and at most one simple thematic condition. A condition is checked; a cost is paid. E.g. “control three linked Holy units” is a condition; “sacrifice two Demonic units” is a cost.

1. Be in standard form; never previously successfully Incarnated this duel; not already attempted Incarnation this turn.
2. Check minimum Rank, printed conditions, costs and an empty friendly Front Row slot. Choose that slot and any required cost participants. Mark the turn's attempt used; pay mandatory costs and put Incarnation action into the response window.
3. At resolution, revalidate the destination and all continuing non-cost requirements. Costs already paid (including sacrificed cards) are not repeated. If nullified or validation fails, stay in Commander form; costs are not refunded. You may attempt again on a later turn.
4. If successful, flip the card and place it in the chosen home front slot. Mark Incarnation permanently used for this duel. It enters ready but newly Incarnated, with the same restriction as a newly summoned unit: it cannot attack, support or maneuver until the controller's next Standby. It can defend and form Links immediately. Trigger INCARNATE, not BATTLECRY.
5. The Commander face ability stops; the Warlord face ability begins. Both faces share an identity and rank, not two copies of skills. Previously resolved duration-limited effects persist unless their text requires the earlier face to remain. Shared progression stays active.

The first edition forbids bypassing the once-per-duel successful transformation restriction or granting an immediate attack on the turn of Incarnation. Incarnation does not itself generate mana, draw cards, fracture or repair Soul. Incarnation is part of the existing Main phase; there is no dedicated phase or additional resource.

### 5.4 Incarnated Warlord in the Arena

The reverse face occupies one ordinary unit slot and is a friendly unit for targeting, adjacency, movement, Guard, combat, Link Attack and ordinary stat modifiers. Its Power and Critical and ports are printed on that face. It may maneuver into the breach; it cannot attack the opposing Soul from the home front row. It can be supported by, support and defend alongside normal creatures. It can equip one Equipment; it counts for unit conditions and can be a non-sacrificial Ritual Witness. It can never become a Mana Core, leave the field as a paid sacrifice, become a sacrificed Ritual Vessel, be copied as an additional Warlord or transfer control to another player.

Ordinary unit removal (destroy, exile, bounce, shuffle into deck, forced return) does not remove a Warlord unless its text explicitly includes Warlords. Battle destruction and ordinary Power reductions remain effective. Explicit Warlord removal should generally be Rank III–IV and costly. A legal attack that beats the Warlord's defending Power defeats it unless a valid effect prevents battle destruction. No baseline immunity to Power modifiers, exhaustion or targeting. Iron Will is not printed on a Warlord in the first set.

Direct attacks against the player remain legal through open lanes while their Warlord is Incarnated. They target the opposing Soul, not the Warlord at another position. Defending Power for direct attacks always uses the owner's rank-based Soul Ward (above), plus Guard and applicable defender buffs. Destroying a Warlord does not automatically let that same attack target the Soul.

### 5.5 Defeat and return

If battle destruction is successful, or an explicit effect would forcibly remove the Warlord from the Arena, the Warlord is defeated. Instead of entering Graveyard, Banished Zone, hand or deck, remove Equipment to Graveyard, clear Warlord-specific counters, exhaustion, unit status and temporary effects attached to that battlefield incarnation, flip it to Commander form and return it to the Commander Zone. The printed Commander ability resumes. Previously resolved effects on other cards or players persist normally.

Fracture exactly one remaining Soul card of its owner as the recoil of defeat. If none remain, nothing is lost; recoil itself never wins the duel. DEFEAT triggers once; do not generate VANQ/EXILE for the Warlord because it did not enter those destinations. Defeat is distinct from Vanquish or Exile: it does not satisfy ordinary destruction/banishment triggers. The successful attack still counts as ON HIT. Recoil and any DEFEAT triggers resolve normally after the return. The Warlord does not grant the opposing player an extra attack. Keep the successful Incarnation marker permanently used. No voluntary return, re-Incarnation or removal of this marker is allowed in v0.3.

### 5.6 Example Commander pairs (provisional)

These are original archetype examples. Defining abilities are deliberately limited to one on each face.

| Commander / affinity | Commander ability | Incarnation | Warlord combat and ability |
|---|---|---|---|
| Apostle of Sera / Holy | Once each own turn, a Holy Link Attack's primary attacker gains 500 Power for that battle. | Rank III, 3 mana; control three distinct Holy units in one connected Link formation. | 3500 Power, Crit 1, two diagonal-back ports. CONT: all friendly Holy units linked to this Warlord gain 500 Power. |
| Vessel of the Hollow / Demonic | Once each own turn after paying a Ritual Vessel sacrifice, draw one then discard one. | Rank III, 2 mana; sacrifice two friendly Demonic non-Warlord units. | 4000 Power, Crit 2, one forward port. ON HIT, once per own turn: if this hit vanquished a normal enemy unit, draw one then discard one. |
| Sentinel of the Breach / Neutral | Once each own turn when a friendly unit maneuvers into a breach, it gains 500 Power until your next Standby. | Rank IV, 2 mana; occupy two distinct breach spaces with friendly units. | 4500 Power, Crit 1, left/right ports. CONT: this Warlord has Vanguard. |

“Connected Link formation” means a connected graph of the three participating units using valid friendly Links, not necessarily every pair linked. Warlord entry is always into a free home front slot, including for the Sentinel. All three are initial balance concepts, not final card designs.

## 6. The Soul Deck

Set six distinct Soul cards face up in an ordered row. Both players know the complete order before play. All six are available immediately, subject to printed costs and timing, but not Commander rank. Soul Rank is a design classification, not a casting restriction. A Soul card is not played into a board slot. Its spell is available until permanently fractured. Each card may be cast once per round (refresh on its controller's Standby); additionally, a player may cast at most one Soul spell between their Standby phases including during the opponent's turn. A cast marks that Soul card used without consuming health. Costs are paid from normal mana.

A successful direct attack against the Soul fractures the first remaining Soul card, or two if its Critical is 2. Fracture moves the card to a public Lost Soul pile, in order, even if it was already used. It is unavailable for the remainder of the match. A loss event may trigger ordinary effects, but loss itself never grants a spell or a card draw. If a Warlord is defeated, its recoil fractures one card using the same ordered procedure. Recoil cannot end the duel. No healing/recovery of lost Soul cards in the first edition.

When no Soul remains, the next successful separate direct attack against the Soul ends the duel. Excess Critical beyond the remaining Soul cards cannot kill in the same attack that removes the final card. Effects that fracture Soul (e.g. Life Link) cannot win directly and cannot fracture below zero. No damage prevention can protect a Soul except an explicit effect or preventing the hit itself.

Example starting Soul suite (illustrative, ordered by player):
| Spell | Rank / cost | Timing and effect |
|---|---|---|
| Ember Ward | I / 1 | BLITZ: target friendly defender gains 1000 Power for this battle. |
| Guiding Flame | I / 1 | ACT: one friendly unit gains 500 Power this turn. |
| Clear Sight | I / 1 | ACT: look at top three Main Deck cards, reorder them. |
| Sigil of Retreat | II / 2 | ACT: return a friendly ordinary non-Sealed, non-Warlord unit to hand. |
| Severance | II / 2 | ACT: destroy opposing Rank I unit in a breach. |
| Last Litany | III / 2 | BLITZ: friendly defender gains 1500 Power for this battle. |

All six Soul spells are known and accessible from turn one, but higher mana costs may constrain early options. A player can protect a crucial spell by placing it deeper but sacrifices earlier options first. This intentionally creates snowball pressure; mitigation is a stable mana curve, hand guards, capped Critical, maneuver counterplay and a final hit requirement—not bonus powers for taking damage.

## 7. Setup and turns

Choose first player randomly. Reveal both faces of the Commander card, place its standard form in the Commander Zone with Rank I and Incarnation unused, and reveal the ordered Soul row. Shuffle Main Deck independently, draw six, each player may once set aside any number, draw the same number from remaining deck, then shuffle the set-aside cards back. Set mana and all slots empty.

Turn:
1. **Standby:** Ready your exhausted units and mana cores; refresh Soul usage and per-turn abilities. Resolve start triggers. Newly summoned or newly Incarnated status expires on controller's Standby. Reset the per-turn Incarnation attempt indicator, but never the successful Incarnation marker.
2. **Draw:** Draw one Main Deck card; first player skips their first draw.
3. **Recharge:** You may promote once (not on your first turn), then charge zero to two hand cards, one at a time, within Commander cap. Each becomes a ready mana core and immediately draws one replacement. Do not count as discard. Cores are public, cannot be played or returned unless a specific effect permits. A core supplies 1 mana when exhausted. Unspent ready cores remain available for BLITZ during the opponent's turn; they refresh only on your own turn.
4. **Main:** Summon, equip, cast ACT spells, maneuver, unleash rituals or attempt Incarnation. Each paid play opens a response window.
5. **Battle:** Declare attacks individually; resolve fully before the next. First player skips their first Battle phase.
6. **End:** End-of-turn abilities, remove temporary turn modifiers, pass turn.

Remove Main Phase 2 at first. Reintroduce only if playtest shows too much punishment for failed attacks.

## 8. Summoning and spells

Ordinary Unit: choose free legal home slot, verify rank and mana costs, announce and pay, resolve responses, place unit ready but newly summoned. New units cannot attack, support or maneuver until their next Standby; they can defend and contribute their passive effects immediately. Equipment and World Order are played in Main; one equipment per unit and one World Order per player, new one replaces previous. Spells go to Graveyard after resolution unless persistent.

Generic sacrifice-as-mana is removed. Sacrifice is allowed only as a printed cost. Core Deviation consumes a core permanently, creating an empty core slot; it never reduces the Commander cap. A sacrificed unit or deviated core goes to Graveyard unless the card says otherwise.

## 9. Combat

Only ready units (including an eligible Warlord) in a front or breach slot may attack; back units support using Links. In the first edition a unit can attack only once unless a skill specifies Multistrike. A front unit in lane L/C/R must target an opposing occupant in its corresponding breach first; if that breach is empty or friendly-controlled, it may target the opposing front unit in the same lane. It cannot reach the opposing Soul or a back-row unit directly. A unit in a breach can target the corresponding opposing front. If that front is empty, it must target one of the opposing back units adjacent to that front, if occupied; otherwise it may target the opposing Soul, regardless of the opposing Commander’s current form. (Effects may explicitly override targeting.) If no legal target exists, maneuver first or use card effects. A Vanguard must be prioritized only if among legal unit targets; it never protects an unreachable lane.

1. Choose legal attacker, target and optional linked support. Exhaust participant(s), announce attack, resolve Alert and other declaration triggers.
2. Defender may discard up to two Main Deck cards from hand with Guard > 0 to add that printed Guard to the chosen defender's Power (or rank-based Soul Ward on a direct attack) for this battle. No temporary summoning. Guard cards go to Graveyard. There is no automatic board interception; specific abilities may redirect.
3. Both players can use BLITZ in a single alternating response window. A player cannot spend a core twice. Guard is not a BLITZ card and does not go on the stack.
4. Compare attacker Power (plus supporter and effects) with defender Power or Soul Ward (plus Guard and effects). Strictly greater attacker Power wins. Otherwise defender holds; attacking units remain exhausted, neither unit is destroyed by the comparison. Exhausted defenders can defend at full Power. No persistent damage counters or counterattacks.
5. On successful ordinary unit hit, Vanquish target unless prevented. On successful Warlord hit, defeat and return it, fracturing one Soul as recoil, unless prevented. On successful direct Soul hit, fracture according to the primary attacker’s Critical; no automatic draw. Resolve OnHit, Vanq and/or Defeat triggers as applicable after applying the result. If the targeted unit or Warlord is absent when attack resolves, or the attacker has left the Arena, the attack ends without retargeting; for a direct attack, revalidate lane access. A successful Warlord hit never also applies direct Critical. Remove battle-only modifiers.

Piercing in the first set reduces Guard contribution by 500 (minimum zero), rather than bypassing all defense. No unguardable direct Soul attack by default.

## 10. Sealed cards / ritual formations

A Ritual pattern is a set of named slots relative to an anchor (e.g. front centre Vessel, front left Witness, front right Witness). Match positions on your own field; mirrored opponent orientation is handled via relative coordinates. A pattern need not use Links unless it explicitly requests them. Each role is filled by a distinct friendly unit that matches printed affinity, rank, species or ready requirements. Unit freshness matters only if printed. An Incarnated Warlord may satisfy a non-sacrificial role but cannot be sacrificed or used as a paid removal cost. A card lists which roles are sacrificed, exhausted, or merely present. Choose all roles and targets up front.

Unleash from Sealed Deck during Main; maximum one Sealed play per player turn, verify Commander rank and pay printed mana and role costs. Sealed Unit enters a newly vacant legal home slot (often Vessel slot), is newly summoned, and goes to Graveyard when destroyed. Sealed Ritual resolves its effect, then goes to Graveyard; no returning to Sealed Deck in the first set. If nullified, costs are not refunded and the card still leaves the Sealed Deck.

**Demonic Revenge (based on supplied visual):** Rank II, 2 mana. Vessel in FC: friendly Demonic Rank II+ unit. Witnesses in FL and FR: two other friendly Demonic units. Sacrifice Vessel; witnesses remain. Target and destroy opposing Rank III or lower non-Warlord unit. The original image specifies sacrificial Vessel and two purple units but leaves several timing/cost details open; this is a proposed interpretation.

## 11. Timing and vocabulary

ACT: main-phase activation once per turn per ability unless specified. AUTO: event-driven; event must be named. CONT: passive while source exists/condition is true. BATTLECRY: successful ordinary or Sealed summon. INCARNATE: successful Incarnation; separate from summoning. DEFEAT: a Warlord is defeated and returned to Commander form. BLITZ: in response windows on either player's turn. VANQ: destroyed and sent to Graveyard, not a returned Warlord. EXILE: banished. MANA: charged as a core. ON HIT: successful combat hit even if destruction is prevented. ALERT: attack declared against this unit. FRACTURE: a Soul card is lost. STANDBY and END: beginning and ending of controller's own turn.

Triggers use event → conditions → cost → target selection → effect. Resolve deterministic mandatory triggers active player then opponent (each chooses ordering for their own simultaneous triggers). Complete a resolving effect before opening new windows. For an announced action or attack, opponent gets response priority, alternate additions, then resolve in last-in-first-out order after two passes; no new window during stack resolution. For first playtests, maximum four reactive additions per response window and each individual ability once per event. Nullify cancels a pending action; all paid costs remain paid. Revalidate targets at resolution; invalid targets are skipped; if all required targets are invalid, effect fails. No infinite mandatory loops: an identical repeated game state within one resolving chain ends the loop without further effects; flag the card for redesign.

Keyword list:
- Multistrike N: maximum N primary attacks in a turn; mark attack counts. Still cannot support after its first primary attack. It may make remaining primary attacks despite being exhausted solely by its own prior primary attacks; any other exhaustion prevents these.
- Sixth Sense N: inspect up to N top cards; restore order unless effect explicitly changes it.
- Search: choose matching card(s) from Main Deck, reveal, move to hand and shuffle.
- Piercing: ignore 500 of hand Guard contribution.
- Vanguard: priority target among legal opposing units.
- Aura: cannot be destroyed by card effects; battle and sacrifice still work.
- Iron Will: cannot be destroyed by battle; effects and sacrifice still work. Do not allow both Aura and Iron Will on one base card.
- Life Link: when Vanquished, fracture one of your remaining Soul cards; cannot itself lose the game.
- Mana Drain: once per own Main, exhaust ready non-new unit to generate 1 temporary mana for immediate Main payment; cannot persist or pay opponent-turn reactions.
- Vanquish: destroy. Exile: move to Banished zone, distinct from destruction. Sacrifice: paid removal from field, not Vanquish. Discard: hand to Graveyard. Charge: hand to Mana zone.

## 12. Balance starting model

Pure units should be close to the following budgets; special abilities exchange some base Power for utility. These are provisional, not validated power levels.

| Rank | Budget points | Typical vanilla Power | Typical Guard |
|---|---:|---:|---:|
| I | 6 | 1500 | 500 |
| II | 9 | 2500 | 500 |
| III | 12 | 3500 | 500 |
| IV | 15 | 4500 | 500 |

Prototype score: Power/500 + Guard/500 + number of link ports × 0.5 + (Critical−1)×3 + estimated effect costs. Efficiency range roughly 80–115% of budget; above warns, below is not automatically bad. Non-unit cards need their own scaling; use mana and rank as preliminary signals, not hard bans. Effects use weighted value × trigger factor × reliability; actual costs reduce score modestly. Never treat a generic conditional as free. Cost weights must be calibrated using observed play.

Commander balancing: budget the two faces as a pair, not as ordinary units. Count access to the Warlord (guaranteed outside the deck), activation tempo, condition reliability, loss of the front-face ability, breach access, links, direct damage and defeat recoil. For the first set test 3500–4500 Power, 1 Critical by default, at most 2–3 ports and one ability per face; Critical 2 needs a meaningful activation drawback. Do not combine high Critical, Multistrike or immediate breach entry without dedicated testing. Track attempted/successful transformation turn, time survived, defeat recoil and win rate for each Commander.

Important risks: net positive resource loops; direct Soul loss; multiattack/crit combinations; removal above own rank; permanent immunity; free mana/card draw; unrestricted searching; repeated rank-up; links enabling excessive damage from safe back rows. Rules validation and balance estimation are different tasks.

## 13. Development plan

1. **Paper alpha:** Ten to twenty games with two Commander pairs, uniform Commander curve, 2 starter decks. Log match turns, winner, first/second, Soul loss turn, unused mana, dead cards and successful breach attacks.
2. **Card Studio:** Build cards as data, not prose scripts: identity, family, rank/cost, stats, ports, triggers, conditions, targets, costs, effects, and reusable keyword definitions. Commander records must contain both face definitions, a shared affinity/ID, structured Incarnation condition/cost, and Warlord-specific targeting flags; match state tracks rank, current face, slot, per-turn attempt and permanent Incarnation use. Export versioned JSON; card art is presentation only.
3. **Local rules engine:** Shared pure deterministic state transition function; validates actions, owns hidden information, queues events and resolves effects. Unit tests for each effect and edge case. Build hotseat mode, test decks and replay logs.
4. **Online client:** Authoritative multiplayer server, private hands/decks, reconnectable rooms, matchmaking optional, server validates all commands. Shared card database revision per match. Never allow arbitrary JS in card definitions.
5. **Simulation:** Seeded bots with multiple playstyles; matchup results, card pick rates, positioning and turn economy. Balance score is an advisory design lint, not proof.

## 14. Decisions and open playtest questions

Three breach slots adopted from playmat rather than four in older text. Removed generic sacrifice discounts, claim limit, total rank cap, Main 2, temporary summon guards, tie destruction. The separate Ruler card is removed. Commander / Incarnated Warlord is a single double-sided card. Incarnation is once per duel successfully, uses a home front slot, loses its front-form ability, and causes one Soul fracture when defeated. Ward is independent from Warlord Power, so open lanes remain dangerous in both forms. Proposed safeguards: no paid sacrifice of Warlord and no generic hard removal unless explicitly permitted. Deck 50 fixed initially; Soul count six; loss order chosen openly; no Commander rank gate on Soul spells. The numerical curve, Commander promotion price, one maneuver, one Soul cast, four response cap and rank restrictions are new design proposals.

Test whether a player can stall by filling breach spaces; whether lane targeting makes back rows too safe; whether rank-up crowds out early plays; whether Soul loss produces excessive first-hit advantage; whether hand guards over-favor control; and whether rituals remain worth their formation and mana costs. Change one parameter at a time.

## 15. Incarnation test cases / online engine invariants

| Scenario | Expected result |
|---|---|
| Attempt at insufficient Rank, mana or no empty front slot | Illegal action; no costs or attempt consumed. |
| Opponent breaks a required Link before Incarnation resolves | Action fails; paid mana stays spent; next-turn retry allowed. |
| Sacrifice required by printed Incarnation cost | Pay once, before responses; sacrificed units are not required at resolution. |
| Successful Incarnation | One card moves from Commander Zone to front slot, front ability ends, reverse ability activates; no draw or Soul change. |
| Same-turn attack or maneuver by newly Incarnated Warlord | Illegal. Immediate defending/Links are legal. |
| Promote while Incarnated | Rank and cap increase, Warlord Power remains printed value. |
| Enemy targets Warlord with ordinary bounce | Illegal target unless effect explicitly permits Warlord removal. |
| Warlord is defeated in battle | Return to Commander Zone, discard Equipment, fracture one Soul, marker remains used. |
| Warlord is defeated with no Soul remaining | Return normally; no immediate loss. |
| Open lane with enemy Warlord elsewhere | Direct Soul attack legal; defend against Ward. |
| Direct attack fractures final card with Critical 2 | Only the last remaining card is lost; a separate later direct hit wins. |
| Attempt to Incarnate after successful transformation and defeat | Illegal. |
| Sacrifice Warlord or move it to mana | Illegal. |
| Link Attack with Warlord as support | Add its Power, not its Critical; expend support attack opportunity. |
| Warlord leaves after a pending target declaration | Attack does not retarget to opposing Soul. |

These cases should become automated tests before multiplayer implementation. Evaluate whether one Soul recoil is too punitive, whether Warlords survive long enough to make Incarnation worthwhile, and whether explicit removal or a universal removal route should be broader. Do not introduce multiple additional systems to solve these issues until paper tests show a need.
