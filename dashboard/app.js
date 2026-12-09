// Token Launch Radar (radar-2) dashboard: renders window.RADAR, the dataset
// main.ts writes from the sealed snapshot. No network, no fetch: the page
// reads only the local data.js script beside it.
//
// The board ranks pre-token protocols by implied value. The detail view
// shows the model breakdown and the farm plan, both generated in this page
// from the row's own record. The sandbox re-ranks from the same snapshot
// with different constants; the submitted board is the default view.

(function () {
  'use strict';
  var R = window.RADAR;
  if (!R) { document.body.textContent = 'No radar data: data.js is missing.'; return; }

  var MODEL = R.model;
  var state = { q: '', cat: '', chain: '', minTvl: 0, sortKey: 'rank', sortDir: 1, selected: null, sandbox: null };

  function $(id) { return document.getElementById(id); }
  function money(n) {
    if (n === null || n === undefined) return '—';
    if (n >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (n >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (n >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K';
    return '$' + Math.round(n);
  }
  function pct(v) {
    if (v === null || v === undefined) return '—';
    return (v > 0 ? '+' : '') + v.toFixed(1) + '%';
  }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }

  /* ---- header + calibration ---- */
  var cal = R.calibration;
  $('meta').innerHTML = 'Snapshot <b>' + esc(R.as_of) + '</b><br>' +
    esc(R.source) + '<br>' +
    'Watchlist <b>' + R.watchlist_size + '</b> of <b>' + R.board_size + '</b> board rows<br>' +
    'Live tokens shown <b>' + R.live_size + '</b>';
  $('calibText').textContent =
    'The base multiple is not a guess: it is the median market-cap-to-TVL ratio of the ' +
    cal.live_count + ' live-token protocols in this same snapshot. Every protocol is then ' +
    'scored by its own TVL, its seven-day growth, how long it has run with no token, and ' +
    'how many chains it runs on. No name is ever special-cased.';
  $('calibStats').innerHTML =
    '<div class="stat"><div class="k">Base multiple</div><div class="v">' + cal.base_multiple.toFixed(4) + '</div></div>' +
    '<div class="stat"><div class="k">Ratio p25 / p75</div><div class="v">' + cal.ratio_p25.toFixed(3) + ' / ' + cal.ratio_p75.toFixed(3) + '</div></div>' +
    '<div class="stat"><div class="k">Live tokens</div><div class="v">' + cal.live_count + '</div></div>' +
    '<div class="stat"><div class="k">Model</div><div class="v">' + esc(R.model_version) + '</div></div>';
  $('formula').textContent =
    'implied = TVL × ' + cal.base_multiple.toFixed(4) + ' × (1 + clamp(7d, -80, +100)% × ' + MODEL.growth_weight +
    ') × (0.70 + 0.30 × min(age, 730d)/730) × breadth × unknown-momentum haircut';

  /* ---- filter selects ---- */
  var cats = {}, chains = {};
  R.rows.forEach(function (r) {
    if (r.category) cats[r.category] = 1;
    r.chains.forEach(function (c) { chains[c] = 1; });
  });
  Object.keys(cats).sort().forEach(function (c) {
    var o = document.createElement('option'); o.value = c; o.textContent = c; $('cat').appendChild(o);
  });
  Object.keys(chains).sort().forEach(function (c) {
    var o = document.createElement('option'); o.value = c; o.textContent = c; $('chain').appendChild(o);
  });

  /* ---- farm plan, generated in the page from the row's own record ---- */
  function gasFor(chain) {
    var c = (chain || '').toLowerCase();
    if (c === 'ethereum') return 'about $8 of gas';
    if (c === 'solana') return 'about $0.02 of gas';
    if (['arbitrum', 'optimism', 'base', 'polygon', 'zksync era', 'linea', 'scroll', 'blast', 'mode', 'fraxtal'].indexOf(c) >= 0) return 'about $0.50 of gas';
    return 'about $1 of gas';
  }
  function capitalFor(tvl) {
    if (tvl >= 5e9) return 250;
    if (tvl >= 1e9) return 150;
    if (tvl >= 1e8) return 100;
    return 50;
  }
  function holdFor(age) {
    if (age === null || age === undefined) return 30;
    if (age < 180) return 60;
    if (age < 365) return 45;
    return 30;
  }
  function actionFor(row, capital, chain) {
    var c = (row.category || '').toLowerCase();
    var name = row.name;
    if (c.indexOf('lend') >= 0 || c.indexOf('cdp') >= 0 || c.indexOf('collateral') >= 0) return 'Supply $' + capital + ' of USDC to ' + name + ' on ' + chain + ' and keep the position open.';
    if (c.indexOf('dex') >= 0 || c.indexOf('yield') >= 0 || c.indexOf('leveraged farm') >= 0) return 'Provide $' + capital + ' of liquidity to ' + name + '\'s main pool on ' + chain + ' and keep the position open.';
    if (c.indexOf('bridge') >= 0) return 'Bridge $' + capital + ' of USDC to ' + chain + ' through ' + name + ' and use the bridged funds in its app.';
    if (c.indexOf('staking') >= 0 || c.indexOf('restak') >= 0) return 'Stake $' + capital + ' of the chain\'s staking asset through ' + name + ' and keep the receipt.';
    if (c.indexOf('perpetual') >= 0 || c.indexOf('derivative') >= 0) return 'Deposit $' + capital + ' of USDC as margin on ' + name + ' and open one small hedge.';
    if (c.indexOf('prediction') >= 0) return 'Fund $' + capital + ' and place one market position on ' + name + '.';
    if (c.indexOf('curator') >= 0 || c.indexOf('allocator') >= 0) return 'Deposit $' + capital + ' into a ' + name + ' vault on ' + chain + ' and keep the shares.';
    if (c.indexOf('stable') >= 0) return 'Mint or deposit $' + capital + ' of the stable asset through ' + name + ' on ' + chain + '.';
    if (c.indexOf('rwa') >= 0) return 'Mint $' + capital + ' of the protocol\'s yield asset on ' + chain + ' and hold it.';
    if (c.indexOf('insurance') >= 0) return 'Buy $' + capital + ' of cover from ' + name + ' on ' + chain + ' and keep the policy.';
    return 'Deposit $' + capital + ' of USDC into ' + name + ' on ' + chain + ' and keep the position open.';
  }
  function farmSteps(row) {
    var chain = row.chains.length ? row.chains[0] : 'its main chain';
    var capital = capitalFor(row.tvl_usd);
    var hold = holdFor(row.age_days);
    var gas = gasFor(chain);
    var steps = [
      ['Use a fresh wallet that holds only the funds you plan to farm, and keep its seed phrase offline.', 'under $3 of gas for the first transaction', '5 minutes'],
      [actionFor(row, capital, chain), '$' + capital + ' of capital and ' + gas, '15 minutes to set up'],
      ['Make one qualifying action each week, such as a deposit, a borrow, a swap or a vote.', gas + ' a week', '10 minutes a week'],
      ['Hold the position for at least ' + hold + ' days so the activity is counted in more than one snapshot.', 'the $' + capital + ' stays in the position', hold + ' days'],
      ['Before you withdraw, open the protocol\'s own points or rewards page and claim only from the link it publishes.', 'no fee to check, and never pay to claim', '10 minutes'],
      ['Write the wallet, the dates and every transaction in a farm log so you can repeat the position or unwind it.', 'nothing but the log', '5 minutes']
    ];
    return steps.map(function (s) { return { text: s[0], cost: s[1], time: s[2] }; });
  }

  /* ---- board rendering ---- */
  function viewRows() {
    var rows = R.rows.slice();
    if (state.sandbox) {
      var s = state.sandbox;
      rows = rows.map(function (r) {
        var g = clamp(r.change_7d === null ? 0 : r.change_7d, -80, 100);
        var gm = 1 + (g / 100) * s.growth;
        var age = r.age_days === null ? 365 : r.age_days;
        var mm = s.matFloor + (1 - s.matFloor) * Math.min(age, 730) / 730;
        var hair = r.change_7d === null ? 0.95 : 1;
        var v = Math.max(1, Math.round(r.tvl_usd * s.base * gm * mm * r.breadth_multiplier * hair));
        var c = {}; for (var k in r) c[k] = r[k];
        c.implied_value_usd = v; c.sandbox = true;
        return c;
      });
      rows.sort(function (a, b) { return b.implied_value_usd - a.implied_value_usd || (a.slug < b.slug ? -1 : 1); });
      rows.forEach(function (r, i) { r.rank = i + 1; });
    }
    var q = state.q.toLowerCase();
    rows = rows.filter(function (r) {
      if (q && r.name.toLowerCase().indexOf(q) < 0 && r.slug.toLowerCase().indexOf(q) < 0) return false;
      if (state.cat && r.category !== state.cat) return false;
      if (state.chain && r.chains.indexOf(state.chain) < 0) return false;
      if (r.tvl_usd < state.minTvl) return false;
      return true;
    });
    var k = state.sortKey, d = state.sortDir;
    rows.sort(function (a, b) {
      var x = a[k], y = b[k];
      if (x === null || x === undefined) return 1;
      if (y === null || y === undefined) return -1;
      if (typeof x === 'string') return (x < y ? -1 : x > y ? 1 : 0) * d;
      return (x - y) * d;
    });
    return rows;
  }

  function renderBoard() {
    var rows = viewRows();
    var tb = $('rows');
    tb.innerHTML = '';
    rows.forEach(function (r) {
      var tr = document.createElement('tr');
      if (state.selected === r.slug) tr.className = 'sel';
      var chg = r.change_7d === null ? '<span>—</span>' :
        '<span class="' + (r.change_7d >= 0 ? 'pos' : 'neg') + '">' + pct(r.change_7d) + '</span>';
      tr.innerHTML =
        '<td class="num">' + r.rank + '</td>' +
        '<td class="name">' + esc(r.name) + '</td>' +
        '<td>' + esc(r.category || '—') + '</td>' +
        '<td>' + esc(r.chains.slice(0, 3).join(', ') || '—') + '</td>' +
        '<td class="num">' + money(r.tvl_usd) + '</td>' +
        '<td class="num">' + chg + '</td>' +
        '<td class="num">' + (r.age_days === null ? '—' : r.age_days + 'd') + '</td>' +
        '<td class="num">' + money(r.implied_value_usd) + '</td>';
      tr.addEventListener('click', function () { showDetail(r); });
      tb.appendChild(tr);
    });
    $('count').textContent = rows.length + ' of ' + R.rows.length + ' rows' +
      (state.sandbox ? ' — sandbox view, not the submitted board' : '');
  }

  function showDetail(r) {
    state.selected = r.slug;
    var chain = r.chains.length ? r.chains[0] : 'its main chain';
    $('detail').hidden = false;
    $('detailTitle').textContent = '#' + r.rank + ' — ' + r.name;
    $('detailFacts').innerHTML =
      '<div class="stat"><div class="k">TVL</div><div class="v">' + money(r.tvl_usd) + '</div></div>' +
      '<div class="stat"><div class="k">7-day change</div><div class="v">' + pct(r.change_7d) + '</div></div>' +
      '<div class="stat"><div class="k">Age</div><div class="v">' + (r.age_days === null ? 'unknown' : r.age_days + 'd') + '</div></div>' +
      '<div class="stat"><div class="k">Chains</div><div class="v">' + esc(r.chains.join(', ') || '—') + '</div></div>' +
      '<div class="stat"><div class="k">Implied value</div><div class="v">' + money(r.implied_value_usd) + '</div></div>';
    var base = r.tvl_usd * r.base_multiple;
    var rows = [
      ['TVL × base multiple', money(r.tvl_usd) + ' × ' + r.base_multiple.toFixed(4) + ' = ' + money(base)],
      ['Growth multiplier', (r.change_7d === null ? 'no 7-day change reported' : pct(r.change_7d) + ' clamped') + ' → ×' + r.growth_multiplier.toFixed(4)],
      ['Maturity multiplier', (r.age_days === null ? 'age unknown (365d prior)' : r.age_days + ' days') + ' → ×' + r.maturity_multiplier.toFixed(4)],
      ['Breadth multiplier', r.chains.length + ' chain' + (r.chains.length === 1 ? '' : 's') + ' → ×' + r.breadth_multiplier.toFixed(2)],
      ['Unknown-momentum haircut', r.change_7d === null ? '×0.95' : 'none'],
      ['Implied value', money(r.implied_value_usd)]
    ];
    $('detailModel').innerHTML = rows.map(function (x) {
      return '<tr><td>' + esc(x[0]) + '</td><td>' + esc(x[1]) + '</td></tr>';
    }).join('');
    $('detailSteps').innerHTML = farmSteps(r).map(function (s, i) {
      return '<li><b>Step ' + (i + 1) + '.</b> ' + esc(s.text) +
        ' <b>Cost:</b> ' + esc(s.cost) + '. <b>Time:</b> ' + esc(s.time) + '.</li>';
    }).join('');
    renderBoard();
    $('detail').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  /* ---- live tokens ---- */
  $('liveRows').innerHTML = R.live.map(function (p) {
    return '<tr><td>' + esc(p.name) + '</td><td>' + esc(p.category || '—') + '</td>' +
      '<td class="num">' + money(p.tvl_usd) + '</td>' +
      '<td class="num">' + money(p.mcap_usd) + '</td>' +
      '<td class="num">' + (p.mcap_tvl_ratio === null ? '—' : p.mcap_tvl_ratio.toFixed(3)) + '</td></tr>';
  }).join('');

  /* ---- controls ---- */
  $('q').addEventListener('input', function (e) { state.q = e.target.value; renderBoard(); });
  $('cat').addEventListener('change', function (e) { state.cat = e.target.value; renderBoard(); });
  $('chain').addEventListener('change', function (e) { state.chain = e.target.value; renderBoard(); });
  $('minTvl').addEventListener('change', function (e) { state.minTvl = +e.target.value; renderBoard(); });
  $('resetFilters').addEventListener('click', function () {
    state.q = ''; state.cat = ''; state.chain = ''; state.minTvl = 0;
    $('q').value = ''; $('cat').value = ''; $('chain').value = ''; $('minTvl').value = '0';
    renderBoard();
  });
  document.querySelectorAll('#board th').forEach(function (th) {
    th.addEventListener('click', function () {
      var k = th.getAttribute('data-sort');
      if (state.sortKey === k) state.sortDir = -state.sortDir;
      else { state.sortKey = k; state.sortDir = k === 'rank' ? 1 : -1; }
      renderBoard();
    });
  });

  /* ---- sandbox ---- */
  function readSandbox() {
    state.sandbox = {
      base: +$('sBase').value,
      growth: +$('sGrowth').value,
      matFloor: +$('sMat').value
    };
    $('vBase').textContent = state.sandbox.base.toFixed(2);
    $('vGrowth').textContent = state.sandbox.growth.toFixed(2);
    $('vMat').textContent = state.sandbox.matFloor.toFixed(2);
    renderBoard();
  }
  function setSandboxDefaults() {
    $('sBase').value = cal.base_multiple.toFixed(2);
    $('sGrowth').value = MODEL.growth_weight;
    $('sMat').value = MODEL.maturity_floor;
    state.sandbox = null;
    $('vBase').textContent = cal.base_multiple.toFixed(2);
    $('vGrowth').textContent = MODEL.growth_weight.toFixed(2);
    $('vMat').textContent = MODEL.maturity_floor.toFixed(2);
    renderBoard();
  }
  ['sBase', 'sGrowth', 'sMat'].forEach(function (id) {
    $(id).addEventListener('input', readSandbox);
  });
  $('resetModel').addEventListener('click', setSandboxDefaults);
  setSandboxDefaults();
  renderBoard();
})();
