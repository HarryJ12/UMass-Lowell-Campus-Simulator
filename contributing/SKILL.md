---
name: lowell-campus
description: Extend the UMass Lowell Campus Simulator while keeping campus scale, visual style, controls and multiplayer consistent.
---

# Campus simulator guide

## Find the right place

- Read the closest existing implementation first. Work in `client/src` and edit the original assets in `client`. The build regenerates `dist`.
- For a landmark, look up its footprint in `client/data/lowell.json` and its builder in `client/src/landmarks/index.js`. Use the existing entrance, terrain, roof, and rail helpers. Check the front approach, side view and roof.
- For movement, compare `player.js`, `rider.js`, `traffic.js`, and `online.js`. Keep local and remote poses consistent. Apply character scale once at the feet. Preserve the editor preview.
- For shared state, review `server/play.mjs`, the local server and `api/play.js` together. Keep credentials server-side.

## Keep the look and feel

- Start with the Barlow type, spacing, radii and navy, white and blue colors in `client/game.css` and `client/typography.css`. Use short labels, recognizable icons, touch targets and accessible names. Check portrait and landscape with two fingers moving and tapping together.
- Use metres, with east along +X, south along +Z and up along +Y. Use a photo or a mapped feature for real locations. Label any estimated details in your PR.
- Reuse geometry, materials and textures. Batch static details and check lighting at noon and after dark. Keep landmarks legible from street level and paths clear for players.
- Try creative changes within the existing game. Keep unrelated controls, physics, branding and routes intact. Credit new assets in `CREDITS.md` and check their redistribution terms.

## Before handing back

Run the checks in [the contribution guide](README.md). Add a regression test for a bug or mechanic. Describe what you tested and any gaps. Never include local databases, credentials, personal email addresses, screen recordings or generated builds in the source. Leave the student email field in the pull request for the contributor to complete.
