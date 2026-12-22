// ===================== RESEARCH AGENT =====================
// Dr. Phage-Bot, the scientist's research agent. A fixed list of rules, not an AI: no network, no randomness,
// no DOM. It looks at the state of the game and returns at most one remark per turn.
// Career ranks live here too, because they are also pure rules over the saved progress.
// The words are in content.js (BOT, NOTES, RANK_TEXT); this file only decides what and when.
(function (root) {
  'use strict';

  // A plain summary of the game for the rules below, so they never touch the live state.
  function view(ENG, S, x = {}) {
    const c = ENG.CH[S.ch],
      hosts = !!c.hosts;
    return {
      era: c.key,
      gen: S.gen,
      gens: c.gens,
      over: !!S.over,
      win: c.win,
      hosts,
      canShare: !!c.shareGene || hosts,
      n: S.cells.length,
      cap: ENG.mods(S).cap,
      energy: S.energy,
      maxE: ENG.mods(S).maxE,
      carriers: hosts
        ? S.cells.filter((q) => q.g.has(c.carrier) && !q.bad).length
        : ENG.carriers(S),
      have: hosts ? ENG.hostsWon(S) : ENG.carriers(S),
      half: S.cells.filter((q) => q.g.has('half') && !q.g.has(c.need)).length,
      bad: S.cells.filter((q) => q.bad).length,
      hist: S.hist.map((h) => ({ n: h.n, k: hosts ? h.hk : h.k })),
      odds: ENG.odds(S),
      shares: S.stats.acts.share || 0,
      prevStrike: x.prevStrike || 0,
      acts: x.acts || [],
      rep: x.rep || null,
      known: x.known || {},
      novice: !!x.novice,
    };
  }
  const back = (v, i) => v.hist[Math.max(0, v.hist.length - 1 - i)];
  const same3 = (v) => {
    const a = v.acts.slice(-3);
    return a.length === 3 && a.every((q) => q === a[0]);
  };

  // Does the situation match the experiment the player has already logged for this era?
  const RECALL = {
    soup: (v) => v.have === 0 && v.gen >= 2,
    swap: (v) => v.shares === 0 && v.gen >= 2,
    nitro: (v) => v.half > 0 && v.have === 0,
    oxygen: (v) => v.odds.strike > 0.35 && v.have < v.n * 0.5,
    merger: (v) => v.carriers >= 2 && v.have === 0,
    together: (v) => v.have >= 1 && v.have < v.win,
    land: (v) => v.gen >= 2 && v.have < v.win,
    today: (v) => v.odds.strike > 0.5 && v.have < v.win,
  };

  // p: priority. 5 and up may speak every turn; lower ones wait for a quiet moment.
  // cool: turns before the same remark can come back. note: field note this situation proves.
  const RULES = [
    {
      id: 'lost',
      p: 9,
      cool: 4,
      note: 'drift',
      when: (v) => v.gen > 0 && !v.hosts && v.have === 0 && back(v, 1).k > 0,
    },
    {
      id: 'first',
      p: 8,
      cool: 99,
      note: 'variation',
      when: (v) => !!v.rep && v.rep.gained.length > 0 && (v.hosts || back(v, 1).k === 0),
    },
    { id: 'flow', p: 8, cool: 99, note: 'flow', when: (v) => !!v.rep && v.rep.got.length > 0 },
    {
      id: 'risk',
      p: 7,
      cool: 3,
      when: (v) =>
        v.gen > 0 && v.have < v.win && v.odds.strike >= 0.3 && v.odds.strike - v.prevStrike >= 0.18,
    },
    {
      id: 'luck',
      p: 6,
      cool: 4,
      note: 'drift',
      when: (v) =>
        !!v.rep && (v.rep.virus >= 3 || (v.rep.event === 'slide' && v.rep.deaths.length >= 3)),
    },
    { id: 'load', p: 6, cool: 4, note: 'load', when: (v) => v.bad >= 3 && v.bad >= v.n * 0.3 },
    {
      id: 'hid',
      p: 6,
      cool: 5,
      note: 'timing',
      when: (v) => !!v.rep && v.rep.act === 'shelter' && v.rep.kp > 0.1,
    },
    { id: 'brief', p: 5, cool: 99, when: (v) => v.gen === 0 },
    { id: 'teachRisk', p: 5, cool: 99, when: (v) => v.novice && v.gen === 1 },
    { id: 'teachMutate', p: 5, cool: 99, when: (v) => v.novice && v.gen === 2 },
    { id: 'teachTap', p: 5, cool: 99, when: (v) => v.novice && v.gen === 3 },
    {
      id: 'sweep',
      p: 4,
      cool: 4,
      note: 'selection',
      when: (v) =>
        v.gen >= 2 &&
        v.have >= 4 &&
        back(v, 2).k > 0 &&
        v.have / v.n >= (2 * back(v, 2).k) / back(v, 2).n,
    },
    { id: 'short', p: 4, cool: 99, when: (v) => v.gens - v.gen === 2 && v.have < v.win },
    {
      id: 'empty',
      p: 4,
      cool: 3,
      when: (v) => v.gen > 0 && v.energy === 0 && v.odds.strike >= 0.25,
    },
    { id: 'recall', p: 3, cool: 4, when: (v) => v.known[v.era] && RECALL[v.era](v) },
    { id: 'repeat', p: 3, cool: 3, when: (v) => same3(v) && v.have <= back(v, 3).k },
    {
      id: 'enough',
      p: 2,
      cool: 99,
      when: (v) => v.gen > 0 && v.have >= v.win && v.gen < v.gens - 1,
    },
    { id: 'full', p: 2, cool: 5, when: (v) => v.n >= v.cap && v.have < v.n },
  ].sort((a, b) => b.p - a.p);

  const fresh = () => ({ last: {}, spoke: -9 });
  // (what the game looks like, what it said before) -> one remark or null, every field note proven, new memory
  function observe(v, mem = fresh()) {
    const hits = v.over && v.gen < v.gens ? [] : RULES.filter((r) => r.when(v)),
      notes = [...new Set(hits.filter((r) => r.note).map((r) => r.note))];
    const pick = v.over
      ? null
      : hits.find(
          (r) =>
            v.gen - (r.id in mem.last ? mem.last[r.id] : -99) >= r.cool &&
            (r.p >= 5 || v.gen - mem.spoke >= 2),
        );
    if (!pick) return { id: null, notes, mem };
    return { id: pick.id, notes, mem: { last: { ...mem.last, [pick.id]: v.gen }, spoke: v.gen } };
  }

  // ---------- career ranks ----------
  // done: eras that are both won and have their phage discovery logged. supported: eras with a supported hypothesis.
  // The dilemmas have two answers, so guessing alone gets about 4 of 8. Six takes some thought.
  const RANKS = [
    { id: 'er1', done: 1 },
    { id: 'er2', done: 2 },
    { id: 'er3', done: 3 },
    { id: 'jr', done: 4 },
    { id: 'sr1', done: 6 },
    { id: 'sr2', done: 7 },
    { id: 'dist', done: 8, supported: 6, three: 1 },
  ];
  function progress(ENG, D) {
    const lab = D.lab || {},
      found = lab.found || {},
      ok = lab.ok || {},
      best = D.best || {};
    const won = ENG.CH.filter((c) => best[c.key] && best[c.key].stars > 0);
    return {
      done: won.filter((c) => found[c.key]).length,
      supported: ENG.CH.filter((c) => ok[c.key]).length,
      three: won.filter((c) => best[c.key].stars === 3).length,
    };
  }
  const meets = (r, p) => ['done', 'supported', 'three'].every((k) => p[k] >= (r[k] || 0));
  // 0 means no rank yet. A rank, once earned, is never taken away.
  function rank(p, had = 0) {
    let n = 0;
    while (n < RANKS.length && meets(RANKS[n], p)) n++;
    return Math.max(n, had);
  }

  const api = { view, observe, fresh, RULES, RECALL, RANKS, progress, rank };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.AGENT = api;
})(typeof window !== 'undefined' ? window : globalThis);
