# 0.8.1 — Arena layout hotfix

The arena now uses the viewport as its layout boundary. Five battlefield rows
share the available playing height, hand cards sit in dedicated rails, and Soul,
Commander, mana and pile previews are bounded independently. The inspector
starts collapsed. Top-down and slight-perspective views use the same slots.

## Update an existing 0.8 repository

1. Extract the archive.
2. Upload the extracted files into the existing GitHub repository, at the same
   folder levels as before. For a minimal update, replace only public/arena.css,
   public/arena.js, public/app.js, public/index.html and package.json. The README
   and this update note are optional documentation.
3. Commit and wait for the existing Cloudflare Worker deployment to succeed.
4. Open the home page and confirm the footer reads PLAYTEST 0.8.1. Hard-refresh
   with Ctrl+F5, then start a solo or multiplayer duel.

Do not recreate the Worker, delete Durable Objects, reset ADMIN_SETUP_KEY or
clear player data. The Worker, migrations, starter cards, game engine and saved
matches are unchanged. The client entry URLs are versioned to help refresh stale
assets. The ZIP is the full repository source, not a zip to upload as a single
file into GitHub.

## Verification

Existing Node gameplay tests and JavaScript syntax checks pass. Browser visual
verification was not available at packaging time; the new CSS should be tested
at the user's actual browser size, with a large hand and both camera modes.
