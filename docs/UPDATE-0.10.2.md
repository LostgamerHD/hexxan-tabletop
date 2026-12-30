# 0.10.2 — Legacy starter cleanup and camera controls

- Automatically removes only auto-generated starter decks marked version 7 or 96 from existing accounts, once per account. Version 101 decks and user-created decks are preserved.
- Prevents re-provisioning old starter decks.
- Binds battlefield zoom and pan to the actual transform variables during redraw.
- Mouse wheel zoom works over the mat without holding Ctrl; Shift+drag or middle-button drag pans the mat. Toolbar +/- and Reset work as well.
