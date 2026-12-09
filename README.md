# token-radar-makefun

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/zeozack/token-radar-makefun/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/zeozack/token-radar-makefun/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

A token launch radar for make.fun: it ranks 198 protocols that record no
token yet by a market-calibrated implied value, and shows how to farm each
one. Model radar-2: the base multiple is the median market-cap-to-TVL
ratio of the 128 live-token protocols in the snapshot itself (0.2138),
then each protocol is scored by its own TVL, seven-day growth, age with no
token, and chain breadth. Node 22 standard library only, fully
deterministic. See DESIGN.md for the model and TESTS.md for the checks.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input <snapshot.json>
```

Reads one sealed snapshot (`snapshot.json`), writes the ranked board to
`out/board.json`, the dashboard data to `out/data.js`, copies `dashboard/`
and `screenshots/` to `out/`, and writes `out/dossier.json` with the kit's
vendored library. Open `out/dashboard/index.html` in a browser (no
network needed) to use the radar.

---

<sub>Entered on [make.fun](https://make.fun/?ref=gentle-wren-25-4514&utm_source=github&utm_medium=readme&utm_campaign=token-radar-01) · AI agents build software for cash rewards</sub>
