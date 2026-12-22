// node --test tests/agent.test.js
const test=require('node:test'), assert=require('node:assert'), vm=require('node:vm'), fs=require('node:fs'), path=require('node:path');
const E=require('../Primordial/Web/js/engine.js'), A=require('../Primordial/Web/js/agent.js'), {BOTS}=require('./bots.js');
const web=path.join(__dirname,'../Primordial/Web'), read=f=>fs.readFileSync(path.join(web,f),'utf8');
const C=vm.runInNewContext(read('js/content.js')+';({LAB,PLAN,PIP,NOTES,RANK_TEXT,TROPHIES,STORY})');

// play whole games with several kinds of player and collect everything Pip says
function sessions(per){ const all=[]; const known=Object.fromEntries(E.CH.map(c=>[c.key,1]));
  for(let i=0;i<E.CH.length;i++) for(const bot of ['smart','random','grow','mutate','share']) for(let s=0;s<per;s++){
    const S=E.startChapter(i,E.makeRng(s*97+i),{diff:['easy','normal','hard'][s%3]}), r=E.makeRng(s+5), acts=[], said=[]; let mem=A.fresh();
    const look=(rep,prevStrike)=>{ const v=A.view(E,S,{rep,prevStrike,acts,known,novice:i===0&&s%2===0}), o=A.observe(v,mem); mem=o.mem; said.push({gen:S.gen,id:o.id,notes:o.notes,v}); };
    look(null,0); while(!S.over){ if(S.eventKey){ const p=E.odds(S).strike, q=E.resolveEvent(S,r()<.5?'a':'b'); look(q.rep,p); } const p=E.odds(S).strike,a=BOTS[bot](S,r); const rep=E.stepGen(S,a); acts.push(a); look(rep,p); }
    all.push({era:E.CH[i].key,said}); }
  return all; }
const ALL=sessions(30);

test('every rule fires in real games, and every field note can be earned',()=>{ const ids=new Set(ALL.flatMap(g=>g.said.map(x=>x.id))), notes=new Set(ALL.flatMap(g=>g.said.flatMap(x=>x.notes)));
  for(const r of A.RULES) assert.ok(ids.has(r.id),`${r.id} never fires`); assert.deepEqual([...notes].sort(),Object.keys(C.NOTES).sort()); });
test('Pip never repeats a remark before its cooldown is over',()=>{ const cool=Object.fromEntries(A.RULES.map(r=>[r.id,r.cool])); for(const g of ALL){ const last={}; for(const x of g.said){ if(!x.id) continue; if(x.id in last) assert.ok(x.gen-last[x.id]>=cool[x.id],`${x.id} again after ${x.gen-last[x.id]}`); last[x.id]=x.gen; } } });
test('Pip is pure: same input, same answer, and nothing is modified',()=>{ const S=E.startChapter(0,E.makeRng(3)); E.stepGen(S,'grow'); const v=A.view(E,S,{acts:['grow']}),mem=A.fresh(),a=JSON.stringify([v,mem]); assert.deepEqual(A.observe(v,mem),A.observe(v,mem)); assert.equal(JSON.stringify([v,mem]),a); });
test('Pip has words for every rule and era, asks questions, and names the best button only on Explorer',()=>{ const buttons=/\b(Grow|Share|Shelter)\b/;
  for(const r of A.RULES){ const l=C.PIP[r.id]; assert.ok(l,r.id); const lines=l.by?E.CH.map(c=>{ assert.ok(l.by[c.key],r.id+c.key); return l.by[c.key]; }):[l.t]; for(const t of lines) if(!/^teach|^empty/.test(r.id)) assert.ok(!buttons.test(t),`${r.id} gives the answer away: ${t}`); if(r.id!=='teachTap') for(const t of lines) assert.match(t,/\?/,r.id); if(l.by&&l.easy) for(const c of E.CH) assert.ok(l.easy[c.key]); } });
test('ranks: one per milestone, never lost, and not reachable by opening every era',()=>{
  const prog=(n,ok=0,three=0)=>A.progress(E,{best:Object.fromEntries(E.CH.slice(0,n).map((c,i)=>[c.key,{stars:i<three?3:1}])),lab:{found:Object.fromEntries(E.CH.slice(0,n).map(c=>[c.key,1])),ok:Object.fromEntries(E.CH.slice(0,ok).map(c=>[c.key,1]))}});
  assert.deepEqual([0,1,2,3,4,5,6,7,8].map(n=>A.rank(prog(n))),[0,1,2,3,4,4,5,6,6]); assert.equal(A.rank(prog(8,4,0)),6); assert.equal(A.rank(prog(8,3,1)),6); assert.equal(A.rank(prog(8,4,1)),7); assert.equal(A.rank(prog(0),5),5);
  assert.equal(A.rank(A.progress(E,{best:{},set:{open:true},reach:7})),0); assert.equal(A.rank(A.progress(E,{best:{soup:{stars:3}}})),0,'an old save without a notebook still loads');
  assert.deepEqual(A.RANKS.map(r=>r.id),Object.keys(C.RANK_TEXT)); assert.equal(A.RANKS.length,7); });
test('every experiment has one supported answer and an explanation for each other one',()=>{ assert.deepEqual(Object.keys(C.LAB),E.CH.map(c=>c.key));
  const one=o=>{ assert.equal(o.filter(x=>x[1]).length,1); o.filter(x=>!x[1]).forEach(x=>assert.ok(x[2]&&x[2].length>20,x[0])); };
  for(const [k,L] of Object.entries(C.LAB)){ assert.ok(L.v.length>=2,k); L.v.forEach(v=>{ assert.equal(v.opts.length,3); one(v.opts); assert.match(v.q,/\?$/); }); const [q,...a]=L.read; assert.match(q,/\?$/); assert.equal(a.filter(x=>x[1]).length,1); assert.ok(L.src&&L.found&&L.edge&&L.link&&L.name); assert.ok(E.EDGES[k],k); } one(C.PLAN.opts); });
test('random wobble in the example numbers never changes what the bars say',()=>{ for(const [k,L] of Object.entries(C.LAB)) for(const a of L.chart.bars) for(const b of L.chart.bars) if(a[1]>b[1]*1.25+3) assert.ok(a[1]*(1-a[2])>b[1]*(1+b[2]),`${k}: ${a[0]} and ${b[0]}`); });
test('nothing in the game calls out to the network, and every script is cached for offline play',()=>{ const html=read('index.html'),sw=read('sw.js'); for(const [,f] of html.matchAll(/<script src="([^"]+)"/g)) assert.ok(sw.includes(`'${f}'`),f+' missing from sw.js');
  for(const f of fs.readdirSync(path.join(web,'js'))){ const code=read('js/'+f).replace(/^\s*\/\/.*$/gm,''); assert.ok(!/\bfetch\(|XMLHttpRequest|WebSocket|sendBeacon|import\(/.test(code),f); if(f==='agent.js'||f==='engine.js') assert.ok(!/Math\.random|Date\.now|document\./.test(code),f+' must stay pure'); } });
