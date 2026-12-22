// ===================== ICONS =====================
const GCOL={tool:'#f4b740',shield:'#ff7a3d',half:'#9fdc7a',nif:'#2fbf74',oxy:'#3fa7f0',pump:'#f0803c',glue:'#b06cf0',sig:'#c9a227',pal:'#ff6fb5',res:'#e8455a'};
function gearD(){ let d=''; const n=8; for(let i=0;i<n;i++){ const a0=i/n*2*Math.PI, st=2*Math.PI/n; [[a0-.2,10.6],[a0+.2,10.6],[a0+.36,7.6],[a0+st-.36,7.6]].forEach(([a,r],k)=>{ d+=(i===0&&k===0?'M':'L')+(12+r*Math.cos(a)).toFixed(2)+' '+(12+r*Math.sin(a)).toFixed(2)+' '; }); } return d+'Z M15 12a3 3 0 1 0-6 0a3 3 0 1 0 6 0Z'; }
function petalsD(){ let d=''; for(let k=0;k<5;k++){ const a=-Math.PI/2+k*2*Math.PI/5, cx=12+5.2*Math.cos(a), cy=12+5.2*Math.sin(a), r=4.4; d+=`M${(cx+r).toFixed(2)} ${cy.toFixed(2)}a${r} ${r} 0 1 0 ${-2*r} 0a${r} ${r} 0 1 0 ${2*r} 0Z`; } return d; }
function virusD(){ let d='M16.5 12a4.5 4.5 0 1 0-9 0a4.5 4.5 0 1 0 9 0Z'; for(let k=0;k<8;k++){ const a=k*Math.PI/4; const x1=12+5*Math.cos(a),y1=12+5*Math.sin(a),x2=12+8.5*Math.cos(a),y2=12+8.5*Math.sin(a); d+=`M${x1.toFixed(2)} ${y1.toFixed(2)}L${x2.toFixed(2)} ${y2.toFixed(2)}`; } return d; }
const ICONS={
  phage:[{d:'M12 1.8l4.4 2.5v4.600L12 11.400 7.600 8.900V4.300z',f:1},{d:'M12 11v6M9.800 13.200h4.400M9.800 15.400h4.400M11 17l-4.600-2.600L4 21.500M13 17l4.600-2.600L20 21.500M11.300 17.500L9.500 21.500M12.700 17.500l1.800 4',w:1.500}],
  flask:[{d:'M9.500 3h5M10.500 3v6L5 18.500A1.700 1.700 0 0 0 6.500 21h11a1.700 1.700 0 0 0 1.500-2.500L13.500 9V3',w:2.100},{d:'M8 15h8l2 4H6z',f:1}],
  oxy:[{d:'M12 3a9 9 0 1 0 .01 0z',w:2.4},{d:'M12 7a5 5 0 1 0 .01 0z',f:1}],
  pump:[{d:'M4 12a8 5.5 0 1 0 16 0a8 5.5 0 1 0-16 0',w:2.2},{d:'M7 12c1-3 2-3 2.6 0s1.7 3 2.4 0 1.7-3 2.4 0 1.7 3 2.6 0',w:2}],
  glue:[{d:'M8 9m-4.5 0a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0M16 9m-4.5 0a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0M12 16m-4.5 0a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0',f:1}],
  sig:[{d:'M3 13l4-4 5 3 5-3 4 4M7 9v7M17 9v7M9 16l3 3 3-3',w:2.3}],
  mutate:[{d:'M7 3c0 6 10 6 10 12M17 3c0 6-10 6-10 12M7 21c0-3 2-4.5 5-6M17 21c0-3-2-4.5-5-6M8.4 6h7.2M8.4 12h7.2',w:2}],
  shelter:[{d:'M3 18a9 9 0 0 1 18 0z',w:2.4},{d:'M12 13a2.6 2.6 0 1 0 .01 0z',f:1}],
  atp:[{d:'M13.5 2L4.5 13.5h6L9.5 22l9-12h-6z',f:1}],
  meteor:[{d:'M15 9a6 6 0 1 0 .01 0z',f:1},{d:'M3 3l6 6M9 2l4 4M2 9l4 4',w:2.2}],
  slide:[{d:'M3 5l18 14H3z',f:1},{d:'M12 5h.01M16 8h.01M20 11h.01',w:3.4}],
  menu:[{d:'M4 7h16M4 12h16M4 17h16',w:2.6}],
  sound:[{d:'M4 9.5h3.5L12 5.5v13l-4.5-4H4z',f:1},{d:'M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11',w:2.1}],
  mute:[{d:'M4 9.5h3.5L12 5.5v13l-4.5-4H4z',f:1},{d:'M16 9.5l5 5M21 9.5l-5 5',w:2.3}],
  book:[{d:'M12 6c-2-1.6-5-2-8-1.6v13.2c3-.4 6 0 8 1.6 2-1.6 5-2 8-1.6V4.4c-3-.4-6 0-8 1.6zM12 6v13',w:2.1}],
  trophy:[{d:'M7 4h10v5a5 5 0 0 1-10 0zM7 6H4c0 3 1 4.5 3.4 5M17 6h3c0 3-1 4.5-3.4 5M12 14v4M8.5 20h7',w:2.1}],
  star:[{d:'M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.5l-5.9 3.1 1.2-6.5L2.5 9.500l6.600-.900z',f:1}],
  chart:[{d:'M4 4v16h16M8 15l3.500-4 3 2.500L19 8',w:2.300}],
  cal:[{d:'M4 6h16v14H4zM4 10.500h16M8 3v4M16 3v4',w:2.100}],
  close:[{d:'M6 6l12 12M18 6L6 18',w:2.800}],
  play:[{d:'M7 4l13 8-13 8z',f:1}],
  retry:[{d:'M5 12a7 7 0 1 0 2.200-5.100M5 4v4.500h4.500',w:2.500}],
  home:[{d:'M4 11.500L12 4l8 7.500M6.500 10v9.500h11V10',w:2.200}],
  lock:[{d:'M6 11h12v9H6z',f:1},{d:'M8.500 11V8a3.500 3.500 0 0 1 7 0v3',w:2.200}],
  check:[{d:'M5 12.500l4.500 4.500L19 7.500',w:3}],
  tool:[{d:gearD(),f:1,rule:'evenodd'}],
  shield:[{d:'M12 2.5l8 3v6.2c0 4.9-3.4 8.6-8 10.3-4.6-1.7-8-5.4-8-10.3V5.5z',f:1}],
  half:[{d:'M4 20C4 10 10 4 20 4z',f:1},{d:'M4 20C4 10 10 4 20 4c0 10-6 16-16 16z',w:1.8}],
  nif:[{d:'M4 20C4 10 10 4 20 4c0 10-6 16-16 16z',f:1}],
  pal:[{d:petalsD(),f:1}],
  res:[{d:'M12 3.6a8.4 8.4 0 1 0 .01 0z',w:3.2},{d:'M15.2 1.6l4.6 2.6-2.6 4.6-4.6-2.6z',f:1}],
  food:[{d:'M12 4l7 4v8l-7 4-7-4V8z',w:2.6}],
  n2:[{d:'M12 12m-8 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0M20 12a4 4 0 1 0-8 0a4 4 0 1 0 8 0',f:1}],
  flame:[{d:'M12 2c2 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-5 3-7 1 2 2 3 3 3 0-3-1-5 0-7z',f:1}],
  sun:[{d:'M12 7a5 5 0 1 0 .01 0z',f:1},{d:'M12 1v3M12 20v3M1 12h3M20 12h3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1',w:2.2}],
  pill:[{d:'M8.5 15.5l7-7a3.5 3.5 0 0 1 5 5l-7 7a3.5 3.5 0 0 1-5-5z',f:1}],
  grow:[{d:'M9 12m-6.5 0a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0-13 0',w:2.4},{d:'M15 12m-6.5 0a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0-13 0',w:2.4}],
  share:[{d:'M4 8h14M14.5 4.5L18 8l-3.5 3.5M20 16H6M9.5 12.5L6 16l3.5 3.5',w:2.6}],
  dead:[{d:'M6 6l12 12M18 6L6 18',w:3}],
  virus:[{d:virusD(),w:2.2}],
  calm:[{d:'M4 12c2-3 4-3 6 0s4 3 6 0 4-3 4-3',w:2.4}],
  target:[{d:'M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 12m-5 0a5 5 0 1 0 10 0a5 5 0 1 0-10 0',w:2.2},{d:'M12 10a2 2 0 1 0 .01 0z',f:1}],
  bulb:[{d:'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z',w:2}],
  sleep:[{d:'M5 8h5l-5 6h5M13 13h4l-4 5h4',w:2}],
  cell:[{d:'M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0',w:2.2},{d:'M9 11c1.5-2 4.5-2 6 0s-1.5 3-3 2',w:1.8}],
  lineage:[{d:'M12 3v5M12 8l-6 5M12 8l6 5M6 13v4M18 13v4M6 17l-3 4M6 17l3 4M18 17l-3 4M18 17l3 4',w:2.2}],
};
function iconSVG(k,s=18,c='currentColor'){
  return `<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" style="vertical-align:-0.18em">${ICONS[k].map(p=>p.f?`<path d="${p.d}" fill="${c}" fill-rule="${p.rule||'nonzero'}"/>`:`<path d="${p.d}" fill="none" stroke="${c}" stroke-width="${p.w}" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}</svg>`;
}
const P2D={}; function p2(d){ return P2D[d]||(P2D[d]=new Path2D(d)); }
function drawIcon(X,k,x,y,s,c){
  X.save(); X.translate(x-s/2,y-s/2); X.scale(s/24,s/24);
  for(const p of ICONS[k]){ if(p.f){ X.fillStyle=c; X.fill(p2(p.d),p.rule||'nonzero'); } else { X.strokeStyle=c; X.lineWidth=p.w; X.lineCap='round'; X.lineJoin='round'; X.stroke(p2(p.d)); } }
  X.restore();
}
function geneBadge(g,s=22){ return `<span role=\"img\" aria-label=\"${ENG.GENES[g].name}\" style="display:inline-grid;place-items:center;width:${s}px;height:${s}px;border-radius:50%;background:${GCOL[g]};vertical-align:-0.3em">${iconSVG(g,s*.68,'#fff')}</span>`; }
// Seven career emblems. Each has its own outline, so they can be told apart without color.
function emblem(i,s=56,on=true){
  const pal=[['#2f9e8a','#d8f5ee'],['#2f7fc4','#dcefff'],['#4a63d8','#e2e7ff'],['#7a4fd0','#ece2ff'],['#b0457f','#ffe3f0'],['#b8562a','#ffe9dc'],['#c98a10','#fff3cf']][i], [a,b]=on?pal:['#bdb7a6','#e6e1d3'], ink=on?'#fff':'#f7f4ea';
  const poly=(n,r1,r2,o=-Math.PI/2)=>Array.from({length:n*(r2?2:1)},(_,k)=>{ const m=r2?2*n:n,r=r2&&k%2?r2:r1,q=o+k*2*Math.PI/m; return (32+r*Math.cos(q)).toFixed(1)+' '+(32+r*Math.sin(q)).toFixed(1); }).join('L');
  const phage=(x,y,z,c)=>`<g transform="translate(${x-12*z} ${y-12*z}) scale(${z})">${ICONS.phage.map(p=>p.f?`<path d="${p.d}" fill="${c}"/>`:`<path d="${p.d}" fill="none" stroke="${c}" stroke-width="${p.w+.3}" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}</g>`;
  const star=(x,y,r)=>`<path transform="translate(${x} ${y}) scale(${r/10})" d="M0-10L2.900-3.500 9.800-3 4.500 1.500 6.200 8.500 0 4.700-6.200 8.500-4.500 1.500-9.800-3-2.900-3.500z" fill="${on?'#ffd766':ink}"/>`;
  const laurel=`<path d="M13 22c-3 11 1 22 11 28M51 22c3 11-1 22-11 28" fill="none" stroke="${ink}" stroke-width="2.200" stroke-linecap="round"/>${[[12,28,-20],[12.5,36,-45],[16,44,-65],[52,28,20],[51.5,36,45],[48,44,65]].map(([x,y,r])=>`<ellipse cx="${x}" cy="${y}" rx="2.200" ry="4.500" transform="rotate(${r} ${x} ${y})" fill="${ink}"/>`).join('')}`;
  let g='';
  if(i<3){ g=`<circle cx="32" cy="32" r="29" fill="${a}"/><circle cx="32" cy="32" r="22.500" fill="${b}"/><circle cx="32" cy="32" r="22.500" fill="none" stroke="${ink}" stroke-width="2"/>`+[[[32,32]],[[25,28],[39,37]],[[32,22.500],[23,38],[41,38]]][i].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="6" fill="${a}"/><circle cx="${x}" cy="${y}" r="2.300" fill="${b}"/>`).join(''); }
  if(i===3) g=`<path d="M${poly(6,30)}Z" fill="${a}" stroke="${b}" stroke-width="2.500" stroke-linejoin="round"/>${phage(32,32,1.55,ink)}`;
  if(i===4) g=`<path d="M32 3l25 8v20c0 15-10 25-25 30C17 56 7 46 7 31V11z" fill="${a}" stroke="${b}" stroke-width="2.500"/>${phage(32,35,1.400,ink)}${star(32,13,5)}`;
  if(i===5) g=`<path d="M32 3l25 8v20c0 15-10 25-25 30C17 56 7 46 7 31V11z" fill="${a}" stroke="${b}" stroke-width="2.500"/>${laurel}${phage(32,35,1.150,ink)}${star(26,13,4.500)}${star(38,13,4.500)}`;
  if(i===6) g=`<path d="M${poly(16,31,26)}Z" fill="${a}"/><circle cx="32" cy="32" r="23.500" fill="${on?'#7d4f00':a}" stroke="${b}" stroke-width="2"/>${phage(32,35,1.300,on?'#ffe9a6':ink)}${star(32,14,6)}${star(15,24,3.500)}${star(49,24,3.500)}`;
  return `<svg class="emblem" aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 64 64">${g}</svg>`;
}
