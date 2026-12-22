// node --test tests/engine.test.js
const test = require('node:test'),
  assert = require('node:assert');
const E = require('../Primordial/Web/js/engine.js');
const { CH, TRAITS, EVENTS, makeRng, startChapter, stepGen, resolveEvent, canAct, odds, mods } = E;
const { rate, BOTS } = require('./bots.js');
const run = (i, seed, opt) => {
  const S = startChapter(i, makeRng(seed), opt),
    r = makeRng(seed + 1),
    log = [];
  while (!S.over) {
    if (S.eventKey) resolveEvent(S, r() < 0.5 ? 'a' : 'b');
    const a = BOTS.random(S, r);
    stepGen(S, a);
    log.push([a, S.cells.length, S.hosts.length, S.energy]);
  }
  return { S, log };
};

test('same seed and choices replay identically', () => {
  for (let i = 0; i < CH.length; i++) assert.deepEqual(run(i, 42).log, run(i, 42).log);
});
test('invariants hold in every era, with every trait and difficulty', () => {
  const keys = Object.keys(TRAITS);
  for (let i = 0; i < CH.length; i++)
    for (let s = 0; s < 120; s++) {
      const S = startChapter(i, makeRng(s), {
          traits: [keys[s % 9], keys[(s + 4) % 9]],
          diff: ['easy', 'normal', 'hard'][s % 3],
        }),
        r = makeRng(s + 7);
      while (!S.over) {
        if (S.eventKey) {
          assert.ok(EVENTS[S.eventKey]);
          resolveEvent(S, r() < 0.5 ? 'a' : 'b');
          assert.ok(S.cells.length >= 1);
        }
        const m = mods(S),
          o = odds(S);
        for (const v of Object.values(o)) assert.ok(v >= 0 && v <= 1, JSON.stringify(o));
        stepGen(S, BOTS.random(S, r));
        assert.ok(S.energy >= 0 && S.energy <= m.maxE);
        assert.ok(S.cells.length <= m.cap);
        assert.equal(new Set(S.cells.map((c) => c.id)).size, S.cells.length);
        assert.ok(S.gen <= CH[i].gens);
      }
      const R = E.result(S);
      assert.equal(R.stars > 0, S.over === 'win');
      if (S.over === 'win') assert.ok(R.k >= CH[i].win);
    }
});
test('actions cost energy and are refused without it', () => {
  const S = startChapter(0, makeRng(1), { noEvents: true });
  S.energy = 0;
  assert.equal(canAct(S, 'mutate'), false);
  assert.equal(stepGen(S, 'share'), null);
  assert.equal(S.gen, 0);
  stepGen(S, 'grow');
  assert.equal(S.energy, 1);
});
test('the odds on the buttons match what happens', () => {
  // Share in The Great Swap
  let got = 0,
    n = 0;
  for (let s = 0; s < 3000; s++) {
    const S = startChapter(1, makeRng(s), { noEvents: true });
    const p = odds(S).share;
    n += S.cells.length * p;
    got += stepGen(S, 'share').got.length;
  }
  assert.ok(Math.abs(got / n - 1) < 0.06, `share ${got}/${n}`);
  // Mutate in The Soup
  got = n = 0;
  for (let s = 0; s < 3000; s++) {
    const S = startChapter(0, makeRng(s), { noEvents: true });
    const p = odds(S).luckyMut;
    const r = stepGen(S, 'mutate');
    got += r.gained.length;
    n += r.born * p;
  }
  assert.ok(Math.abs(got / n - 1) < 0.1, `mutate ${got}/${n}`);
  // the forecast in the last turns
  got = n = 0;
  for (let s = 0; s < 2000; s++) {
    const S = startChapter(1, makeRng(s), { noEvents: true });
    for (let k = 0; k < 5; k++) stepGen(S, 'grow');
    if (S.over) continue;
    const p = odds(S).strikeSheltered;
    const r = stepGen(S, 'shelter');
    if (!r) continue;
    const risk = S.cells.filter((c) => !c.g.has('shield')).length + r.died;
    got += r.died;
    n += risk * p;
  }
  assert.ok(Math.abs(got / n - 1) < 0.06, `strike ${got}/${n}`);
});
test('the daily challenge is stable for a date and varies between dates', () => {
  assert.deepEqual(E.dailyPlan('2026-01-01'), E.dailyPlan('2026-01-01'));
  const set = new Set();
  for (let d = 1; d <= 28; d++) {
    const p = E.dailyPlan('2026-02-' + d);
    assert.equal(new Set(p.eras).size, 3);
    set.add(p.eras.join() + p.traits.join());
  }
  assert.ok(set.size > 20);
});
test('no era can be won most of the time by blind clicking, and planning always beats it', () => {
  CH.forEach((c, i) => {
    const smart = rate(i, 'smart', 400).win,
      rnd = rate(i, 'random', 400).win;
    assert.ok(rnd < 0.6, `${c.key} random ${rnd}`);
    assert.ok(smart > rnd + 0.1, `${c.key} smart ${smart} random ${rnd}`);
  });
});
test('difficulty levels are ordered', () => {
  CH.forEach((c, i) => {
    const [a, b, h] = ['easy', 'normal', 'hard'].map((diff) => rate(i, 'smart', 400, { diff }).win);
    assert.ok(a > b && b > h, `${c.key} ${a} ${b} ${h}`);
  });
});
test('no single button beats planning in any era', () => {
  CH.forEach((c, i) => {
    const plan = rate(i, 'smart', 500).win;
    for (const b of ['grow', 'share', 'mutate', 'shelter']) {
      const w = rate(i, b, 500).win;
      assert.ok(plan > w + 0.03, `${c.key} plan ${plan} ${b} ${w}`);
    }
  });
});
test('a supported hypothesis helps, and an unsupported one never makes an era unwinnable', () => {
  let up = 0;
  CH.forEach((c, i) => {
    const [ok, none, bad] = [{ lab: { ok: true } }, {}, { lab: { ok: false } }].map(
      (o) => rate(i, 'smart', 1500, o).win,
    );
    up += ok - none;
    assert.ok(ok > none, `${c.key} ok ${ok} none ${none}`);
    assert.ok(bad > none * 0.8, `${c.key} bad ${bad} none ${none}`);
  });
  assert.ok(up / CH.length > 0.03, `average gain ${up / CH.length}`);
});
test('lab effects show up in the odds, and no experiment means no effect', () => {
  const at = (i, lab) =>
    startChapter(i, makeRng(9), { noEvents: true, ...(lab === undefined ? {} : { lab }) });
  CH.forEach((c, i) => {
    const a = at(i),
      n = at(i, null),
      ok = at(i, { ok: true }),
      bad = at(i, { ok: false });
    assert.deepEqual(odds(a), odds(n));
    assert.equal(a.energy, n.energy);
    assert.equal(bad.energy, a.energy - 1);
    assert.deepEqual(odds(bad), odds(a));
    const e = E.EDGES[c.key];
    if (e.share && !c.hosts) assert.ok(odds(ok).share > odds(a).share);
    if (e.gain) {
      assert.ok(odds(ok).lucky > odds(a).lucky);
      assert.equal(odds(ok).luckyMut, odds(a).luckyMut);
    }
    if (e.founder) assert.ok(ok.cells.some((x) => x.g.has(e.founder)));
    if (e.kill) assert.ok(mods(ok).kill < mods(a).kill);
  });
  assert.ok(E.dailyPlan('2026-01-01').lab === undefined);
});
test('broken cells do not count as carriers, and damage makes Mutate riskier', () => {
  const S = startChapter(0, makeRng(1), { noEvents: true });
  S.cells.forEach((x) => x.g.add('tool'));
  assert.equal(E.carriers(S), S.cells.length);
  const before = odds(S).brokenMut;
  S.cells[0].bad = S.cells[1].bad = true;
  assert.equal(E.carriers(S), S.cells.length - 2);
  assert.ok(odds(S).brokenMut > before);
});
