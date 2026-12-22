// ===================== GAME FLOW & SCREENS =====================
(function(){
'use strict';
const {CH,GENES,TRAITS,DIFF,COST,EVENTS}=ENG;
const inApp=!!(window.webkit&&window.webkit.messageHandlers&&window.webkit.messageHandlers.haptic);
const T=s=>s.replace(/\[(\w+)\]/g,(m,k)=>GCOL[k]?geneBadge(k,21):ICONS[k]?iconSVG(k,18):m);
const pct=x=>x<=0?'0%':x<.01?'under 1%':x>=.995?'100%':Math.round(x*100)+'%';
const plural=(n,w)=>`${n} ${w}${n===1?'':'s'}`;

// ---------- saving (on this device only) ----------
const KEY='primordial.v2';
const blank=()=>({best:{},genes:[],ach:{},reach:0,run:null,daily:null,looked:0,coached:false,set:{music:.7,sfx:.8,muted:false,calm:matchMedia('(prefers-reduced-motion:reduce)').matches,open:false,diff:'normal'}});
let D=blank(); try{ const s=JSON.parse(localStorage.getItem(KEY)); if(s&&s.set){ const b=blank(); D=Object.assign(b,s,{set:Object.assign(b.set,s.set)}); } }catch(e){}
const save=()=>{ try{ localStorage.setItem(KEY,JSON.stringify(D)); }catch(e){} };

let S=null, ci=0, busy=false, mode={type:'title'}, losses=0, low=99, popGene=-1, closer=null, timers=0;
function haptic(k){ try{ if(inApp) window.webkit.messageHandlers.haptic.postMessage(k); else if(navigator.vibrate&&!D.set.muted) navigator.vibrate(k==='heavy'?40:k==='warning'?25:12); }catch(e){} }
const later=(f,ms)=>{ const t=timers; setTimeout(()=>{ if(t===timers) f(); },ms); }; // dropped if the player leaves the era

function award(k){ if(D.ach[k]) return; D.ach[k]=1; save(); const [n,d]=TROPHIES[k]; toast(iconSVG('trophy',26,'#ffcf5a'),n,d); SND.sfx('badge'); }
let toastT; function toast(icon,a,b){ $('toast').innerHTML=`${icon}<span><b>${a}</b><small>${b}</small></span>`; $('toast').classList.add('on'); clearTimeout(toastT); toastT=setTimeout(()=>$('toast').classList.remove('on'),3600); }

// ---------- cards ----------
let lastFocus=null;
function show(html,o={}){ if($('ov').classList.contains('hidden')) lastFocus=document.activeElement; closer=o.close||null; const p=$('pop'); p.className='card'+(o.wide?' wide':''); p.innerHTML=(closer?`<button class="x" data-x aria-label="Close">${iconSVG('close',20,'#12304a')}</button>`:'')+html;
  const h=p.querySelector('h2'); if(h){ h.id='popH'; p.setAttribute('aria-labelledby','popH'); }
  p.style.animation='none'; void p.offsetWidth; p.style.animation=''; $('ov').classList.remove('hidden'); p.scrollTop=0; hideInspect(); p.focus({preventScroll:true}); const x=p.querySelector('[data-x]'); if(x) x.onclick=closeCard; }
function hide(){ $('ov').classList.add('hidden'); closer=null; if(lastFocus&&lastFocus.focus) lastFocus.focus({preventScroll:true}); }
function closeCard(){ if(closer){ const c=closer; SND.sfx('back'); hide(); c(); } }
$('ov').addEventListener('click',e=>{ if(e.target===$('ov')) closeCard(); });
const on=(id,f)=>{ const b=$(id); if(b) b.onclick=()=>{ SND.sfx('tap'); f(); }; };
const starRow=(n,s=34,anim)=>`<div class="stars" role="img" aria-label="${n} of 3 stars">${[0,1,2].map(i=>`<span style="display:flex">${iconSVG('star',s,i<n?'#e9a820':'#d8d2c1').replace('<svg','<svg style="animation-delay:'+(anim?.35+i*.3:0)+'s"').replace(' style="vertical-align:-0.18em"','')}</span>`).join('')}</div>`;

// ---------- panels ----------
$('muteBtn').onclick=()=>{ D.set.muted=!D.set.muted; SND.setMuted(D.set.muted); drawMute(); save(); };
function drawMute(){ $('muteBtn').innerHTML=iconSVG(D.set.muted?'mute':'sound',22,'#fff'); $('muteBtn').setAttribute('aria-label',D.set.muted?'Turn sound on':'Turn sound off'); }
$('menuBtn').innerHTML=iconSVG('menu',22,'#fff'); $('menuBtn').onclick=()=>{ SND.sfx('tap'); pauseMenu(); };
const ACTS=[['grow','Grow'],['share','Share'],['mutate','Mutate'],['shelter','Shelter']];
$('acts').innerHTML=ACTS.map(([k,n],i)=>`<button class="act ${k}" data-a="${k}" aria-keyshortcuts="${i+1}"><span class="cost">${COST[k]<0?'+1':COST[k]}${iconSVG('atp',11,'#ffcf5a')}</span>${iconSVG(k,28,'#fff')}<b>${n}</b><small></small></button>`).join('');
document.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>play(b.dataset.a));
$('strip').onclick=()=>{ SND.sfx('tap'); report(); };

function ribbon(){ return mode.ribbon||[]; }
function renderTL(){
  const list=mode.type==='daily'?mode.plan.eras:CH.map((_,i)=>i), at=list.indexOf(ci);
  $('tl').innerHTML=`<div class="fill" style="width:calc((100% - 36px)*${list.length>1?at/(list.length-1):0})"></div>`+list.map(i=>{ const c=CH[i],g=ribbon().includes(i)?c.need:null,now=i===ci&&!g; return `<div class="node ${g?'done':''} ${now?'now':''} ${i===popGene?'pop':''}"><div class="dot" style="${g?'background:'+GCOL[g]:''}">${iconSVG(g||ERA_ICON[c.key],17,g?'#fff':now?'#ffe7a6':'#7fa5b5')}</div><small>${ERA_SHORT[c.key]}</small></div>`; }).join(''); popGene=-1;
}
function haveCount(){ return CH[S.ch].hosts?ENG.hostsWon(S):ENG.carriers(S); }
function renderHUD(){
  const c=CH[S.ch],o=ENG.odds(S),m=ENG.mods(S),lvl=ENG.meterLevel(S),k=haveCount(),done=!!S.over;
  $('chTitle').textContent=c.title; $('chEra').textContent=c.era; $('turn').textContent=`${S.gen} of ${c.gens}`;
  $('goal').innerHTML=`<span>${T(STORY[c.key].goal)}</span><span class="count ${k>=c.win?'met':''}" title="You need ${c.win} at the end">${k} of ${c.win}</span>`;
  const left=c.meter.invert?1-lvl:lvl, r=o.strike, rc=r>.6?'#ff6b5e':r>.25?'#ffb648':'#59d99a', marks=c.doses||c.pulses;
  $('meters').innerHTML=`<div class="panel"><div class="lab"><span>${c.meter.label}</span><b>${marks?`${marks.filter(d=>d<=S.gen).length} of ${marks.length}`:pct(left)}</b></div><div class="bar"><i style="width:${left*100}%;background:${c.meter.col}"></i></div></div>
   <div class="panel" title="Chance that each ${c.hosts?(c.hostKind==='plant'?'plant':'giant cell'):'cell'} without the gene dies next turn"><div class="lab"><span>Next turn${c.hosts?'':', no '+geneBadge(c.need,17)}</span><b style="color:${rc}">${done?'–':r<=0?'safe':pct(r)+' risk'}</b></div><div class="bar"><i style="width:${done?0:r*100}%;background:${rc}"></i></div></div>`;
  $('vig').classList.toggle('risk',!done&&r>.6);
  const bad=S.cells.filter(x=>x.bad).length;
  $('strip').innerHTML=`<span><b>${S.cells.length}</b> cell${S.cells.length===1?'':'s'}</span><span>${geneBadge(c.carrier||c.need,19)} <b>${pct(S.cells.length?S.cells.filter(x=>x.g.has(c.carrier||c.need)).length/S.cells.length:0)}</b></span>${bad?`<span style="color:#ffb3b3"><b>${bad}</b> broken</span>`:''}${spark()}${iconSVG('chart',19,'#a7c7d4')}`;
  $('energy').innerHTML=iconSVG('atp',15,'#ffcf5a')+`<span>Energy ${S.energy}</span>`+Array.from({length:m.maxE},(_,i)=>`<i class="${i<S.energy?'on':''}"></i>`).join('');
  const sub={grow:c.key==='land'?'more helpers':`${pct(o.lucky)} lucky per copy`,share:c.hosts?`${pct(o.share)} per ${c.hostKind==='plant'?'plant':'giant'}`:c.shareGene?`${pct(o.share)} per cell`:'no gene here, mends broken',mutate:`${pct(o.luckyMut)} lucky per copy`,shelter:r>0?`risk drops to ${pct(o.strikeSheltered)}`:'no danger yet'};
  document.querySelectorAll('[data-a]').forEach(b=>{ const a=b.dataset.a; b.querySelector('small').textContent=sub[a]; b.disabled=!ENG.canAct(S,a)||!!S.eventKey; b.classList.toggle('pulse',!D.coached&&mode.type==='story'&&S.gen===0&&S.ch===0&&a==='grow'); });
  SND.setTension(done?0:Math.max(lvl*.75,r)*.95+.05);
}
function spark(){ const h=S.hist,H=Math.max(10,...h.map(p=>p.n)),G=CH[S.ch].gens,x=i=>i/G*100,y=v=>24-v/H*22; const L=k=>h.map((p,i)=>`${i?'L':'M'}${x(p.gen).toFixed(1)} ${y(p[k]).toFixed(1)}`).join(''); return `<svg class="spark" viewBox="0 0 100 26" preserveAspectRatio="none" aria-hidden="true"><path d="${L('n')}" fill="none" stroke="#86a9b8" stroke-width="2" vector-effect="non-scaling-stroke"/><path d="${L('k')}" fill="none" stroke="#5db4ff" stroke-width="2.5" vector-effect="non-scaling-stroke"/></svg>`; }

const P=(ic,col,html,cl='')=>`<p class="${cl}">${ic?iconSVG(ic,18,col):''}<span>${T(html)}</span></p>`;
function whyText(rep){
  const c=CH[S.ch],L=[],who=c.hostKind==='plant'?'plant':'giant';
  if(rep.act==='grow'||rep.act==='mutate'){ let s=rep.born?`${plural(rep.born,'new copy').replace('copys','copies')}.`:'No room to copy.'; if(rep.broke) s+=` ${rep.broke} came out broken.`; if(rep.gained.length) s+=` <b>${plural(rep.gained.length,'lucky mistake')}</b> made ${[...new Set(rep.gained.map(g=>'['+g.gene+']'))].join(' ')}`; else if(rep.born) s+=' No lucky mistakes.'; if(rep.crowded) s+=' The water is full.'; L.push(P(rep.act,rep.act==='grow'?'#59d99a':'#b79bff',s)); }
  if(rep.act==='share'){ let s=c.hosts?(rep.hostGot?`<b>${plural(rep.hostGot,who)}</b> took in [${c.need}]!`:ENG.hostPower(S)?`No ${who} took the gene this time.`:`None of your cells has [${c.carrier}] to offer yet.`):rep.got.length?`<b>${plural(rep.got.length,'cell')}</b> took [${rep.got[0].gene}] from neighbors!`:c.shareGene?'Your cells reached out but got nothing useful.':'Nobody nearby has the gene you need.'; if(rep.fixed) s+=` ${rep.fixed} broken ${rep.fixed===1?'cell was':'cells were'} mended.`; L.push(P('share','#ff8ec0',s)); if(rep.virus) L.push(P('virus','#d08bff',`A virus came along and killed <b>${plural(rep.virus,'cell')}</b>.`)); }
  if(rep.act==='shelter') L.push(P('shelter','#7fd0ff','Your cells huddled up and waited.'));
  const dead=c.hosts?rep.hostsDied:rep.died, lab=rep.dose?'<b>Antibiotic dose!</b> ':rep.pulse?'<b>Oxygen wave!</b> ':'';
  if(dead) L.push(P('dead','#ff7b7b',`${lab}<b>${plural(dead,c.hosts?who:'cell')}</b> ${STORY[c.key].death}.`)); else if(rep.kp>0) L.push(P('calm','#7fd8ff',lab+'Everyone made it through this turn.')); else L.push(P('calm','#7fd8ff','Nature is calm. For now.'));
  if(rep.faded) L.push(P('dead','#c3a0a0',`${plural(rep.faded,'broken cell')} faded away.`));
  return L.join('');
}
const coach=()=>!D.coached&&mode.type==='story'&&S.ch===0&&S.gen<COACH.length?P('bulb','#ffcf5a',COACH[S.gen],'coach'):'';

// ---------- a turn ----------
function play(a){
  if(busy||!S||S.over||S.eventKey||!$('ov').classList.contains('hidden')) return;
  SND.unlock(); if(!ENG.canAct(S,a)){ SND.sfx('nope'); toast(iconSVG('atp',24,'#ffcf5a'),'Not enough energy','Grow to earn 1 energy.'); return; }
  busy=true; later(()=>busy=false,420); hideInspect();
  const rep=ENG.stepGen(S,a); low=Math.min(low,S.cells.length);
  W.sync(rep); renderHUD(); $('why').innerHTML=whyText(rep)+coach(); $('why').scrollTop=0; W.resize(); if(S.ch===0&&S.gen>=COACH.length&&!D.coached){ D.coached=true; save(); }
  SND.sfx(a,rep.born); if(rep.dose) SND.sfx('dose'); else if(rep.pulse) SND.sfx('warn');
  if(rep.gained.length||rep.got.length) SND.sfx('gene'); if(rep.died||rep.hostsDied||rep.faded) SND.sfx('death',rep.died+rep.hostsDied*2+rep.faded); if(rep.virus) SND.sfx('virus');
  haptic(rep.gained.length||rep.got.length?'success':rep.dose?'heavy':rep.died||rep.hostsDied||rep.virus?'warning':'light');
  if(rep.gained.length) award('first');
  if(S.over) later(S.over==='win'?eraWin:eraLose,1700); else if(S.eventKey) later(eventCard,1000);
}
function eventCard(){
  const e=EVENTS[S.eventKey]; if(!e) return; SND.sfx('event'); haptic('heavy');
  show(`<div class="hero" style="background:#c2582c">${iconSVG(e.icon,46,'#fff')}</div><h2>${e.title}</h2><p>${e.text}</p><div class="choices">${['a','b'].map(k=>`<button class="choice" data-c="${k}"><b>${e[k].label}</b><span>${e[k].note}</span></button>`).join('')}</div>`);
  document.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{ SND.sfx('tap'); const r=ENG.resolveEvent(S,b.dataset.c); low=Math.min(low,S.cells.length); if(S.immune) award('memory'); W.sync(r.rep); renderHUD(); $('why').innerHTML=P(e.icon,'#ffb27a',r.text); W.resize(); if(r.rep.gained.length) SND.sfx('gene'); if(r.rep.deaths.length) SND.sfx('death',r.rep.deaths.length);
    show(`<h2>${e[b.dataset.c].label}</h2><p>${r.text}</p><div class="fact"><h3>In real life</h3>${e.learn}</div><button class="ok" id="go">Carry on</button>`); on('go',hide); });
}

// ---------- eras ----------
function startEra(i){
  timers++; busy=false; ci=i; low=99; const daily=mode.type==='daily';
  const seed=daily?mode.plan.seed+i*1013:(Math.random()*4294967296)>>>0;
  S=ENG.startChapter(i,ENG.makeRng(seed),{traits:mode.traits||[],diff:mode.diff||D.set.diff}); D.reach=Math.max(D.reach,mode.type==='story'?i:0);
  if(mode.type==='story') D.run={ch:i,traits:mode.traits,ribbon:mode.ribbon,score:mode.score,stars:mode.stars,diff:mode.diff}; save();
  $('title').classList.add('hidden'); document.body.classList.remove('at-title'); renderTL(); renderHUD();
  $('why').innerHTML=P('bulb','#ffcf5a',STORY[CH[i].key].hint)+coach(); W.buildEra(S); W.resize(); SND.era(CH[i].key);
}
const needRow=c=>`<div class="need">${[c.win,...c.stars].map((n,i)=>`<span>${'<b style="color:#8a5d00">'+(i+1)+'</b>'}${iconSVG('star',15,'#e9a820')} ${n} ${c.hosts?(c.hostKind==='plant'?'plants':'giants'):'cells'}</span>`).join('')}</div>`;
function eraIntro(i){
  startEra(i); const c=CH[i],n=mode.type==='daily'?`Era ${mode.plan.eras.indexOf(i)+1} of 3`:`Chapter ${i+1} of ${CH.length}`;
  show(`<div class="hero" style="background:${GCOL[c.need]}">${iconSVG(ERA_ICON[c.key],48,'#fff')}</div><div class="sub">${n}, ${c.era.charAt(0).toLowerCase()+c.era.slice(1)}</div><h2>${c.title}</h2><p>${T(STORY[c.key].intro)}</p><div class="goalbox">${iconSVG('target',24,'#8a5d00')}<span>${T(STORY[c.key].goal)}. End with at least <b>${c.win} ${c.hosts?(c.hostKind==='plant'?'plants':'giants'):'cells'}</b> that have it.</span></div>${needRow(c)}<button class="ok" id="go">Start</button>`); on('go',hide);
}
function record(){ const c=CH[ci],r=ENG.result(S),b=D.best[c.key]||{stars:0,score:0}; r.isBest=r.score>b.score; D.best[c.key]={stars:Math.max(b.stars,r.stars),score:Math.max(b.score,r.score)}; if(!D.genes.includes(c.need)) D.genes.push(c.need); S.cells.forEach(x=>x.g.forEach(g=>{ if(!D.genes.includes(g)) D.genes.push(g); })); save(); return r; }
function eraWin(){
  const c=CH[ci],r=record(),st=STORY[c.key]; losses=0; SND.sfx('win'); mode.ribbon=[...ribbon(),ci]; mode.score=(mode.score||0)+r.score; mode.stars=[...(mode.stars||[]),r.stars]; popGene=ci; renderTL();
  if(c.key==='swap') award('luca'); if(r.stars===3) award('stars3'); if(CH.every(x=>(D.best[x.key]||{}).stars===3)) award('allstars'); if(S.diff==='hard') award('hard'); if(low<=2) award('brink'); if(c.shareGene&&!S.stats.acts.share) award('noshare'); if(!c.hosts&&r.k>=20&&r.k===S.cells.length) award('fixed');
  const last=mode.type==='story'?ci===CH.length-1:mode.type==='daily'?mode.ribbon.length===3:true;
  show(`<div class="hero" style="background:${GCOL[c.need]}">${iconSVG(c.need,48,'#fff')}</div><h2>${st.win}</h2>${starRow(r.stars,38,true)}<p><b>${r.score} points</b>${r.isBest?', your best for this era':''}</p><div class="fact"><h3>In real life</h3>${st.fact}</div><button class="ok" id="nx">${last?(mode.type==='story'?'See your story':mode.type==='daily'?'See your result':'Done'):'Next era'}</button><button class="quiet" id="rp">How your gene spread</button>`);
  for(let i=0;i<r.stars;i++) setTimeout(()=>SND.sfx('star',i),1500+i*300);
  on('rp',()=>report(()=>eraWinAgain())); const next=()=>{ if(mode.type==='story') last?finale():branch(); else if(mode.type==='daily') last?dailyEnd():eraIntro(mode.plan.eras[mode.ribbon.length]); else { title(); eraSelect(); } }; on('nx',next);
  const html=$('pop').innerHTML; function eraWinAgain(){ show(html); on('rp',()=>report(eraWinAgain)); on('nx',next); }
}
// Between eras the family splits, and you follow one branch.
function branch(){
  const next=ci+1,offer=ENG.traitOffer(mode.traits,Math.random);
  if(mode.type==='story'){ D.run={ch:next,traits:mode.traits,ribbon:mode.ribbon,score:mode.score,stars:mode.stars,diff:mode.diff}; D.reach=Math.max(D.reach,next); save(); }
  show(`<div class="hero" style="background:#24597d">${iconSVG('lineage',48,'#fff')}</div><h2>Your family splits up</h2><p>Over millions of years, different branches became good at different things. <b>Which branch do you follow?</b></p><div class="choices">${offer.map(k=>{ const t=TRAITS[k]; return `<button class="choice" data-t="${k}"><b>${t.name}</b><span class="up">+ ${t.up}</span><span class="down">− ${t.down}</span><i>${t.real}</i></button>`; }).join('')}</div>`);
  document.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{ SND.sfx('shelter'); mode.traits=[...mode.traits,b.dataset.t]; eraIntro(next); });
}
function eraLose(){
  const c=CH[ci],st=STORY[c.key]; losses++; SND.sfx('lose'); haptic('heavy'); if(mode.type==='daily') return dailyEnd();
  const k=haveCount(),easier=losses>=2&&S.diff!=='easy';
  show(`<div class="hero" style="background:#7a8791">${iconSVG('dead',46,'#fff')}</div><h2>Your lineage died out</h2><p>${T(st.lose)}${k?` You had ${k} and needed ${c.win}.`:''}</p><div class="goalbox">${iconSVG('bulb',24,'#8a5d00')}<span>${T(st.tip)}</span></div><div class="fact"><h3>In real life</h3>Almost every species that ever lived has died out. Everything alive today comes from the few that made it.</div><button class="ok red" id="rt">Try this era again</button>${easier?'<button class="quiet" id="ez">Try again on Explorer (easier)</button>':''}<button class="quiet" id="rp">What happened?</button>`);
  const html=$('pop').innerHTML,wire=()=>{ on('rt',()=>{ startEra(ci); hide(); }); on('ez',()=>{ mode.diff='easy'; losses=0; startEra(ci); hide(); }); on('rp',()=>report(()=>{ show(html); wire(); })); }; wire();
}
function finale(){
  D.run=null; award('story'); SND.era('finale'); const total=mode.stars.reduce((a,b)=>a+b,0); save();
  show(`<div class="sub">4 billion years later</div><h2>Your lineage's story</h2><div class="dna">${CH.map(c=>geneBadge(c.need,42)).join('')}</div>${starRow(Math.round(total/CH.length),34,true)}<p><b>${mode.score} points</b> and ${total} of ${CH.length*3} stars on ${DIFF[mode.diff].name}</p>
  <p>You never picked a single gene. Each one came from a <b>random mistake</b> or from <b>sharing</b>, and nature decided which cells lived.</p><div class="fact"><h3>That is evolution</h3>The rule that shaped the first cells is still running right now: in oceans, in forests, and in hospitals where bacteria become resistant.</div>
  ${mode.traits.length?`<p class="sub">Your branch: ${mode.traits.map(t=>TRAITS[t].name).join(', ')}</p>`:''}<button class="ok" id="hm">Back to the start</button><button class="quiet" id="sh">Copy my result</button>`); on('hm',title); on('sh',()=>copy(`Primordial: I kept one family of cells alive for 4 billion years. ${mode.score} points, ${total}/${CH.length*3} stars on ${DIFF[mode.diff].name}.`+link()));
}
const link=()=>inApp||!/^https?:/.test(location.protocol)||!/github\.io$/.test(location.hostname)?'':'\n'+location.origin+location.pathname;
function copy(t){ const okT=()=>toast(iconSVG('check',24,'#59d99a'),'Copied','Paste it anywhere.'); const old=()=>{ const a=document.createElement('textarea'); a.value=t; document.body.appendChild(a); a.select(); let k=false; try{ k=document.execCommand('copy'); }catch(e){} a.remove(); k?okT():toast(iconSVG('close',24,'#ff8a8a'),'Could not copy','Your browser blocked it.'); }; if(navigator.clipboard) navigator.clipboard.writeText(t).then(okT,old); else old(); }

// ---------- daily challenge ----------
const today=()=>{ const d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); };
function dailyIntro(){
  const date=today(),plan=ENG.dailyPlan(date),b=D.daily&&D.daily.date===date?D.daily:null;
  show(`<div class="hero" style="background:#24597d">${iconSVG('cal',46,'#fff')}</div><h2>Daily challenge</h2><p>Three eras, one life. Everyone who plays today gets the same eras, traits and luck.</p><div class="dna">${plan.eras.map(i=>`<span class="sub">${geneBadge(CH[i].need,34)}<br>${CH[i].title}</span>`).join('')}</div><div class="fact"><h3>Today's branch</h3>${plan.traits.map(t=>`<b>${TRAITS[t].name}:</b> ${TRAITS[t].up.toLowerCase()}, but ${TRAITS[t].down.toLowerCase()}.`).join('<br>')}</div>${b?`<p>Your best today: <b>${b.score} points</b></p>`:''}<button class="ok" id="go">${b?'Play again':'Play'}</button>`,{close(){}});
  on('go',()=>{ mode={type:'daily',plan,date,traits:plan.traits,diff:plan.diff,ribbon:[],score:0,stars:[]}; eraIntro(plan.eras[0]); });
}
function dailyEnd(){
  const won=mode.ribbon.length===3,old=D.daily&&D.daily.date===mode.date?D.daily.score:0,best=mode.score>old; if(!won) mode.score+=ENG.result(S).score; if(mode.score>old) D.daily={date:mode.date,score:mode.score}; save(); if(won) award('daily');
  const marks=mode.plan.eras.map((e,i)=>i<mode.stars.length?'⭐'.repeat(mode.stars[i]):i===mode.stars.length?'💀':'·').join(' | ');
  show(`<div class="hero" style="background:${won?'#1b8a72':'#7a8791'}">${iconSVG(won?'trophy':'dead',46,'#fff')}</div><h2>${won?'All three eras survived!':`You made it through ${plural(mode.ribbon.length,'era')}`}</h2><p style="font-size:1.5rem;margin:.3rem"><b>${mode.score} points</b></p><p class="sub">${best&&old?'A new best for today. ':''}A new challenge arrives at midnight.</p>${won?'':`<div class="goalbox">${iconSVG('bulb',24,'#8a5d00')}<span>${T(STORY[CH[ci].key].tip)}</span></div>`}<button class="ok" id="sh">Copy result</button><button class="quiet" id="ag">Play again</button><button class="quiet" id="hm">Back to the start</button>`);
  on('sh',()=>copy(`Primordial daily ${mode.date}\n${marks}\n${mode.score} points`+link())); on('ag',()=>{ title(); dailyIntro(); }); on('hm',title);
}

// ---------- population report: one line for everyone, one for carriers ----------
function report(back){
  const c=CH[S.ch],hosts=!!c.hosts,A=hosts?'h':'n',B=hosts?'hk':'k',who=hosts?(c.hostKind==='plant'?'plants':'giants'):'cells',h=S.hist,s=S.stats;
  show(`<h2>How your gene is spreading</h2><p class="sub">${T(`When the share of ${who} with [${c.need}] changes, you are watching evolution happen.`)}</p><div class="legend"><span><i style="background:#4a545b"></i>All ${who}</span><span><i style="background:#2a78d6"></i>${who[0].toUpperCase()+who.slice(1)} with the ${GENES[c.need].name}</span></div><div class="chart" id="chart"></div>
  <details><summary>Show as a table</summary><table><tr><th>Turn</th><th>All</th><th>With gene</th><th>Share</th></tr>${h.map(p=>`<tr><td>${p.gen}</td><td>${p[A]}</td><td>${p[B]}</td><td>${p[A]?Math.round(p[B]/p[A]*100):0}%</td></tr>`).join('')}</table></details>
  <div class="fact"><h3>So far this era</h3>${plural(s.born,'copy').replace('copys','copies')} made, ${s.broke} came out broken, ${plural(s.gained,'lucky mistake')}, ${plural(s.got,'gene')} shared. Nature took ${s.died}, viruses took ${s.virus}.</div>${mode.traits&&mode.traits.length?`<div class="fact"><h3>Your branch</h3>${mode.traits.map(t=>`<b>${TRAITS[t].name}:</b> ${TRAITS[t].up}. ${TRAITS[t].down}.`).join('<br>')}</div>`:''}`,{wide:true,close:back||(()=>{})});
  drawChart($('chart'),h,A,B,c,who);
}
function drawChart(el,h,A,B,c,who){
  const w=Math.max(260,el.clientWidth),H=210,l=34,r=14,t=12,b=30,max=Math.max(hostsMax(h,A),4),step=max>30?10:max>12?5:max>6?2:1,top=Math.ceil(max/step)*step,x=g=>l+g/c.gens*(w-l-r),y=v=>H-b-v/top*(H-t-b);
  const line=k=>h.map((p,i)=>`${i?'L':'M'}${x(p.gen)} ${y(p[k])}`).join(''),area=`${line(B)}L${x(h[h.length-1].gen)} ${y(0)}L${x(0)} ${y(0)}Z`,e=h[h.length-1]; let grid=''; for(let v=0;v<=top;v+=step) grid+=`<line x1="${l}" x2="${w-r}" y1="${y(v)}" y2="${y(v)}" stroke="#e2dccb"/><text x="${l-7}" y="${y(v)+4}" text-anchor="end" font-size="12" fill="#4d6779">${v}</text>`;
  for(let g=0;g<=c.gens;g++) grid+=`<text x="${x(g)}" y="${H-10}" text-anchor="middle" font-size="12" fill="#4d6779">${g}</text>`;
  el.innerHTML=`<svg viewBox="0 0 ${w} ${H}" role="img" aria-label="Turn by turn: all ${who}, and those with the gene">${grid}<path d="${area}" fill="#2a78d6" opacity=".12"/><path d="${line(A)}" fill="none" stroke="#4a545b" stroke-width="2" stroke-linejoin="round"/><path d="${line(B)}" fill="none" stroke="#2a78d6" stroke-width="2" stroke-linejoin="round"/><circle cx="${x(e.gen)}" cy="${y(e[A])}" r="4" fill="#4a545b" stroke="#fbf7ee" stroke-width="2"/><circle cx="${x(e.gen)}" cy="${y(e[B])}" r="4" fill="#2a78d6" stroke="#fbf7ee" stroke-width="2"/><line id="cx" y1="${t}" y2="${H-b}" stroke="#12304a" stroke-dasharray="3 3" visibility="hidden"/></svg><div class="tip hidden"></div>`;
  const tip=el.querySelector('.tip'),cx=el.querySelector('#cx'); el.onpointermove=ev=>{ const bx=el.getBoundingClientRect(),g=Math.max(0,Math.min(h.length-1,Math.round((ev.clientX-bx.left-l)/(w-l-r)*c.gens))),p=h[g]; cx.setAttribute('x1',x(p.gen)); cx.setAttribute('x2',x(p.gen)); cx.setAttribute('visibility','visible'); tip.classList.remove('hidden'); tip.innerHTML=`Turn ${p.gen}: <b>${p[B]}</b> of ${p[A]} have it`; tip.style.left=Math.max(0,Math.min(w-tip.offsetWidth,x(p.gen)-tip.offsetWidth/2))+'px'; }; el.onpointerdown=el.onpointermove; el.onpointerleave=()=>{ tip.classList.add('hidden'); cx.setAttribute('visibility','hidden'); };
}
const hostsMax=(h,A)=>Math.max(...h.map(p=>p[A]));

// ---------- cell inspector ----------
let insT; function hideInspect(){ $('inspect').classList.add('hidden'); }
function inspect(id,px,py){
  const x=id&&S&&S.cells.find(q=>q.id===id); if(!x) return hideInspect();
  SND.sfx('tap'); D.looked++; if(D.looked>=10) award('curious'); if(D.looked%5===0) save();
  const by={mistake:'copying mistake',shared:'shared by a neighbor',radiation:'radiation damage'};
  const kids=S.cells.filter(q=>q.parent===x.id).length, el=$('inspect');
  el.innerHTML=`<h3>Cell ${x.id}</h3><small>${x.gen?`${plural(x.gen,'division')} from a founder`:'A founder of this colony'}, ${kids?plural(kids,'living daughter'):'no living daughters'}</small>${x.bad?'<small style="color:#a03434"><b>Broken copy.</b> It may fade away, and its copies are broken too.</small>':''}<ul>${[...x.g].map(g=>`<li>${geneBadge(g,24)}<span>${GENES[g].name}<small>${x.how[g]?`new on turn ${x.how[g].turn}: ${by[x.how[g].by]}`:'inherited from earlier eras'}</small></span></li>`).join('')||'<li>No special genes yet</li>'}</ul>`;
  el.classList.remove('hidden'); const r=el.getBoundingClientRect(); el.style.left=Math.max(8,Math.min(innerWidth-r.width-8,px+18))+'px'; el.style.top=Math.max(8,Math.min(innerHeight-r.height-8,py-r.height/2))+'px'; clearTimeout(insT); insT=setTimeout(hideInspect,6000);
}

// ---------- field guide ----------
const TABS={
  play:['How to play',()=>`<p>You guide a <b>family of cells</b>, not one creature. In each era, nature removes cells that lack one gene. Get that gene, spread it, and end the era with enough cells that carry it.</p>
   ${[['grow','#1d8a5c','Grow (+1 energy)','Every cell copies itself. A few copies break, and now and then a lucky mistake makes a new gene.'],['share','#c93f84','Share (1 energy)','Take genes from neighbors, or give yours to others. It also mends broken cells, but viruses can sneak in.'],['mutate','#7a4fd0','Mutate (2 energy)','Half your cells copy sloppily. New genes are 4 times more likely, and so are about twice as many broken copies.'],['shelter','#2a7fae','Shelter (1 energy)','Nobody copies. The risk this turn drops by more than half.']].map(([i,c,n,d])=>entry(i,c,n,d)).join('')}
   <div class="fact"><h3>Good to know</h3>Next turn shows the risk for cells <b>without</b> the gene. Cells with it are safe from nature, but not from viruses or bad luck.<br>Once a few cells have the gene, Grow is usually the fastest way to spread it.<br>Drag to look around, pinch or scroll to zoom, tap a cell to inspect it.</div>${inApp?'':'<p class="sub">Keyboard: <kbd>1</kbd> to <kbd>4</kbd> act, <kbd>M</kbd> sound, <kbd>R</kbd> report, <kbd>G</kbd> guide, <kbd>Esc</kbd> menu.</p>'}`],
  eras:['Eras',()=>CH.map(c=>entry(ERA_ICON[c.key],GCOL[c.need],c.title,STORY[c.key].fact+' '+STORY[c.key].more,c.era)).join('')],
  genes:['Genes',()=>`<p class="sub">You have found ${Object.keys(GENES).filter(g=>D.genes.includes(g)).length} of ${Object.keys(GENES).length}.</p>`+Object.keys(GENES).map(g=>{ const f=D.genes.includes(g); return entry(f?g:'lock',f?GCOL[g]:null,f?cap(GENES[g].name):'Not found yet',f?`Stands for: ${GENES[g].real}.`:'Keep playing to discover this one.'); }).join('')],
  traits:['Branches',()=>Object.values(TRAITS).map(t=>entry('lineage','#24597d',t.name,t.real,`${t.up}. ${t.down}.`)).join('')],
  words:['Words',()=>GLOSSARY.map(([a,b])=>`<div class="entry"><div><h3>${a}</h3><p>${b}</p></div></div>`).join('')],
  honest:['Game or real?',()=>'<p>Games simplify. Here is where this one does.</p>'+HONEST.map(([a,b])=>`<div class="entry"><div><h3>${a}</h3><p>${b}</p></div></div>`).join('')],
  sources:['Sources',()=>`<p>The science comes from these. The dates of early events are estimates, and experts still debate many of them.</p>`+SOURCES.map(s=>`<div class="entry"><div><p>${s}</p></div></div>`).join('')],
};
const cap=s=>s[0].toUpperCase()+s.slice(1);
const entry=(ic,col,h,p,sub)=>`<div class="entry"><div class="coin ${col?'':'off'}" style="background:${col}">${iconSVG(ic,25,'#fff')}</div><div><h3>${h}</h3>${sub?`<div class="sub">${sub}</div>`:''}<p>${p}</p></div></div>`;
function guide(tab='play',back){ show(`<h2>Field guide</h2><div class="tabs" role="tablist">${Object.entries(TABS).map(([k,[n]])=>`<button role="tab" data-tab="${k}" aria-selected="${k===tab}">${n}</button>`).join('')}</div><div role="tabpanel">${TABS[tab][1]()}</div>`,{wide:true,close:back||(()=>{})});
  document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{ SND.sfx('tap'); const sx=b.parentNode.scrollLeft; guide(b.dataset.tab,back); $('pop').style.animation='none'; document.querySelector('.tabs').scrollLeft=sx; }); }
function trophies(back){ const n=Object.keys(TROPHIES).filter(k=>D.ach[k]).length; show(`<h2>Trophies</h2><p class="sub">${n} of ${Object.keys(TROPHIES).length} earned</p>${Object.entries(TROPHIES).map(([k,[a,b]])=>entry(D.ach[k]?'trophy':'lock',D.ach[k]?'#c98a10':null,a,b)).join('')}`,{wide:true,close:back||(()=>{})}); }
function settings(back){
  const s=D.set; show(`<h2>Settings</h2><label class="set">Music<input type="range" id="vm" min="0" max="1" step=".05" value="${s.music}"></label><label class="set">Sound effects<input type="range" id="vs" min="0" max="1" step=".05" value="${s.sfx}"></label>
  <label class="set"><span>Calm mode<small>No screen shake or camera drift</small></span><input type="checkbox" id="calm" ${s.calm?'checked':''}></label><label class="set"><span>Open every era<small>Handy for teachers</small></span><input type="checkbox" id="open" ${s.open?'checked':''}></label>
  <div class="set" style="display:block">Difficulty for new games<div class="seg">${Object.entries(DIFF).map(([k,d])=>`<button data-d="${k}" class="${s.diff===k?'sel':''}">${d.name}</button>`).join('')}</div></div>
  <button class="quiet" id="wipe">Erase my progress</button><p class="sub">Progress is stored only on this device. Nothing is sent anywhere.</p>`,{wide:true,close:back||(()=>{})});
  $('vm').oninput=e=>{ s.music=+e.target.value; SND.setVol('music',s.music); save(); }; $('vs').oninput=e=>{ s.sfx=+e.target.value; SND.setVol('sfx',s.sfx); save(); }; $('vs').onchange=()=>SND.sfx('star',1);
  $('calm').onchange=e=>{ s.calm=e.target.checked; W.calm(s.calm); save(); }; $('open').onchange=e=>{ s.open=e.target.checked; save(); };
  document.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{ SND.sfx('tap'); s.diff=b.dataset.d; save(); document.querySelectorAll('[data-d]').forEach(q=>q.classList.toggle('sel',q===b)); });
  let sure=false; $('wipe').onclick=()=>{ if(!sure){ sure=true; $('wipe').textContent='Tap again to erase stars, trophies and your saved story'; return; } const keep=D.set; D=blank(); D.set=keep; save(); title(); };
}
function pauseMenu(){
  if(!S||mode.type==='title'||busy||S.over||S.eventKey) return; const again=()=>pauseMenu();
  show(`<h2>${CH[ci].title}</h2><p class="sub">${mode.type==='daily'?'Daily challenge':DIFF[S.diff].name}, turn ${S.gen} of ${CH[ci].gens}</p><div class="choices"><button class="choice" id="m1"><b>Field guide</b><span>How to play, eras, genes and sources</span></button><button class="choice" id="m2"><b>Settings</b><span>Sound, calm mode, difficulty</span></button>${mode.type==='daily'?'':'<button class="choice" id="m3"><b>Restart this era</b><span>Your stars and trophies are safe</span></button>'}${fsOk?`<button class="choice" id="m5"><b>${document.fullscreenElement||document.webkitFullscreenElement?'Leave full screen':'Full screen'}</b></button>`:''}<button class="choice" id="m4"><b>Quit to title</b><span>${mode.type==='story'?'You can continue from the start of this era':'This attempt will not be saved'}</span></button></div>`,{close(){}});
  on('m1',()=>guide('play',again)); on('m2',()=>settings(again)); on('m3',()=>{ startEra(ci); hide(); }); on('m4',title); on('m5',()=>{ fullscreen(); hide(); });
}
const fsOk=!inApp&&(document.fullscreenEnabled||document.webkitFullscreenEnabled);
function fullscreen(){ try{ const de=document.documentElement; const p=document.fullscreenElement||document.webkitFullscreenElement?(document.exitFullscreen||document.webkitExitFullscreen).call(document):(de.requestFullscreen||de.webkitRequestFullscreen).call(de); if(p&&p.catch) p.catch(()=>{}); }catch(e){} }

// ---------- title and menus ----------
function newStory(){ mode={type:'story',traits:[],ribbon:[],score:0,stars:[],diff:D.set.diff}; losses=0; eraIntro(0); }
function chooseDiff(){ show(`<h2>How tough is nature?</h2><p class="sub">You can change this for each new story.</p><div class="choices">${[['easy','Gentler nature, luckier cells. Good for younger players.'],['normal','Plan ahead, or lose a few families.'],['hard','Nature hits harder and luck is rare. Scores count 1.5 times.']].map(([k,d])=>`<button class="choice ${D.set.diff===k?'sel':''}" data-d="${k}"><b>${DIFF[k].name}</b><span>${d}</span></button>`).join('')}</div>${D.run?'<p class="sub">Starting a new story replaces your saved one.</p>':''}`,{close(){}}); document.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{ SND.sfx('tap'); D.set.diff=b.dataset.d; save(); newStory(); }); }
function eraSelect(){
  show(`<h2>Eras</h2><p class="sub">Replay any era you have reached and go for 3 stars. No branch traits here.</p><div class="eras">${CH.map((c,i)=>{ const un=D.set.open||i<=D.reach||D.best[c.key],b=D.best[c.key]; return `<button class="era" data-e="${i}" ${un?'':'disabled'}><span>${un?geneBadge(c.need,30):iconSVG('lock',26,'#5e5a4c')}</span><span><b>${c.title}</b><small>${b?`${'★'.repeat(b.stars)}${'☆'.repeat(3-b.stars)} ${b.score}`:un?c.era:'Reach it in the story'}</small></span></button>`; }).join('')}</div>`,{wide:true,close(){}});
  document.querySelectorAll('[data-e]').forEach(b=>b.onclick=()=>{ SND.sfx('tap'); mode={type:'practice',traits:[],ribbon:[],diff:D.set.diff}; losses=0; eraIntro(+b.dataset.e); });
}
function title(){
  timers++; busy=false; hide(); hideInspect(); mode={type:'title'}; $('vig').classList.remove('risk'); document.body.classList.add('at-title');
  const demo=ENG.startChapter(0,ENG.makeRng(5),{noEvents:true}); for(let i=0;i<3;i++) ENG.stepGen(demo,'grow'); demo.cells.length=Math.min(demo.cells.length,18); demo.cells.forEach(x=>{ x.bad=false; x.parent=null; }); demo.gen=0; demo.over=null; S=demo; W.buildEra(demo,{title:true}); SND.era('title'); SND.setTension(.1);
  const r=D.run; $('title').classList.remove('hidden');
  $('title').innerHTML=`<header><h1>Primordial</h1><p class="tag">Keep one family of cells alive for 4 billion years.</p></header><nav class="menu">${r?`<button class="ok" id="tc">Continue<small>${CH[r.ch].title}, ${DIFF[r.diff].name}</small></button>`:''}
   <button class="${r?'tile':'ok'}" id="tn">${r?iconSVG('play',22,'#fff')+'New story':'Begin the story'}</button><button class="tile" id="td">${iconSVG('cal',22,'#fff')}Daily</button><button class="tile" id="te">${iconSVG('lineage',22,'#fff')}Eras</button><button class="tile" id="tg">${iconSVG('book',22,'#fff')}Field guide</button><button class="tile" id="tt">${iconSVG('trophy',22,'#fff')}Trophies</button><button class="tile" id="ts">${iconSVG('sound',22,'#fff')}Settings</button>${r?'':`<button class="tile" id="tf">${iconSVG('target',22,'#fff')}Difficulty</button>`}</nav>`;
  on('tc',()=>{ mode={type:'story',traits:r.traits||[],ribbon:r.ribbon||[],score:r.score||0,stars:r.stars||[],diff:r.diff}; losses=0; eraIntro(r.ch); }); on('tn',()=>r?chooseDiff():newStory()); on('tf',chooseDiff); on('td',dailyIntro); on('te',eraSelect); on('tg',()=>guide()); on('tt',()=>trophies()); on('ts',()=>settings());
}

// ---------- input & lifecycle ----------
document.addEventListener('keydown',e=>{ if(e.ctrlKey||e.metaKey||e.altKey) return; const open=!$('ov').classList.contains('hidden'),k=e.key.toLowerCase();
  if(k==='escape'){ open?closeCard():pauseMenu(); return; }
  if(open&&e.key==='Tab'){ const f=[...$('pop').querySelectorAll('button,input,summary')].filter(x=>!x.disabled); if(!f.length) return; const i=f.indexOf(document.activeElement); if(e.shiftKey&&i<=0){ e.preventDefault(); f[f.length-1].focus(); } else if(!e.shiftKey&&i===f.length-1){ e.preventDefault(); f[0].focus(); } return; }
  if(e.target.tagName==='INPUT') return; if(k==='m') $('muteBtn').click(); if(open||mode.type==='title') return;
  if(k>='1'&&k<='4'&&!e.repeat) play(ACTS[k-1][0]); if(k==='r') report(); if(k==='g') guide(); });
['pointerdown','keydown','touchend'].forEach(ev=>document.addEventListener(ev,()=>SND.unlock(),{capture:true,passive:true}));
document.addEventListener('visibilitychange',()=>SND.sleep(document.hidden));
document.addEventListener('gesturestart',e=>e.preventDefault());
['fullscreenchange','webkitfullscreenchange'].forEach(ev=>document.addEventListener(ev,()=>setTimeout(W.resize,120)));

SND.setVol('music',D.set.music); SND.setVol('sfx',D.set.sfx); SND.setMuted(D.set.muted); drawMute(); W.calm(D.set.calm);
if(!W.webgl) show(`<h2>3D isn't available</h2><p>This browser can't show 3D graphics. WebGL may be turned off. Try a recent version of Safari, Chrome, Edge or Firefox.</p>`);
else { W.init($('cv'),inspect); title(); W.start(); }
// Home-screen install and offline play on the web version
if(!inApp&&location.protocol==='https:'&&'serviceWorker' in navigator) window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
window.PRIMORDIAL={get S(){return S;},get mode(){return mode;},startEra,play};
})();
