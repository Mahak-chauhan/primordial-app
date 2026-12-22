// ===================== ENGINE =====================
// Pure game rules: no DOM, no audio, no Math.random. Everything random comes from the
// seeded generator in S.rng, so the same seed and the same choices replay identically
// (the daily challenge and the tests rely on that).
(function (root) {
  'use strict';

  const GENES = {
    tool: { name: 'food-maker gene', real: 'biosynthesis genes (his, trp and others)' },
    shield: { name: 'heat-shield gene', real: 'heat-shock chaperones, reverse gyrase' },
    half: { name: 'half nitrogen gene', real: 'an ancestor of nifD and nifK' },
    nif: { name: 'nitrogen-grabber gene', real: 'nifHDK, the nitrogenase genes' },
    oxy: { name: 'oxygen-armor gene', real: 'superoxide dismutase, catalase' },
    pump: { name: 'power-sharing gene', real: 'ATP/ADP carrier' },
    glue: { name: 'cell-glue gene', real: 'cadherins and other adhesion genes' },
    sig: { name: 'handshake gene', real: 'symbiosis signalling genes' },
    pal: { name: 'sun-shield gene', real: 'PAL, phenylalanine ammonia-lyase' },
    res: {
      name: 'antibiotic-resistance gene',
      real: 'drug pumps, beta-lactamase and others, often on plasmids',
    },
  };

  const ramp = (from, pow, top) => (g, G) =>
    g <= from ? 0 : g >= G ? 1 : Math.pow((g - from) / (G - from), pow) * top;

  // win: how many carriers (or saved hosts) must be alive at the end. One lucky cell is not a population.
  // need: gene that saves you. mGain: chance per copy of a useful mistake.
  // share: chance per cell (or per host). hosts: other organisms you must pass a gene to.
  // carrier: gene a cell needs before it can pass anything to a host.
  const CH = [
    {
      key: 'soup',
      era: '4 billion years ago',
      title: 'The Soup',
      need: 'tool',
      gens: 8,
      start: 6,
      startGenes: [],
      cap: 40,
      mGain: 0.03,
      gain: (g) => (g.has('tool') ? null : 'tool'),
      share: 0.12,
      shareGene: null,
      virus: 0.12,
      meter: { label: 'Food left', col: '#ffd23f', invert: true },
      kill: ramp(3, 2, 0.7),
      win: 5,
      stars: [10, 17],
    },
    {
      key: 'swap',
      era: '3.8 billion years ago',
      title: 'The Great Swap',
      need: 'shield',
      gens: 8,
      start: 6,
      startGenes: ['tool'],
      cap: 40,
      mGain: 0.004,
      gain: (g) => (g.has('shield') ? null : 'shield'),
      share: 0.1,
      shareGene: 'shield',
      virus: 0.2,
      neighbors: true,
      meter: { label: 'Heat', col: '#ff7a4d' },
      kill: ramp(2, 1.5, 0.75),
      win: 6,
      stars: [14, 26],
    },
    {
      key: 'nitro',
      era: '3 billion years ago',
      title: 'Nitrogen Famine',
      need: 'nif',
      gens: 9,
      start: 8,
      startGenes: ['tool', 'shield'],
      cap: 40,
      mGain: 0.125,
      gain: (g) => (g.has('nif') ? null : g.has('half') ? 'nif' : 'half'),
      share: 0.12,
      shareGene: null,
      virus: 0.15,
      meter: { label: 'Nitrogen left', col: '#9be3ff', invert: true },
      kill: ramp(3, 2, 0.7),
      win: 4,
      stars: [8, 16],
    },
    {
      key: 'oxygen',
      era: '2.4 billion years ago',
      title: 'The Oxygen Crisis',
      need: 'oxy',
      gens: 8,
      start: 8,
      startGenes: ['tool', 'shield', 'nif'],
      cap: 40,
      mGain: 0.012,
      gain: (g) => (g.has('oxy') ? null : 'oxy'),
      share: 0.065,
      shareGene: 'oxy',
      virus: 0.12,
      neighbors: true,
      // oxygen arrives in pulses, not in one smooth rise
      pulses: [3, 5, 7],
      meter: { label: 'Oxygen poison', col: '#7fe08a' },
      kill: (g, G, c) => (g >= G ? 1 : c.pulses.includes(g) ? 0.25 + 0.07 * g : 0),
      win: 6,
      stars: [14, 26],
    },
    {
      key: 'merger',
      era: '1.8 billion years ago',
      title: 'The Merger',
      need: 'pump',
      gens: 9,
      start: 8,
      startGenes: ['tool', 'shield', 'nif', 'oxy'],
      cap: 36,
      hosts: 5,
      hostKind: 'host',
      carrier: 'pump',
      mGain: 0.07,
      gain: (g) => (g.has('pump') ? null : 'pump'),
      share: 0.48,
      virus: 0.08,
      meter: { label: 'Oxygen in the water', col: '#8fd0ff' },
      kill: ramp(4, 1.8, 0.6),
      win: 2,
      stars: [3, 4],
    },
    {
      key: 'together',
      era: '800 million years ago',
      title: 'Stronger Together',
      need: 'glue',
      gens: 8,
      start: 12,
      startGenes: ['tool', 'shield', 'nif', 'oxy', 'pump'],
      cap: 40,
      mGain: 0.016,
      gain: (g) => (g.has('glue') ? null : 'glue'),
      share: 0.1,
      shareGene: null,
      virus: 0.12,
      clump: true,
      // the predator hunts from the start, and being in a group protects everyone in it a little
      meter: { label: 'Hungry predators', col: '#ff9ad0' },
      kill: (g, G) => (g <= 1 ? 0 : g >= G ? 1 : 0.18 + 0.07 * g),
      win: 8,
      stars: [16, 28],
    },
    {
      key: 'land',
      era: '500 million years ago',
      title: 'Onto Land',
      need: 'pal',
      gens: 8,
      start: 4,
      startGenes: ['tool', 'shield', 'nif', 'oxy', 'pal'],
      cap: 30,
      hosts: 5,
      hostKind: 'plant',
      carrier: 'pal',
      boost: 'sig',
      mGain: 0.05,
      gain: (g) => (g.has('sig') ? null : 'sig'),
      share: 0.2,
      virus: 0.1,
      meter: { label: 'UV sunlight', col: '#ffe066' },
      kill: ramp(2, 2, 0.75),
      win: 3,
      stars: [4, 5],
    },
    {
      key: 'today',
      era: 'Today',
      title: 'The Antibiotic',
      need: 'res',
      gens: 9,
      start: 10,
      startGenes: ['tool', 'shield', 'nif', 'oxy', 'pal'],
      cap: 40,
      doses: [4, 6, 9],
      mGain: 0.008,
      gain: (g) => (g.has('res') ? null : 'res'),
      share: 0.036,
      shareGene: 'res',
      virus: 0.1,
      neighbors: true,
      meter: { label: 'Antibiotic doses', col: '#ff7d8a' },
      kill: (g, G, c) => (c.doses.includes(g) ? (g === G ? 1 : 0.88) : 0),
      win: 6,
      stars: [14, 26],
    },
  ];

  // Each new era follows ONE branch of the family. Traits have an upside and a cost.
  const TRAITS = {
    careful: {
      name: 'Careful Copiers',
      up: 'Half as many broken copies',
      down: 'Slightly fewer lucky mistakes',
      real: 'Proofreading enzymes fix most copying errors.',
    },
    risky: {
      name: 'Risky Copiers',
      up: '60% more lucky mistakes',
      down: 'More broken copies',
      real: '"Mutator" strains with faulty DNA repair adapt faster but carry more damage.',
    },
    battery: {
      name: 'Big Batteries',
      up: 'Start each era with 2 extra energy, and store more',
      down: 'Start each era with 1 fewer cell',
      real: 'Many microbes store spare energy in granules inside the cell.',
    },
    grabber: {
      name: 'Gene Grabbers',
      up: '40% better at sharing',
      down: 'Viruses slip in more often',
      real: '"Competent" bacteria pull loose DNA straight out of their surroundings.',
    },
    memory: {
      name: 'Virus Memory',
      up: 'Viruses do 70% less harm',
      down: 'Slightly worse at sharing',
      real: 'CRISPR keeps snippets of old viruses to recognise them later. It can block useful DNA too.',
    },
    coat: {
      name: 'Tough Coat',
      up: 'Shelter protects twice as well',
      down: 'Energy store holds 1 less',
      real: 'Some bacteria wait out disaster as spores, wrapped in thick coats.',
    },
    twins: {
      name: 'Fast Dividers',
      up: '1 in 4 parents makes two copies',
      down: 'A few more broken copies',
      real: 'E. coli can divide about every 20 minutes in rich food.',
    },
    hardy: {
      name: 'Hardy Line',
      up: 'Nature is 15% less deadly to you',
      down: 'Lucky mistakes 10% rarer',
      real: 'General stress responses help cells through many kinds of trouble.',
    },
    crowd: {
      name: 'Close Living',
      up: 'Room for 10 more cells',
      down: 'Virus outbreaks hit a little harder',
      real: 'Biofilms pack microbes together. Infection spreads faster in a crowd.',
    },
  };

  const DIFF = {
    easy: { name: 'Explorer', kill: 0.65, gain: 1.8, share: 1.5 },
    normal: { name: 'Survivor', kill: 1, gain: 1, share: 1 },
    hard: { name: 'Extinction', kill: 1.25, gain: 0.72, share: 0.78 },
  };

  // A supported hypothesis in the lab earns the era's edge; an unsupported one costs a little energy.
  // Every edge flows through mods() or the founders, so the odds on the buttons stay true.
  const EDGES = {
    soup: { gain: 1.4 },
    swap: { share: 1.2 },
    nitro: { founder: 'half' },
    oxygen: { kill: 0.8 },
    merger: { share: 1.2 },
    together: { cap: 10, gain: 1.5 },
    land: { founder: 'sig' },
    today: { share: 1.25 },
  };

  const COST = { grow: -1, share: 1, mutate: 2, shelter: 1 };
  const M_BREAK = 0.2;
  const LOAD = 1.5; // mutation load: the more broken cells there already are, the more new copies Mutate breaks

  function makeRng(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(a, R) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(R() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function hashStr(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  // All numbers the traits and difficulty change live here, so the buttons can show the real odds.
  function mods(S) {
    const t = S.traits,
      c = CH[S.ch],
      d = DIFF[S.diff];
    const has = (k) => t.includes(k);
    let brk = M_BREAK,
      gain = c.mGain * d.gain,
      share = c.share * d.share,
      virus = c.virus,
      harm = 1,
      kill = d.kill,
      shelter = 0.4;
    let cap = c.cap,
      maxE = 6,
      startE = 2,
      twins = 0,
      start = c.start;
    if (has('careful')) {
      brk *= 0.5;
      gain *= 0.88;
    }
    if (has('risky')) {
      gain *= 1.6;
      brk += 0.08;
    }
    if (has('battery')) {
      startE += 2;
      maxE += 2;
      start -= 1;
    }
    if (has('grabber')) {
      share *= 1.4;
      virus *= 1.25;
    }
    if (has('memory')) {
      harm *= 0.3;
      share *= 0.92;
    }
    if (has('coat')) {
      shelter = 0.2;
      maxE -= 1;
    }
    if (has('twins')) {
      twins = 0.25;
      brk += 0.04;
    }
    if (has('hardy')) {
      kill *= 0.85;
      gain *= 0.9;
    }
    if (has('crowd')) {
      cap += 10;
      harm *= 1.2;
    }
    if (S.immune) harm = 0;
    let mutGain = gain * 4; // before the lab edge: the soup edge is about ordinary copying
    if (S.lab) {
      const e = S.lab.ok ? EDGES[c.key] : { startE: -1 };
      gain *= e.gain || 1;
      share *= e.share || 1;
      kill *= e.kill || 1;
      startE += e.startE || 0;
      cap += e.cap || 0;
    }
    const load = S.cells.length ? S.cells.filter((x) => x.bad).length / S.cells.length : 0;
    return {
      brk,
      gain,
      share,
      virus,
      harm,
      kill,
      shelter,
      cap,
      maxE,
      startE,
      twins,
      start,
      mutGain: Math.min(0.5, mutGain),
      mutBrk: Math.min(0.9, brk * 2.2 + LOAD * load),
    };
  }

  function startChapter(i, rng, opt = {}) {
    const c = CH[i];
    const S = {
      ch: i,
      gen: 0,
      over: null,
      nid: 1,
      cells: [],
      hosts: [],
      rng,
      traits: opt.traits || [],
      diff: opt.diff || 'normal',
      immune: false,
      lab: opt.lab || null,
      energy: 0,
      hist: [],
      stats: { born: 0, broke: 0, gained: 0, got: 0, virus: 0, died: 0, faded: 0, acts: {} },
      tree: {},
    };
    const m = mods(S);
    S.energy = m.startE;
    for (let k = 0; k < m.start; k++) addCell(S, new Set(c.startGenes), null);
    const f = S.lab && S.lab.ok && EDGES[c.key].founder;
    if (f) (S.cells[0].g.add(f), (S.cells[0].how[f] = { by: 'lab', turn: 0 }));
    if (c.hosts) for (let k = 0; k < c.hosts; k++) S.hosts.push({ id: S.nid++, g: new Set() });
    // one surprise on most eras; its turn and kind are fixed by the seed
    S.eventAt = 2 + Math.floor(rng() * (c.gens - 4));
    S.eventKey = null;
    S.eventSeen = [];
    S.event2At = rng() < 0.45 ? Math.min(c.gens - 1, S.eventAt + 2 + Math.floor(rng() * 2)) : -1;
    if (opt.noEvents) {
      S.eventAt = S.event2At = -1;
    }
    log(S);
    return S;
  }
  function addCell(S, g, parent, x = {}) {
    const cell = Object.assign(
      {
        id: S.nid++,
        g,
        parent: parent ? parent.id : null,
        gen: parent ? parent.gen + 1 : 0,
        turn: S.gen,
        bad: parent ? parent.bad : false,
        how: parent ? Object.assign({}, parent.how) : {},
      },
      x,
    );
    S.cells.push(cell);
    return cell;
  }
  // a broken cell cannot use its genes, so only healthy carriers count
  const carriers = (S) => {
    const c = CH[S.ch];
    return S.cells.filter((x) => x.g.has(c.need) && !x.bad).length;
  };
  const hostsWon = (S) => S.hosts.filter((h) => h.g.has(CH[S.ch].need)).length;
  function log(S) {
    S.hist.push({
      gen: S.gen,
      n: S.cells.length,
      k: carriers(S),
      h: S.hosts.length,
      hk: hostsWon(S),
    });
  }

  function meterLevel(S) {
    const c = CH[S.ch],
      marks = c.doses || c.pulses;
    if (marks) return marks.filter((d) => d <= S.gen).length / marks.length;
    return S.gen / c.gens;
  }
  // chance that a cell (or host) WITHOUT the gene dies on a given turn
  function killChance(S, gen, sheltered) {
    const c = CH[S.ch],
      m = mods(S);
    if (gen > c.gens) return 0;
    let k = c.kill(gen, c.gens, c);
    if (k < 1) k = Math.min(0.97, k * m.kill);
    // living in a group helps loners nearby too
    if (c.clump && k < 1 && S.cells.length) k *= 1 - (0.35 * carriers(S)) / S.cells.length;
    return sheltered ? k * m.shelter : k;
  }
  function hostPower(S) {
    // how strongly your colony can reach the hosts, 0..1.8
    const c = CH[S.ch];
    const w = S.cells.reduce(
      (a, x) => a + (x.bad || !x.g.has(c.carrier) ? 0 : c.boost && x.g.has(c.boost) ? 3 : 1),
      0,
    );
    return Math.min(1.8, w / (c.hostKind === 'host' ? 9 : 12));
  }
  // the odds shown on the buttons
  function odds(S) {
    const c = CH[S.ch],
      m = mods(S);
    return {
      lucky: m.gain,
      luckyMut: m.mutGain,
      broken: m.brk,
      brokenMut: m.mutBrk,
      share: c.hosts ? Math.min(0.95, m.share * hostPower(S)) : c.shareGene ? m.share : 0,
      virus: Math.min(1, m.virus * 2) * (m.harm ? 1 : 0),
      strike: killChance(S, S.gen + 1, false),
      strikeSheltered: killChance(S, S.gen + 1, true),
    };
  }
  const canAct = (S, a) => !S.over && COST[a] !== undefined && S.energy >= COST[a];

  function copyCells(S, rep, gainP, breakP, twins, part = 1, rough = false) {
    // rough: a failed copy also hurts the parent
    const c = CH[S.ch],
      R = S.rng,
      m = mods(S);
    for (const p of shuffle([...S.cells], R).slice(0, Math.ceil(S.cells.length * part))) {
      const n = twins && R() < twins ? 2 : 1;
      for (let k = 0; k < n; k++) {
        if (S.cells.length >= m.cap) {
          rep.crowded = true;
          return;
        }
        const d = addCell(S, new Set(p.g), p);
        const r = R();
        if (r < breakP) {
          if (!d.bad) {
            d.bad = true;
            rep.broke++;
          }
          if (rough) p.bad = true;
        } else if (r < breakP + gainP) {
          const ng = c.gain(d.g);
          if (ng) {
            d.g.add(ng);
            d.how[ng] = { by: 'mistake', turn: S.gen };
            rep.gained.push({ id: d.id, gene: ng });
          }
        }
        rep.born++;
        rep.births.push(d.id);
      }
    }
  }
  function removeCells(S, rep, ids) {
    const s = new Set(ids);
    rep.deaths.push(...ids);
    S.cells = S.cells.filter((x) => !s.has(x.id));
  }

  function stepGen(S, act) {
    if (!canAct(S, act)) return null;
    const c = CH[S.ch],
      R = S.rng,
      m = mods(S);
    const rep = {
      act,
      born: 0,
      broke: 0,
      gained: [],
      got: [],
      virus: 0,
      died: 0,
      faded: 0,
      hostsDied: 0,
      hostGot: 0,
      useless: 0,
      dose: false,
      pulse: false,
      crowded: false,
      births: [],
      deaths: [],
    };
    S.gen++;
    S.stats.acts[act] = (S.stats.acts[act] || 0) + 1;
    S.energy = Math.min(m.maxE, S.energy - COST[act]);

    if (act === 'grow') copyCells(S, rep, m.gain, m.brk, m.twins);
    if (act === 'mutate') copyCells(S, rep, m.mutGain, m.mutBrk, 0, 0.5, true);
    if (act === 'share') {
      if (c.hosts) {
        const p = Math.min(0.95, m.share * hostPower(S));
        for (const h of S.hosts)
          if (!h.g.has(c.need) && R() < p) {
            h.g.add(c.need);
            rep.hostGot++;
            rep.got.push({ id: h.id, gene: c.need });
          }
      } else
        for (const cell of S.cells)
          if (R() < m.share) {
            if (c.shareGene && !cell.g.has(c.shareGene)) {
              cell.g.add(c.shareGene);
              cell.how[c.shareGene] = { by: 'shared', turn: S.gen };
              rep.got.push({ id: cell.id, gene: c.shareGene });
            } else rep.useless++;
          }
      // shared DNA also mends broken copies
      for (const cell of S.cells)
        if (cell.bad && R() < 0.35) {
          cell.bad = false;
          rep.fixed = (rep.fixed || 0) + 1;
        }
      if (R() < Math.min(1, m.virus * 2) && m.harm > 0) {
        const hit = shuffle([...S.cells], R)
          .slice(0, Math.ceil(S.cells.length * 0.35))
          .filter(() => R() < 0.6 * m.harm);
        const spare = Math.max(0, Math.min(hit.length, S.cells.length - 2));
        const v = hit.slice(0, spare);
        rep.virus = v.length;
        if (v.length)
          removeCells(
            S,
            rep,
            v.map((x) => x.id),
          );
      }
    }
    // broken copies slowly fade out (natural selection against damage)
    const fade = act === 'shelter' ? 0.1 : 0.3;
    const faded = S.cells.filter((x) => x.bad && R() < fade);
    if (faded.length && faded.length < S.cells.length) {
      rep.faded = faded.length;
      removeCells(
        S,
        rep,
        faded.map((x) => x.id),
      );
    }

    // nature strikes
    const kp = killChance(S, S.gen, act === 'shelter');
    rep.kp = kp;
    rep.dose = !!(c.doses && c.doses.includes(S.gen));
    rep.pulse = !!(c.pulses && c.pulses.includes(S.gen));
    if (c.hosts) {
      const dead = S.hosts.filter((h) => !h.g.has(c.need) && R() < kp);
      rep.hostsDied = dead.length;
      rep.deaths.push(...dead.map((h) => h.id));
      S.hosts = S.hosts.filter((h) => !dead.includes(h));
    } else {
      const dead = S.cells.filter((x) => !x.g.has(c.need) && R() < kp);
      rep.died = dead.length;
      removeCells(
        S,
        rep,
        dead.map((x) => x.id),
      );
    }
    S.stats.born += rep.born;
    S.stats.broke += rep.broke;
    S.stats.gained += rep.gained.length;
    S.stats.got += rep.got.length;
    S.stats.virus += rep.virus;
    S.stats.died += rep.died + rep.hostsDied;
    S.stats.faded += rep.faded;
    log(S);
    settle(S);
    if (!S.over && (S.gen === S.eventAt || S.gen === S.event2At)) S.eventKey = pickEvent(S);
    return rep;
  }
  function settle(S) {
    const c = CH[S.ch],
      pool = c.hosts ? S.hosts : S.cells;
    if (!pool.length || !S.cells.length) S.over = 'lose';
    else if (S.gen >= c.gens)
      S.over = (c.hosts ? hostsWon(S) : carriers(S)) >= c.win ? 'win' : 'lose';
  }
  function result(S) {
    const c = CH[S.ch];
    const k = c.hosts ? hostsWon(S) : carriers(S);
    const stars = S.over !== 'win' ? 0 : k >= c.stars[1] ? 3 : k >= c.stars[0] ? 2 : 1;
    const mul = S.diff === 'hard' ? 1.5 : S.diff === 'easy' ? 0.7 : 1;
    const score =
      S.over !== 'win'
        ? Math.round(S.gen * 10 * mul)
        : Math.round(
            (200 + stars * 150 + (c.hosts ? k * 60 + S.cells.length * 4 : k * 10) + S.energy * 15) *
              mul,
          );
    return { stars, score, k, goal: c.stars };
  }

  // ---------- surprise events: every choice is a real trade-off ----------
  const pct = (S, f) => Math.max(1, Math.round(S.cells.length * f));
  function lose(S, rep, n) {
    const v = shuffle([...S.cells], S.rng).slice(0, Math.max(0, Math.min(n, S.cells.length - 1)));
    removeCells(
      S,
      rep,
      v.map((x) => x.id),
    );
    return v.length;
  }
  const cellsN = (n) => n + ' cell' + (n === 1 ? '' : 's');
  const EVENTS = {
    meteor: {
      title: 'Meteor strike!',
      icon: 'meteor',
      text: 'A space rock slams down nearby. The crater is hot, dangerous and full of fresh minerals.',
      a: {
        label: 'Swim to the crater',
        note: '+3 energy, but lose about 1 in 4 cells',
        run: (S, r) => {
          const n = lose(S, r, pct(S, 0.25));
          gainE(S, 3);
          return `The minerals gave you 3 energy. The heat took ${cellsN(n)}.`;
        },
      },
      b: {
        label: 'Stay deep',
        note: 'Nothing happens',
        run: () => 'Your cells waited in the dark until the water cleared.',
      },
      learn: 'Impacts brought destruction, and also metals and heat that microbes can live on.',
    },
    bloom: {
      title: 'A food bloom',
      icon: 'food',
      text: 'A warm current carries a rich patch of food right to your cells.',
      a: {
        label: 'Feast now',
        note: 'Every cell copies itself once',
        run: (S, r) => {
          const m = mods(S);
          copyCells(S, r, m.gain, m.brk, 0);
          return (
            `Your cells feasted and made ${r.born} copies.` +
            (r.gained.length ? ' A lucky mistake made a new gene!' : '')
          );
        },
      },
      b: {
        label: 'Save it up',
        note: '+3 energy',
        run: (S) => {
          gainE(S, 3);
          return 'You stored the food as 3 energy.';
        },
      },
      learn: 'Microbes often live in "feast or famine". Some grow fast, others save.',
    },
    phage: {
      title: 'Virus bloom!',
      icon: 'virus',
      text: 'The water is thick with viruses. They will find your colony.',
      a: {
        label: 'Scatter',
        note: 'Lose about 1 in 5 cells',
        run: (S, r) =>
          `Your cells spread out. The viruses still caught ${cellsN(lose(S, r, pct(S, 0.2)))}.`,
      },
      b: {
        label: 'Stand and learn',
        note: 'Lose about 2 in 5, then no virus can hurt you this era',
        run: (S, r) => {
          const n = lose(S, r, pct(S, 0.4));
          S.immune = true;
          return `${cellsN(n)} died. The survivors kept a piece of virus DNA and now recognise it.`;
        },
      },
      learn:
        'Bacteria really do this. The system is called CRISPR, and people now use it to edit genes.',
    },
    flare: {
      title: 'Solar storm',
      icon: 'sun',
      text: 'A blast of radiation reaches the surface. It damages DNA, and damage is also change.',
      a: {
        label: 'Ride it out at the surface',
        note: '1 in 5 cells breaks, but new genes become far more likely',
        run: (S, r) => {
          const c = CH[S.ch],
            m = mods(S);
          let b = 0;
          for (const x of S.cells) {
            const q = S.rng();
            if (q < 0.2) {
              if (!x.bad) {
                x.bad = true;
                b++;
              }
            } else if (q < 0.2 + m.gain * 4) {
              const g = c.gain(x.g);
              if (g) {
                x.g.add(g);
                x.how[g] = { by: 'radiation', turn: S.gen };
                r.gained.push({ id: x.id, gene: g });
              }
            }
          }
          return (
            `${cellsN(b)} got damaged DNA. ` +
            (r.gained.length
              ? `${cellsN(r.gained.length)} came out with a new gene!`
              : 'No lucky changes this time.')
          );
        },
      },
      b: {
        label: 'Dive deep',
        note: 'Costs 1 energy',
        run: (S) => {
          S.energy = Math.max(0, S.energy - 1);
          return 'Your cells dived below the radiation.';
        },
      },
      learn:
        'Radiation is one cause of mutations. Most do nothing or do harm. A few turn out to help.',
    },
    slide: {
      title: 'Mudslide!',
      icon: 'slide',
      text: 'The seabed gives way. Who lives has nothing to do with genes this time.',
      a: {
        label: 'Split into two groups',
        note: 'Lose about a third, for certain',
        run: (S, r) => `One group was buried. You lost ${cellsN(lose(S, r, pct(S, 0.33)))}.`,
      },
      b: {
        label: 'Stay together',
        note: 'Coin flip: lose nothing, or two thirds',
        run: (S, r) =>
          S.rng() < 0.5
            ? 'The mud slid past. Everyone lived!'
            : `The mud hit. You lost ${cellsN(lose(S, r, pct(S, 0.66)))}.`,
      },
      learn:
        'This is genetic drift. Sometimes survival is just luck, and a good gene can vanish anyway.',
    },
    loose: {
      title: 'Loose DNA',
      icon: 'cell',
      text: 'A dead colony has burst open. Its DNA is drifting through your cells.',
      a: {
        label: 'Use it for repairs',
        note: 'Mends every broken copy',
        run: (S) => {
          let n = 0;
          for (const x of S.cells)
            if (x.bad) {
              x.bad = false;
              n++;
            }
          return n
            ? `${cellsN(n)} used the spare DNA to fix broken genes.`
            : 'Nobody was broken, so the DNA went to waste.';
        },
      },
      b: {
        label: 'Eat it',
        note: '+2 energy',
        run: (S) => {
          gainE(S, 2);
          return 'DNA is food too. You gained 2 energy.';
        },
      },
      learn:
        'Bacteria take up loose DNA. Scientists still debate whether it is mostly for repair, for food or for new genes.',
    },
    strangers: {
      title: 'Strangers arrive',
      icon: 'share',
      text: 'A few distant cousins drift in. They are healthy, but who knows what they carry.',
      a: {
        label: 'Let them join',
        note: '+5 cells, but a 1 in 3 chance they bring a virus',
        run: (S, r) => {
          const c = CH[S.ch];
          const m = mods(S);
          let n = 0;
          for (let i = 0; i < 5 && S.cells.length < m.cap; i++) {
            const x = addCell(S, new Set(c.startGenes), null);
            r.births.push(x.id);
            n++;
          }
          let s = `${cellsN(n)} joined your family.`;
          if (S.rng() < 0.33 && !S.immune) {
            s += ` They were infected: ${cellsN(lose(S, r, pct(S, 0.3)))} died.`;
          }
          return s;
        },
      },
      b: {
        label: 'Keep your distance',
        note: 'Nothing happens',
        run: () => 'The strangers drifted away.',
      },
      learn: 'When groups mix, new gene versions arrive with them. That is called gene flow.',
    },
  };
  function gainE(S, n) {
    S.energy = Math.min(mods(S).maxE, S.energy + n);
  }
  function pickEvent(S) {
    const keys = Object.keys(EVENTS).filter((k) => !S.eventSeen.includes(k));
    const k = keys[Math.floor(S.rng() * keys.length)];
    S.eventSeen.push(k);
    return k;
  }
  function resolveEvent(S, choice) {
    const e = EVENTS[S.eventKey];
    if (!e) return null;
    const rep = {
      act: 'event',
      born: 0,
      broke: 0,
      gained: [],
      got: [],
      births: [],
      deaths: [],
      virus: 0,
      died: 0,
      hostsDied: 0,
      event: S.eventKey,
    };
    const text = e[choice].run(S, rep);
    S.stats.gained += rep.gained.length;
    S.stats.born += rep.born;
    S.eventKey = null;
    const h = S.hist[S.hist.length - 1];
    h.n = S.cells.length;
    h.k = carriers(S);
    return { rep, text, learn: e.learn };
  }
  function traitOffer(owned, rng, n = 3) {
    return shuffle(
      Object.keys(TRAITS).filter((k) => !owned.includes(k)),
      rng,
    ).slice(0, n);
  }

  // ---------- daily challenge: the same three eras for everyone on the same date ----------
  function dailyPlan(dateStr) {
    const seed = hashStr('primordial-' + dateStr),
      R = makeRng(seed);
    const eras = shuffle(
      CH.map((_, i) => i),
      R,
    )
      .slice(0, 3)
      .sort((a, b) => a - b);
    const traits = shuffle(Object.keys(TRAITS), R).slice(0, 2);
    return { seed, eras, traits, diff: 'normal' };
  }

  const api = {
    GENES,
    CH,
    TRAITS,
    DIFF,
    COST,
    EDGES,
    EVENTS,
    makeRng,
    hashStr,
    shuffle,
    mods,
    startChapter,
    stepGen,
    resolveEvent,
    canAct,
    odds,
    killChance,
    meterLevel,
    carriers,
    hostsWon,
    result,
    traitOffer,
    dailyPlan,
    hostPower,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ENG = api;
})(typeof window !== 'undefined' ? window : globalThis);
