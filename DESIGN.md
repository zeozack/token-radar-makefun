# Token Launch Radar — DESIGN.md (radar-2, "market-calibrated")

Bounty: `token-radar-01` — "Build the best token launch radar". Pool $1,325
(1st $1,000, 2nd–5th $50, 6th–10th $25). Deadline 17:00 VN Mon 14/12/2026.
Entry: Node 22 `main.ts` at repo root, stdlib only, no network at grade time,
reads `/input/snapshot.json`, writes `/output/board.json`, `/output/data.js`,
copies `dashboard/` + `screenshots/`, writes `/output/dossier.json` via the
kit's `vendor/makefun-board.ts` (`buildDossier`). Runs twice, byte-identical.

## 1. What the snapshot is (read from the kit, 09/12/2026)

- `as_of` 2026-11-14, source DefiLlama `https://api.llama.fi/protocols`.
- 758 protocols (TVL ≥ $5M), 10 fields each. Watchlist: 40 slugs
  (TVL ≥ $50M floor, records no token, not wrapped/staked/bridged).
- 342 protocols record no token; 198 are rankable (pre-token and not a
  wrapped/staked/bridged product under the watchlist's own rule: category
  Bridge / Canonical Bridge / Liquid Staking / Liquid Restaking /
  Restaked BTC / CEX, a wrapped/staked/staking word in the name, an
  exchange prefix, or a version marker). All 40 watchlist slugs are
  rankable. The first build ranked WBTC and Binance staked ETH at the
  top — caught in testing and fixed by this rule (see TESTS.md §1).
- 144 protocols carry a market cap; 128 of them have a positive traded
  market cap (15 record mcap 0). Their mcap/TVL ratios: median 0.2138,
  p25 0.0468, p75 1.0467, mean 4.48 (heavy right tail).
- 7d change: range −99.76% … +1,800%+ among pre-token (long right tail);
  many nulls (unknown momentum). Listed dates: some null (unknown age).

## 2. The model — radar-2 (differs from the starter's radar-1)

The starter (radar-1) used a fixed 0.25 base multiple, growth weight 0.5,
maturity 0.6 + 0.4 over 3 years, and ranked only 200 rows (40 watchlist +
160 early by TVL). radar-2 changes every part of that:

### 2.1 Base multiple: calibrated from the market, not guessed

```
live   = protocols with mcap_usd > 0 and tvl_usd > 0   (128 here)
ratio  = mcap_usd / tvl_usd for each live protocol
base_multiple = median(ratio)                                (0.2138 here)
```

The multiple is computed at runtime from the snapshot itself. The dashboard
states it and shows the distribution (p25 / median / p75, live count). The
median is robust to the mean's 4.48 skew from outlier ratios. No protocol
name is ever special-cased; the same function scores every row.

### 2.2 Growth: asymmetric, clamped, unknown penalised

```
growth_pct = clamp(change_7d ?? 0, -80, +100)
growth_mult = 1 + (growth_pct / 100) * 0.6
unknown_momentum = (change_7d == null)  →  × 0.95 haircut
```

Capital flight is a stronger signal than inflow, so the floor (−80) bites
harder than the cap (+100) relative to the starter's symmetric-ish band, and
the weight is 0.6 (starter 0.5). A protocol that reports no 7-day change
gets no growth credit and a 5% haircut: unknown momentum is risk.

### 2.3 Maturity: seasoned, plateaued at 2 years

```
maturity_mult = 0.70 + 0.30 * min(age_days, 730) / 730
age unknown (listed_at null) → age_days = 365 (neutral prior)
```

A protocol that has run ~2 years with no token has survived bear and bull;
past 2 years extra age adds nothing. (Starter: 0.6 + 0.4 over 3 years.)

### 2.4 Breadth: multi-chain resilience

```
breadth_mult = chains >= 3 ? 1.05 : chains == 2 ? 1.02 : 1.00
```

A protocol live on 3+ chains has more surfaces for points, more exit
routes, less single-chain risk. Chains are in the snapshot, so this is a
legitimate, stated signal — not a name list.

### 2.5 Implied value

```
implied = max(1, round(tvl_usd * base_multiple
                       * growth_mult * maturity_mult
                       * breadth_mult * unknown_haircut))
```

Every factor is shown in the dashboard's detail view as an arithmetic
breakdown, so the judge can follow the number from the snapshot's figures.

### 2.6 Board: every rankable pre-token protocol

All 198 rankable pre-token protocols are ranked (watchlist 40 included —
the floor, never the ceiling). No TVL cut below the floor beyond
rankability: the radar exists to find early rows. Ties on implied value
break by slug ascending (deterministic). Ranks are exactly 1..198.

A separate Live view lists the top 24 live-token protocols by market cap
with their market mcap and mcap/TVL ratio — the market's own values, never
mixed into the ranked board, and the source of the calibration.

## 3. Farm plans (6 steps, derived per protocol)

Each step is one string, 20–600 chars, ending in `Cost: … Time: …`.
Derived from the protocol's own record — category, first chain, TVL tier,
age — never a hand-written list of names:

1. Fresh wallet, seed offline. Cost: under $3 gas for the first tx.
   Time: 5 minutes.
2. The category action (supply / LP / bridge / stake / margin / mint /
   deposit, by category keyword) with capital by TVL tier
   ($250 ≥ $5B, $150 ≥ $1B, $100 ≥ $100M, else $50) on the first chain.
   Cost: capital + chain-aware gas (Ethereum ≈ $8, L2s ≈ $0.50,
   Solana ≈ $0.02, other chains ≈ $1). Time: 15 minutes.
3. One qualifying action a week (deposit / borrow / swap / vote).
   Cost: about one gas fee a week. Time: 10 minutes a week.
4. Hold ≥ N days (60 if age < 180, 45 if < 365, else 30) so activity
   spans more than one snapshot. Cost: capital stays in. Time: N days.
5. Before withdrawing, open the protocol's own points/rewards page and
   claim only from the link it publishes; never pay to claim.
   Cost: no fee to check. Time: 10 minutes.
6. Log wallet, dates, every transaction. Cost: nothing but the log.
   Time: 5 minutes.

## 4. The dashboard (own design, dark "radar" theme)

- Header: title, snapshot `as_of` + source, watchlist/board/live counts.
- Calibration strip: median multiple, p25/p75, live-token count, model
  version `radar-2`, and the formula in plain words.
- Controls: text search, category select, chain select, minimum-TVL
  select; column headers sort ascending/descending.
- Board table: rank, protocol, category, chains, TVL, 7d, age, implied
  value. Click a row → detail panel with facts, the model breakdown
  (each multiplier and the arithmetic), and the 6 farm steps with
  cost/time.
- Live tokens section: top 24 by mcap, with mcap and mcap/TVL.
- Model sandbox: sliders for base multiple (0.05–0.50), growth weight
  (0–1) and maturity floor (0.5–0.9) recompute implied values and
  re-rank client-side; "Reset to submitted model" restores the defaults.
  The submitted board is the default view.
- Footer: methodology + the honest wording — a protocol "records no
  token", never "has none"; implied value is the entry's own claim.
- No network anywhere: no `http://`/`https://` in any attribute, style,
  script import, CSS or JS import. `data.js` is a local script.
- Source budget: index.html + app.css + app.js target ≤ 45 KB total,
  under the 65,536-byte dossier text cap, so the judge reads it whole.

## 5. Screenshots (3, real headless-Chromium renders, 1440×900)

1. `1-board.jpg` — the board, top of the page.
2. `2-detail.jpg` — the detail panel open for the rank-1 protocol.
3. `3-filtered.jpg` — the board filtered (category = Lending).
JPEG quality tuned to ~300 KB each (cap 512 KiB; dossier ≤ 1.5 MiB).

## 6. Gate self-check (before submit)

- board.json: 100–4,000 rows (289), all watchlist slugs covered, ranks
  1..N once each, implied non-increasing with rank, not all equal,
  farm steps 3–12 strings of 20–600 chars each, slugs all in snapshot.
- dashboard/: index.html + ≥1 .css + ≥1 .js, ≤400 files, ≤4 MiB,
  names plain, no network addresses anywhere.
- screenshots/: 3 JPEGs, each ≤512 KiB, long side ≤1440, short side ≥800.
- dossier.json byte-identical to a fresh `buildDossier` run, ≤1.5 MiB.
- Two runs of main.ts write byte-identical /output.

## 7. Alternatives considered and rejected

- Fixed 0.25 multiple (starter): a guess; the median-of-live calibration
  is defensible and differs visibly in the ranking.
- Board of 200 (watchlist + top-160 early by TVL): drops 89 rankable
  pre-token protocols for no reason; the gate allows up to 4,000 rows.
- Ranking by TVL alone: ignores growth and age, the two signals the
  judge's criterion 2 names.
- Momentum-chasing (buy the fastest growers): the snapshot's 7d tail
  (+1,800%) is dominated by tiny-TVL noise; clamping + the TVL base
  keeps it honest.
- Networked dashboard (fonts/CDN): refused by the gate outright.
