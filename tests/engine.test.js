// node --test tests/engine.test.js
const test=require('node:test'), assert=require('node:assert');
const E=require('../Primordial/Web/js/engine.js'); const {CH,TRAITS,EVENTS,makeRng,startChapter,stepGen,resolveEvent,canAct,odds,mods}=E;
const {rate,BOTS}=require('./bots.js');
const run=(i,seed,opt)=>{ const S=startChapter(i,makeRng(seed),opt),r=makeRng(seed+1),log=[]; while(!S.over){ if(S.eventKey) resolveEvent(S,r()<.5?'a':'b'); const a=BOTS.random(S,r); stepGen(S,a); log.push([a,S.cells.length,S.hosts.length,S.energy]); } return {S,log}; };

test('same seed and choices replay identically',()=>{ for(let i=0;i<CH.length;i++) assert.deepEqual(run(i,42).log,run(i,42).log); });
test('invariants hold in every era, with every trait and difficulty',()=>{
  const keys=Object.keys(TRAITS);
  for(let i=0;i<CH.length;i++) for(let s=0;s<120;s++){ const S=startChapter(i,makeRng(s),{traits:[keys[s%9],keys[(s+4)%9]],diff:['easy','normal','hard'][s%3]}),r=makeRng(s+7);
    while(!S.over){ if(S.eventKey){ assert.ok(EVENTS[S.eventKey]); resolveEvent(S,r()<.5?'a':'b'); assert.ok(S.cells.length>=1); }
      const m=mods(S),o=odds(S); for(const v of Object.values(o)) assert.ok(v>=0&&v<=1,JSON.stringify(o));
      stepGen(S,BOTS.random(S,r)); assert.ok(S.energy>=0&&S.energy<=m.maxE); assert.ok(S.cells.length<=m.cap); assert.equal(new Set(S.cells.map(c=>c.id)).size,S.cells.length); assert.ok(S.gen<=CH[i].gens); }
    const R=E.result(S); assert.equal(R.stars>0,S.over==='win'); if(S.over==='win') assert.ok(R.k>=CH[i].win); } });
test('actions cost energy and are refused without it',()=>{ const S=startChapter(0,makeRng(1),{noEvents:true}); S.energy=0; assert.equal(canAct(S,'mutate'),false); assert.equal(stepGen(S,'share'),null); assert.equal(S.gen,0); stepGen(S,'grow'); assert.equal(S.energy,1); });
test('the odds on the buttons match what happens',()=>{
  // Share in The Great Swap
  let got=0,n=0; for(let s=0;s<3000;s++){ const S=startChapter(1,makeRng(s),{noEvents:true}); const p=odds(S).share; n+=S.cells.length*p; got+=stepGen(S,'share').got.length; } assert.ok(Math.abs(got/n-1)<.06,`share ${got}/${n}`);
  // Mutate in The Soup
  got=n=0; for(let s=0;s<3000;s++){ const S=startChapter(0,makeRng(s),{noEvents:true}); const p=odds(S).luckyMut; const r=stepGen(S,'mutate'); got+=r.gained.length; n+=r.born*p; } assert.ok(Math.abs(got/n-1)<.1,`mutate ${got}/${n}`);
  // the forecast in the last turns
  got=n=0; for(let s=0;s<2000;s++){ const S=startChapter(1,makeRng(s),{noEvents:true}); for(let k=0;k<5;k++) stepGen(S,'grow'); if(S.over) continue; const p=odds(S).strikeSheltered; const r=stepGen(S,'shelter'); if(!r) continue; const risk=S.cells.filter(c=>!c.g.has('shield')).length+r.died; got+=r.died; n+=risk*p; } assert.ok(Math.abs(got/n-1)<.06,`strike ${got}/${n}`); });
test('the daily challenge is stable for a date and varies between dates',()=>{ assert.deepEqual(E.dailyPlan('2026-01-01'),E.dailyPlan('2026-01-01')); const set=new Set(); for(let d=1;d<=28;d++){ const p=E.dailyPlan('2026-02-'+d); assert.equal(new Set(p.eras).size,3); set.add(p.eras.join()+p.traits.join()); } assert.ok(set.size>20); });
test('no era can be won most of the time by blind clicking, and planning always beats it',()=>{ CH.forEach((c,i)=>{ const smart=rate(i,'smart',400).win,rnd=rate(i,'random',400).win; assert.ok(rnd<.6,`${c.key} random ${rnd}`); assert.ok(smart>rnd+.1,`${c.key} smart ${smart} random ${rnd}`); }); });
test('difficulty levels are ordered',()=>{ CH.forEach((c,i)=>{ const [a,b,h]=['easy','normal','hard'].map(diff=>rate(i,'smart',400,{diff}).win); assert.ok(a>b&&b>h,`${c.key} ${a} ${b} ${h}`); }); });
