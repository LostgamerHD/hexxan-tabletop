# Assisted script packages

The admin's Export script package includes every shared card, ID, current revision, printed text, structured ability fields and existing commands. Art bytes are excluded. The admin may send this package for authoring and then import it back. Commands are declarative, not arbitrary executable JavaScript. No eval or Function is used.

Minimum import structure:

    {
      "cards": [
        {
          "id": "familiar",
          "revision": 1,
          "front": [
            {
              "index": 0,
              "commands": [
                {"op": "power", "amount": 500, "target": "own-field"}
              ]
            }
          ]
        }
      ]
    }

For a Warlord, use the "warlord" array instead of "front". The revision must match the current archive. Import preserves card data and replaces only the selected commands; publishing increments the revision.

Supported commands:
- draw: draw 0–5 cards (owner's deck).
- power / guard: add the amount to selected card statistics.
- ready / exhaust: set target card rotation 0 / 90 degrees.
- fracture: fracture up to two of the actor's own Soul cards.
- move: move target to owner's hand or grave.

target: "self" or "own-field" (explicit owned field selection). No opponent removal command in this alpha: ask the opponent to resolve removal manually. Cost: printed Pay mana and integer costAmount is supported; other non-none costs stay manual. Scripted operations are manually invoked in Assisted mode; triggers, conditions, duration expiry and once-per-turn restrictions are not automatically enforced. Printed text and approved commands must be checked by the admin before publishing. The manual mode ignores them.

Future work: a server-authoritative, checked event/trigger API and restricted JavaScript authored by trusted maintainers at build time, rather than evaluating uploaded code. Add more bounded commands with tests while maintaining privacy and game-layer invariants.
