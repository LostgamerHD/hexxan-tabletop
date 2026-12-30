# HEXXAN 0.10.5 — Ritual Interface & Typography

- Native circular action buttons now contain the ritual geometry. Primary and secondary buttons use the same monochrome circle design; no decorative orbit stars or legacy grey rectangular buttons.
- Secondary buttons occupy distinct grid locations around the larger circle, and additional actions receive extra locations rather than overlapping. Action IDs and ability selectors are preserved.
- Each unframed Commander portrait shares its own profile's anchor, extends above it, and continues behind the opaque profile panel. Both profiles remain on their respective sides.
- Chain requirements use a compact relative-sized inline token with the threshold marker (e.g. 3+), including the Atelier canvas preview and newly exported cards.
- Dynamic card titles and type lines are measured against the actual frame dimensions after mounting, resizing and font loading. Long names may wrap onto two lines and shrink; the Atelier also fits title text automatically and retains the user-selected position/size as its maximum. Existing flattened card images are unchanged; to update their embedded printing, republish them from the Atelier.
- Updated stylesheet and module cache versions, restored the pre-deploy release checker, and required the full version to match the footer.
- No changes to battle rules, starter deck data, existing art, Worker bindings or player data.

Validation: 18 automated tests passed (including new title-fit and ritual-control checks); release verification passed. Browser rendering could not be visually checked in the local environment because the Chromium binary was unavailable. Check the new layout after deploying, particularly at small viewports.
