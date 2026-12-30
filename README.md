# Wild Frontier: The Mystery of Sinwan

A 3D open-world mystery for the browser: ten chapters, three endings. Next.js and TypeScript for accounts, pages and APIs; Three.js for the game.

```
npm install
npm run characters   # downloads and optimises the 3D cast (about 110 MB down, 34 MB kept). Only needed once
npm run dev          # http://localhost:5173
```

Production: `npm run build && npm start`. Tests: `npm test`, and after a build `npm run test:api`.

## Controls

WASD move, Shift run, Space jump or vault, C crouch, E use or take hold, F light, Q scan. Walk into the river to swim. I bag, J case file, B board, M map, N minimap, P photo mode, H hint, Esc pause. Text size, contrast, flashing effects, field of view, quality and tap-to-sprint are under Settings.

On phones and tablets the game switches to touch: left thumb walks (hold at the edge to run), drag anywhere else to look, actions sit under the right thumb, and the menu button holds the rest. Tilt to look, button size, left-handed layout and controller mapping are in Settings. Add it to the home screen to play without browser bars.

Spoken lines use the voices installed in the player's browser, so they differ between computers.

## Settings

See `.env.example`. Password-reset email needs `SMTP_URL`; without it, development prints the link in the terminal and production says reset is unavailable. Set `APP_URL` in production. Locally the database is a file in `data/`. Hosted, set `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`.

Claude dialogue is optional. Sign in on the machine running the server, then restart it:

```
ant auth login       # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
```

## Deploying on Vercel

1. In Vercel, import this repository. The defaults are right: the build downloads the character models by itself, which takes a few minutes.
2. Add a database: project > Storage > Turso (or create one at turso.tech). The project needs `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`. Tables are created on first use.
3. Add `APP_URL` with the site's address, for example `https://findingsinwan.vercel.app`.
4. Redeploy so the new settings apply.

Optional: `SMTP_URL` and `MAIL_FROM` for password-reset email, `ANTHROPIC_API_KEY` for Claude dialogue (billed to that key; each player is limited to 30 questions a minute).

## Layout

| Path | What it holds |
|---|---|
| `app/`, `components/`, `lib/` | Next.js pages, forms, accounts, database, APIs (TypeScript) |
| `components/Stage.tsx`, `components/engine.ts` | Loads the 3D engine once, in the browser only, behind every page |
| `src/story/` | Chapters, evidence, dialogue, puzzles, items. `bible.js` is the authoritative truth: **spoilers** |
| `src/core/` | Rules with no rendering: state, saves, sync, actions, dialogue |
| `src/character/` | Cast list, animation and IK, clothing colour, wearable gear |
| `src/world/` | Terrain, buildings, foliage, weather, surface shaders |
| `src/world/wildlife.js`, `src/survival.js` | Animals; stamina, cold, rockfalls, lightning, footprints |
| `src/character/face.js` | Expressions, blinking and mouth movement |
| `src/fx/` | Scan, echoes, flashlight, signals, close-ups |
| `src/ui/` | HUD, menu, inventory, wardrobe, case file, puzzles |
| `src/input.js`, `src/ui/touch.js`, `src/ui/mobile.css` | Controller, touch, tilt, soft lock-on; phone layout |
| `scripts/import-characters.mjs` | The character pipeline |
| `tests/bot.js` | Plays the live dev build: in the console, `(await __bot()).play(__wf)`. `(await __bot()).sweep(__wf)` checks every screen for overflow |

## Character licence

Models and animations come from the OpenGame Game Character Database. They are free to use inside this game, including commercially, but the files **must not be redistributed**. `public/characters` is git-ignored for that reason: keep it out of public repositories. Terms: https://github.com/opengamehq/game-character-database/blob/main/LICENSE.md
