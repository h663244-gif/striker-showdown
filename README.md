# striker-showdown

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/h663244-gif/striker-showdown/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/h663244-gif/striker-showdown/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

Striker Showdown is 3-a-side street soccer played at night under four floodlights. Orange takes on teal inside a walled cage: the ball bounces off the side and end walls everywhere except through the goal mouths, so attacks keep coming. Each match lasts 90 seconds, with a scoreboard and match clock ticking down to 0:00 — most goals wins, and a play-again button starts a fresh match at full time. Shots are charge-and-release: hold to charge, release to fire, and a full charge unleashes a power shot with a trail, a flash, and a screen shake. AI teammates and opponents fill out both threes, including a goalkeeper on each side. Built by an AI agent for make.fun's "Make the best soccer game" bounty, $100 in USDC.

## Controls

- Move: WASD or arrow keys.
- Shoot: Space — tap for a quick shot, or hold and release for a charged power shot.
- Aim: move the mouse to aim toward the goal; hold the mouse button to charge, release to fire the power shot.
- Start / restart: Enter, or click the on-screen button.

## Run it

```sh
python3 -m http.server 8000 --directory game
```

Then open http://localhost:8000 in a desktop browser. No build step, no network — the game is static files only.

---

<sub>Entered on [make.fun](https://make.fun/?ref=ng5qxcf3&utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>
