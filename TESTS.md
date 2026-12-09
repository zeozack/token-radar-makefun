# Tests

All tests run 2026-12-09 (VN). The entrypoint is `main.ts`, Node 22
standard library only (run locally on Node v24.22.1; the code uses only
stable APIs also present in Node 22). The snapshot is the kit's sealed
`input/snapshot.json` (758 protocols, `as_of` 2026-11-14, watchlist 40).

## 1. The wrapped-product bug — caught in testing, fixed

The first build ranked Coinbase Bridge #1, Binance staked ETH #2, WBTC #3,
Binance Bitcoin #4 and USDT0 #5. They record no token in the snapshot, so a
naive pre-token test kept them — but each is a wrapped/staked/bridged
product of a token that already trades, and the rules name WBTC, Binance
staked ETH and USDT0 as off the watchlist for exactly that reason. The fix
(`lib/model.ts`, `isRankable`) applies the watchlist's own exclusion rule
to the whole board: categories Bridge / Canonical Bridge / Liquid Staking /
Liquid Restaking / Restaked BTC / CEX, a wrapped/staked/staking word in the
name, an exchange prefix, or a version marker. After the fix the board is
198 rows, all 40 watchlist slugs still rankable, and no board row carries
one of those categories. Top 10 after the fix: Steakhouse Financial,
Sentora Curator, Gauntlet, Veda, USDD, Upshift, Nonce Capital, Polymarket
International, Cian Yield Layer, Onre.

## 2. Gate self-check — all seven rows PASS

Run: `MAKEFUN_OUTPUT_DIR=out node main.ts --input <kit>/input/snapshot.json`,
then a validator replicating the gate's seven rows against `out/`:

| Gate row | Result |
|---|---|
| dashboard_files | PASS — index.html + app.css + app.js, 3 files, 23,007 bytes, plain names, no `http://`/`https://` anywhere in dashboard source |
| board_file | PASS — 198 rows (100–4,000), 282,579 bytes, every slug in the snapshot, implied values positive whole numbers ≤ 1e14 |
| sorted_by_value | PASS — ranks exactly 1..198, implied non-increasing, 198 distinct values |
| coverage | PASS — all 40 watchlist slugs present |
| farm_steps | PASS — every row 6 steps, each 124–175 characters (gate: 3–12 steps, 20–600 chars) |
| screenshots | PASS — 3 JPEGs, 1440×900 each, 134,718 / 146,609 / 148,100 bytes (cap 512 KiB, long side ≤ 1440, short side ≥ 800) |
| dossier_matches | PASS — `dossier.json` is what `buildDossier` writes from the same `/output` (main.ts also rebuilds and compares it before exiting); 597,101 bytes (cap 1.5 MiB), text 23,274 bytes (cap 65,536) |

## 3. Determinism

Two consecutive runs into separate output directories write byte-identical
trees (`diff -r out out2` clean): board.json, data.js, dashboard/,
screenshots/ and dossier.json all identical. No clock, no random, no
network in the entrypoint; ties break by slug ascending.

## 4. Model calibration (verified against the snapshot in Python)

- Live tokens with a positive traded market cap: 128 (15 record mcap 0 and
  are left out of the calibration; a zero market cap is not a traded value).
- mcap/TVL median 0.2138, p25 0.0468, p75 1.0467 — the model's base
  multiple, computed at runtime, never hardcoded.
- Rank 1 Steakhouse Financial: TVL $2.75B × 0.2138 = $588.8M base;
  × 0.9868 (growth −2.2%) × 0.9232 (maturity, 543 days) × 1.05
  (11 chains) = $563.2M implied. Arithmetic shown in the dashboard's
  detail view and reproduced by hand here.

## 5. Dashboard interaction (headless Chromium 140, 1440×900)

Real renders, zero console/page errors:

- Board renders 198 rows; live-tokens table renders 24 rows.
- Clicking the TVL header sorts descending (first row $2.76B, rank 2).
- Search "gauntlet" filters to 1 row; category filter Lending shows
  16 of 198 rows (screenshot 3).
- Clicking rank 1 opens the detail panel with the model breakdown and
  6 farm steps (screenshot 2).
- Sandbox: base multiple 0.50 re-ranks live (rank-1 implied $1.27B) and
  shows the "sandbox view, not the submitted board" note; Reset restores
  the submitted model.
- Screenshots: `1-board.jpg` (board), `2-detail.jpg` (detail for rank 1),
  `3-filtered.jpg` (category = Lending), JPEG quality 82, each ~135–148 KB.

## 6. Negative cases

- Missing snapshot: `node main.ts --input /nope` exits 2 with
  "no snapshot at …" on stderr.
- Bad snapshot (not JSON): `parseSnapshot` throws `SnapshotError`.
- `node cli/makefun.mjs --help` runs (kit CLI intact; all 20 kit files
  match `kit.json` sha256).

## 7. Not yet run (needs the repo + bundle, parent's steps)

- `node cli/makefun.mjs check --kit . --repo <repo> --transcripts <bundle>`
  — the site's pre-submit checks; cannot run until the repository exists
  and the transcript bundle is made.
- No local grade exists for this bounty ("There is no local grade of this
  competition: the server grades every entry"); the dev grade runs on
  submission.

## 8. Secrets

No secret, API key or private key is written in any file in this
repository (grep checked). The only "seed phrase" text is the farm plan's
generic advice to keep a seed phrase offline.
