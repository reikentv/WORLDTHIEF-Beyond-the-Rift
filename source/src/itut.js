"use strict";
// ======================= TUTORIELS INTERACTIFS : bulle non bloquante, cible qui clignote, étape validée par l'action =======================
const ITUT = {
  jauge:[
    {w:'@gen',e:'neutre',t:"La jauge est à moitié. Elle se trouve sous le portrait du général.",el:'meterO',done:()=>IT.tick>6},
    {w:'@gen',e:'determination',t:"Clique sur « Petit » ou « Grand » pour lancer un pouvoir.",el:['bp','bg'],pick:1,click:()=>st.mode==='pick'?gAll(()=>true):[],done:()=>!!G.power.O},
    {w:'@gen',e:'neutre',t:"Le petit pouvoir prend la moitié de la barre (65 % si elle était presque pleine) ; le grand la vide.",done:()=>IT.tick>8}],
  naval:[
    {w:'veyne',e:'neutre',t:"Un navire transporte deux unités terrestres. Amène une infanterie sur une case de terre à côté de lui : elle peut embarquer.",tiles:()=>G.units.filter(u=>u.side==='O'&&U(u).naval&&U(u).trans).map(u=>[u.x,u.y]),done:()=>G.units.some(u=>u.side==='O'&&U(u).naval&&u.cargo.length)},
    {w:'veyne',e:'neutre',t:"Déplace le navire le long de la côte, puis choisis « Débarquer » pour poser tes troupes.",tiles:()=>G.units.filter(u=>u.side==='O'&&U(u).naval&&u.cargo.length).map(u=>[u.x,u.y]),done:()=>IT.unloaded}],
  retraite:[
    {w:'varenko',e:'neutre',t:"Tenez jusqu'au dernier jour. À partir du jour indiqué, une unité sur la Faille (ou au bord ouest) peut « Évacuer ».",tiles:()=>G.faille.length?G.faille:[...Array(G.H).keys()].map(y=>[0,y]),done:()=>G.day>=(G.obj.evac||99)},
    {w:'varenko',e:'determination',t:"L'évacuation est ouverte. Amène une unité sur la case qui clignote et choisis « Évacuer ».",tiles:()=>G.faille.length?G.faille:[...Array(G.H).keys()].map(y=>[0,y]),done:()=>(G.evac||0)>0}],
  retraite8:[
    {w:'varenko',e:'neutre',t:"L'entrepôt d'armes d'abord : amène une infanterie dessus et choisis « Brûler l'entrepôt d'armes ».",tiles:()=>{ const o=[]; for (let y=0;y<G.H;y++) for (let x=0;x<G.W;x++) if (G.map[y][x]==='entrepot') o.push([x,y]); return o; },done:()=>!!G.entBurned||G.day>=(G.obj.evac||99)},
    {w:'varenko',e:'determination',t:"À partir du jour 6, fais passer au moins quatre unités par la Faille (« Évacuer »). Cinq, et l'entrepôt brûlé, pour que Pip s'en sorte. Chaque autre bâtiment brûlé sera récompensé.",tiles:()=>G.faille,done:()=>(G.evac||0)>=(G.obj.minEvac||5)}],
  air:[
    {w:'@gen',e:'neutre',t:"Une Base aérienne est à nous. Elle produit les unités aériennes et rapporte 2 000 par tour.",tiles:()=>{ const o=[]; for (let y=0;y<G.H;y++) for (let x=0;x<G.W;x++) if (G.map[y][x]==='base'&&G.own[y][x]==='O') o.push([x,y]); return o; },done:()=>IT.tick>12},
    {w:'@gen',e:'determination',t:"Les unités aériennes survolent tout : montagnes, rivières, mer. Seuls l'anti-aérien et les autres avions peuvent les toucher.",done:()=>IT.tick>14},
    {w:'@gen',e:'neutre',t:"Elles ne capturent rien et ne se réparent que sur une Base aérienne. Clique sur la base pour en produire une quand tu auras les fonds.",tiles:()=>{ const o=[]; for (let y=0;y<G.H;y++) for (let x=0;x<G.W;x++) if (G.map[y][x]==='base'&&G.own[y][x]==='O') o.push([x,y]); return o; },done:()=>IT.tick>16||G.units.some(u=>u.side==='O'&&U(u).mt==='air')}],
  transport:[
    {w:'varenko',e:'neutre',t:"Les transporteurs vont plus vite que l'infanterie. Amène une infanterie sur la case d'un transporteur : elle embarque.",tiles:()=>G.units.filter(u=>u.side==='O'&&U(u).trans&&!U(u).naval).map(u=>[u.x,u.y]),units:1,done:()=>G.units.some(u=>u.side==='O'&&!U(u).naval&&u.cargo.length)},
    {w:'varenko',e:'determination',t:"Un transporteur prend deux fantassins. Déplace-le : ses passagers voyagent avec lui. « Débarquer » les repose à côté.",tiles:()=>G.units.filter(u=>u.side==='O'&&u.cargo.length).map(u=>[u.x,u.y]),units:1,done:()=>G.units.some(u=>u.side==='O'&&u.cargo.length&&(u.mvUsed||0)>0)||IT.unloaded},
    {w:'varenko',e:'neutre',t:"Sur la Faille, choisis « Traverser ». Un transporteur fait passer ses passagers avec lui. Tout le monde doit traverser.",tiles:()=>G.faille||[],done:()=>(G.passed||0)>0}],
  liberation:[
    {w:'varenko',e:'neutre',t:"La prison est la ville qui clignote. Amène une infanterie dessus et choisis « Capturer ».",tiles:()=>G.obj.prison?[G.obj.prison]:[],done:()=>!!G.obj.prison && !!G.capt[G.obj.prison[0]+','+G.obj.prison[1]]},
    {w:'varenko',e:'determination',t:"Encore un tour sur la prison, et elle est à nous. Protège ton unité.",tiles:()=>G.obj.prison?[G.obj.prison]:[],done:()=>G.over}],
};
const IT={k:null,i:0,tick:0,unloaded:false};
// tutoriels imposés : pas de bouton « Passer », et la fin du tour attend l'étape qui la demande
const FORCED=['intro'];
const itBlocksEnd = () => !!(IT.k && FORCED.includes(IT.k) && ITUT[IT.k][IT.i] && !(typeof gArr==='function' ? gArr(ITUT[IT.k][IT.i].el) : [ITUT[IT.k][IT.i].el]).includes('bend'));
function itStart(k){
  if (OPT.tuto===false || TSEEN['i_'+k] || !ITUT[k] || IT.k) return;
  IT.k=k; IT.i=0; IT.tick=0; IT.unloaded=false; itShow();
}
function itShow(){ const s=ITUT[IT.k][IT.i]; const b=$('itut');
  const w = s.w==='@gen' ? ({corwinO:'corwin',pipE:'pip'}[G.gen.O]||G.gen.O) : s.w;
  b.querySelector('img').src=pimg(w,s.e); b.querySelector('.who').textContent=NOMS[w]||GEN[G.gen.O].n; b.querySelector('.txt').textContent=typeof s.t==='function'?s.t():s.t;
  b.querySelector('.st').textContent=`Étape ${IT.i+1} / ${ITUT[IT.k].length}`+(FORCED.includes(IT.k)?' · fais ce qui est demandé pour continuer':' · clic sur la bulle pour continuer'); b.classList.add('on'); b.classList.toggle('force', FORCED.includes(IT.k));
  document.querySelectorAll('.blinkT').forEach(e=>e.classList.remove('blinkT')); if (s.el && $(s.el)) $(s.el).classList.add('blinkT'); }
function itEnd(){ TSEEN['i_'+IT.k]=1; try{ localStorage.setItem('wt_tuto',JSON.stringify(TSEEN)); }catch(e){}
  IT.k=null; $('itut').classList.remove('on'); document.querySelectorAll('.blinkT').forEach(e=>e.classList.remove('blinkT')); }
setInterval(()=>{ if (!IT.k) return; if (!G || (G.over && IT.k!=='liberation')){ IT.k=null; $('itut').classList.remove('on'); document.querySelectorAll('.blinkT').forEach(e=>e.classList.remove('blinkT')); return; }
  IT.tick++; const s=ITUT[IT.k][IT.i]; let ok=false; try{ ok=s.done(); }catch(e){}
  if (ok){ IT.i++; IT.tick=0; sfx('select'); if (IT.i>=ITUT[IT.k].length) itEnd(); else itShow(); } }, 400);
// cases qui clignotent
const _cm2=computeMarks; computeMarks=function(){ _cm2(); if (!IT.k || !G) return; const s=ITUT[IT.k][IT.i]; if (!s || !s.tiles) return;
  if ((st.frame>>4)%2) return; let t=[]; try{ t=s.tiles(); }catch(e){} for (const [x,y] of t){ if (!s.units && unitAt(x,y)) continue; st.marks.push([x+','+y,'rgba(255,220,90,.55)']); } };
// déclencheurs
const _sayFull=sayFull; sayFull=function(txt){ _sayFull(txt); if (G && G.turn==='O' && !G.power.O) itStart('jauge'); };
const _mt=missionTutos; missionTutos=async function(id){ await _mt(id);
  if (G.obj.march) itStart('transport');
  else if (G.units.some(u=>u.side==='O'&&U(u).naval&&U(u).trans)) itStart('naval');
  else if (G.obj.evac) itStart(G.obj.minEvac?'retraite8':'retraite');
  else if (G.obj.prison) itStart('liberation');
  else if (G.map.some((r,y)=>r.some((t,x)=>t==='base'&&G.own[y][x]==='O'))) itStart('air');
  if (id==='M0') openTable(true); };
// le débarquement n'a pas d'autre trace : on l'écoute dans le journal
const _logMsg=logMsg; logMsg=function(s,side){ if (/débarque/.test(s) && side==='O') IT.unloaded=true; return _logMsg(s,side); };
(()=>{ const d=document.createElement('div'); d.id='itut'; d.innerHTML='<img><div class="c"><div class="who"></div><div class="txt"></div><div class="st small"></div></div><button class="x">Passer</button>';
  document.body.appendChild(d); d.querySelector('.x').onclick=()=>itEnd(); })();
// ---------- tableau « fort contre / faible contre » ----------
const FAM_T = ['inf','infl','ecl','choc','art','aa','air','nav'];
function openTable(first){
  if (first && (OPT.tuto===false || TSEEN.i_table)) return;
  if (first){ TSEEN.i_table=1; try{ localStorage.setItem('wt_tuto',JSON.stringify(TSEEN)); }catch(e){} }
  const n=f=>FAMN[f]==='Inf. lourde'?'Infanterie lourde':FAMN[f];
  let h='<table class="mt"><tr><th>Unité</th><th>Fort contre</th><th>Faible contre</th></tr>';
  for (const a of FAM_T){ const strong=FAM_T.filter(d=>d!==a && (MAT[a]||{})[d]>=70).map(n), weak=FAM_T.filter(d=>d!==a && (MAT[d]||{})[a]>=75 && ((MAT[a]||{})[d]||0)<(MAT[d]||{})[a]).map(n);
    h+=`<tr><td><b>${n(a)}</b></td><td class="ok">${strong.join(', ')||'—'}</td><td class="ko">${weak.join(', ')||'—'}</td></tr>`; }
  h+='</table><p class="small">Le Soutien (transports) ne combat pas. L\'anti-aérien ne tire de loin que sur l\'aérien, et seulement s\'il n\'a pas bougé.</p>';
  $('mtabX').innerHTML=h; show('mtab'); }
(()=>{ const m=document.createElement('div'); m.className='modal'; m.id='mtab'; m.style.zIndex=26;
  m.innerHTML='<div class="box" style="width:720px"><h2>Qui est fort contre qui ?</h2><div id="mtabX"></div><p style="text-align:right;margin:8px 0 0"><button id="mtabOk">Compris</button></p></div>';
  document.body.appendChild(m); $('mtabOk').onclick=()=>hide('mtab');
  const b=document.createElement('button'); b.textContent='Forces et faiblesses'; b.onclick=()=>{ hide('mhelp'); openTable(false); };
  $('bhelpx').parentElement.insertBefore(b,$('bhelpx')); })();
