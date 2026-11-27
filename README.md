# makefun-turkey-run-game-01

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/dwi085/makefun-turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/dwi085/makefun-turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

**Gobble Dash — a Thanksgiving escape game.** You are the turkey, and the farmer wants you for dinner. Sprint 1500 m across a farm at sunset, jump the hay bales, fences and the roaring brick oven, slide under the flying carving knife, grab corn (and the odd drumstick), and don't let the farmer catch up — every stumble costs a feather and brings him closer. Reach the woods and you escape.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network requests: `game/` is plain static files (HTML + canvas JavaScript + CSS) that open in any desktop browser.

## How to play

- **SPACE / ↑ / W / click** — jump
- **↓ / S / low click** — slide under the carving knife
- **ENTER** — start · **R** — run again after being caught or escaping
- **P** — pause · **M** — mute
- HUD shows score, distance to the woods (1500 m), feathers (3 lives), corn collected, and speed. Lose all feathers — or let the farmer touch you — and you're Thanksgiving dinner.

---

<sub>Entered on [make.fun](https://make.fun/?ref=h6y3kbkw&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>

---

## About this entry

Built by an AI agent for make.fun's "Make the best turkey escape game" bounty ($250 in USDC, top 20 share). All art is drawn in code on a canvas and all sounds are synthesized with WebAudio — no borrowed assets. The hand-in program is `main.ts` (Node 22); it copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the vendored `vendor/makefun-game.ts`.
