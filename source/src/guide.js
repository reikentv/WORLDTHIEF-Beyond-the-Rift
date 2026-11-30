"use strict";
// ======================= TUTORIELS GUIDÉS : une phrase, une cible en surbrillance, tout le reste est bloqué =======================
// champs d'une étape : w,e,t (une phrase) · click:()=>[[x,y]] cases cliquables · menu:[libellés autorisés] · el:'id' ou ['id'] boutons autorisés
// keys:[actions clavier/manette autorisées] · hover:()=>[[x,y]] étape validée au survol · hoverEl:'id' validée au survol d'un élément
// prod:1 fenêtre de production autorisée · pick:1 choix de cible d'un pouvoir autorisé · setup:()=>{} au début · done:()=>bool · skipIf:()=>bool
// tous les tutoriels interactifs sont imposés
const GUIDE_FREE = ['#itut','#scene','#mres','#mchoice','#powerfx','#combatfx','#bubble','#bopt','#bquit','#mopt','#mquit','#mkeys','#bcheat','#mcheat','#mend'];
const gStep = () => IT.k && ITUT[IT.k] ? ITUT[IT.k][IT.i] : null;
const gActive = () => !!(gStep() && G && !G.over);
const gArr = v => { if (typeof v==='function'){ try{ v=v(); }catch(e){ v=null; } } return v==null ? [] : Array.isArray(v) ? v : [v]; };
const gTiles = f => { try{ return f ? (f()||[]) : []; }catch(e){ return []; } };
function guideTileOK(x,y){ const s=gStep(); if (!gActive()) return true;
  if (st.mode==='pick' && s.pick) return true;
  return gTiles(s.click).some(([a,b])=>a===x&&b===y); }
function guideBump(){ const b=$('itut'); if (!b) return; b.classList.remove('shakeT'); void b.offsetWidth; b.classList.add('shakeT'); }
function guideAllows(e){
  const s=gStep(); if (!gActive()) return true;
  const t=e.target; if (!t || !t.closest) return true;
  if (GUIDE_FREE.some(sel=>t.closest(sel))) return true;
  if (t===cv){ if (e.button===2 || e.type==='contextmenu') return false; const p=tileFromEvent(e); return guideTileOK(p.x,p.y); }
  if (t.closest('#menu')){ const b=t.closest('button'); if (!b) return true; return gArr(s.menu).some(l=>b.textContent.startsWith(l)); }
  if (t.closest('#mprod')) return !!s.prod;
  for (const id of gArr(s.el)) if ($(id) && (t===$(id) || $(id).contains(t))) return true;
  if (t.closest('#bar') || t.closest('#mapwrap') || t.closest('.modal')) return false;
  return true; }
for (const ev of ['mousedown','click','contextmenu','dblclick'])
  document.addEventListener(ev, e=>{ if (guideAllows(e)) return; e.stopImmediatePropagation(); e.preventDefault(); if (ev==='mousedown') guideBump(); }, true);
// clavier et manette : seules les actions demandées passent
const _doActionG = doAction;
doAction = function(a){ const s=gStep();
  if (gActive() && !$('scene').classList.contains('on') && !$('powerfx').classList.contains('on') && !$('mres').classList.contains('on') && !topLayer()){
    const ok = gArr(s.keys).includes(a) || (a==='finTour' && gArr(s.el).includes('bend')) || ['haut','bas','gauche','droite','options'].includes(a)
      || (a==='confirmer' && (()=>{ const h=st.hover; return h && guideTileOK(h.x,h.y); })());
    if (!ok){ guideBump(); return true; } }
  return _doActionG(a); };
document.addEventListener('keydown', e=>{ if (!gActive() || $('scene').classList.contains('on')) return; const a=actOfKey(e.key);
  if (a==='finTour' && !gArr(gStep().el).includes('bend')){ e.stopImmediatePropagation(); e.preventDefault(); guideBump(); } }, true);
// survol d'un élément de l'interface
document.addEventListener('mouseover', e=>{ const s=gStep(); if (s && s.hoverEl && e.target.closest && e.target.closest('#'+s.hoverEl)) IT.hovEl=s.hoverEl; });
// affichage : mise en place de l'étape, cibles en surbrillance
// texte qui change avec la situation (étapes sur plusieurs tours)
setInterval(()=>{ const s=gStep(); if (!s || typeof s.t!=='function') return; const b=$('itut'); let t=''; try{ t=s.t(); }catch(e){} if (b.querySelector('.txt').textContent!==t) b.querySelector('.txt').textContent=t;
  const want=gArr(s.el); document.querySelectorAll('.blinkT').forEach(x=>{ if (!want.includes(x.id)) x.classList.remove('blinkT'); }); for (const id of want) if ($(id)) $(id).classList.add('blinkT'); }, 250);
const _itShowG = itShow;
itShow = function(){ const s=gStep(); if (s && s.setup && !s._set){ s._set=1; try{ s.setup(); }catch(e){ console.error(e); } }
  IT.hovEl=null; _itShowG();
  document.querySelectorAll('.blinkT').forEach(x=>x.classList.remove('blinkT')); for (const id of gArr(s.el).concat(s.hoverEl?[s.hoverEl]:[])) if ($(id)) $(id).classList.add('blinkT');
  if (G) refresh(); };
const _itStartG = itStart;
itStart = function(k){ if (ITUT[k]) ITUT[k].forEach(s=>delete s._set); _itStartG(k); };
const _cmG=computeMarks; computeMarks=function(){ _cmG(); const s=gStep(); if (!s || !G) return;
  const pulse=(st.frame>>4)%2; const col=pulse?'rgba(255,220,90,.70)':'rgba(255,240,170,.35)';
  for (const [x,y] of gTiles(s.click).concat(gTiles(s.hover))) st.marks.push([x+','+y,col]); };
// étapes devenues impossibles : elles se passent d'elles-mêmes (jamais de partie bloquée)
setInterval(()=>{ const s=gStep(); if (!s || !G || G.over) return; let skip=false; try{ skip = s.skipIf ? s.skipIf() : false; }catch(e){}
  if (skip){ IT.i++; IT.tick=0; if (IT.i>=ITUT[IT.k].length) itEnd(); else itShow(); } }, 600);
// survol validé
const gHov = f => ()=>{ const h=st.hover; return !!(h && gTiles(f).some(([a,b])=>a===h.x&&b===h.y)); };
// raccourcis pour écrire les étapes
const gU = id => G.units.find(u=>u.id===id);
const gAt = (id) => { const u=gU(id); return u?[[u.x,u.y]]:[]; };
const gFind = (pred) => { for (let y=0;y<G.H;y++) for (let x=0;x<G.W;x++) if (pred(G.map[y][x],x,y)) return [x,y]; return null; };
const gAll = (pred) => { const o=[]; for (let y=0;y<G.H;y++) for (let x=0;x<G.W;x++) if (pred(G.map[y][x],x,y)) o.push([x,y]); return o; };
const gGone = id => { const u=gU(id); return !u || u.done; };

// ======================= PROLOGUE 1 — les bases (Kessler), sur plusieurs tours =======================
function guideP1Setup(){ const O=G.units.filter(u=>u.side==='O'); const inf=O.filter(u=>U(u).fam==='inf');
  const by=(x,y)=>O.find(u=>u.x===x&&u.y===y);
  IT.p1={ u1:(by(16,5)||inf[0]).id, u2:(by(15,5)||inf[1]).id, u3:(by(16,4)||inf[2]).id, ul:(O.find(u=>U(u).fam==='infl')||{}).id };
  IT.nO=O.length; }
const P=()=>IT.p1||{};
// émeutier le plus proche (pour le survol)
const gNearEnemy = () => { const o=G.units.filter(u=>u.side==='A'); o.sort((a,b)=>a.x-b.x); return o.length?o[o.length-1]:null; };
// grenier neutre le plus proche de l'infanterie désignée
const gGrenier = () => { const u=gU(P().u3); if (!u) return null; let b=null; for (const [x,y] of gAll((t,x,y)=>t==='ville'&&G.own[y][x]!=='O')){ const d=dist(x,y,u.x,u.y); if (!b||d<b.d) b={x,y,d}; } return b; };
// case atteignable la plus proche d'une cible
const gToward = (u,tx,ty) => { const R=reach(u); let b=null; for (const k in R){ const r=R[k]; if (!r.end||r.load||(unitAt(r.x,r.y)&&unitAt(r.x,r.y)!==u)) continue; const d=dist(r.x,r.y,tx,ty)*10+r.c*.1; if (!b||d<b.d) b={x:r.x,y:r.y,d}; } return b?[[b.x,b.y]]:[]; };
// une attaque possible pour une unité libre : {u, spot, e}
function gAttackPlan(){ const V=visibleSet('O');
  for (const u of G.units.filter(u=>u.side==='O'&&!u.done&&U(u).rng[1]>0&&u.id!==P().u3)){ const R=reach(u);
    for (const e of G.units.filter(e=>e.side==='A'&&V.has(e.x+','+e.y))){
      if (targetsFrom(u,u.x,u.y,(u.mvUsed||0)>0).includes(e)) return {u:u.id,spot:[u.x,u.y],e:e.id};
      if (U(u).rng[0]>1) continue;
      for (const k in R){ const r=R[k]; if (!r.end||r.load||unitAt(r.x,r.y)) continue; if (targetsFrom(u,r.x,r.y,true).includes(e)) return {u:u.id,spot:[r.x,r.y],e:e.id}; } } }
  return null; }
// étape « en plusieurs tours » : capture du grenier
const capStep = {w:'kessler',e:'determination',
  t:()=>{ const u=gU(P().u3), g=gGrenier(); if (!u||!g) return "Termine ton tour."; if (u.done) return "Termine ton tour : ton infanterie continuera vers le grenier au prochain.";
    if (st.mode==='action' && st.sel===u) return u.x===g.x&&u.y===g.y ? "Choisis « Capturer » : deux tours dessus et il est à nous." : "Choisis « Terminer » : elle repartira au prochain tour.";
    if (st.sel===u && st.mode==='move') return u.x===g.x&&u.y===g.y ? "Reclique sur elle pour ouvrir son menu." : "Avance-la vers le grenier en surbrillance.";
    return "Clique sur ton infanterie : on va prendre le grenier neutre."; },
  click:()=>{ const u=gU(P().u3), g=gGrenier(); if (!u||!g||u.done) return []; if (st.sel===u && st.mode==='move') return (u.x===g.x&&u.y===g.y)?[[u.x,u.y]]:gToward(u,g.x,g.y); return st.mode==='idle'?[[u.x,u.y]]:[]; },
  hover:()=>{ const g=gGrenier(); return g?[[g.x,g.y]]:[]; },
  menu:()=>{ const u=gU(P().u3), g=gGrenier(); return u&&g&&u.x===g.x&&u.y===g.y?['Capturer']:['Terminer']; },
  el:()=>{ const u=gU(P().u3); return !u||u.done?['bend']:[]; }, keys:()=>{ const u=gU(P().u3); return !u||u.done?['finTour']:[]; },
  setup:()=>{ IT.endOK=true; },
  done:()=>Object.values(G.capt).some(c=>(gU(c.id)||{}).side==='O'), skipIf:()=>!gU(P().u3)||!gGrenier()};
// étape « en plusieurs tours » : attaquer quand un émeutier est à portée
const atkStep = {w:'kessler',e:'colere',
  t:()=>{ if (st.mode==='target') return "Clique sur l'émeutier en surbrillance pour frapper. La bulle annonce les dégâts et la riposte.";
    if (st.mode==='action') return "Choisis « Attaquer ».";
    const p=IT.atk; if (!p) return "Aucun émeutier à portée : termine ton tour, ils approchent.";
    if (st.sel && st.sel.id===p.u && st.mode==='move') return "Clique sur la case en surbrillance, à côté de l'émeutier.";
    return "Un émeutier est à portée : clique sur l'unité en surbrillance."; },
  click:()=>{ const p=IT.atk; if (!p) return []; const u=gU(p.u), e=gU(p.e); if (!u||!e) return [];
    if (st.mode==='target') return [[e.x,e.y]]; if (st.sel===u && st.mode==='move') return [p.spot]; return st.mode==='idle'?[[u.x,u.y]]:[]; },
  menu:['Attaquer'], el:()=>IT.atk?[]:['bend'], keys:()=>IT.atk?[]:['finTour'],
  done:()=>G.units.some(u=>u.side==='O'&&(u.atkN||0)>0) || (IT.atkDone===true), skipIf:()=>!G.units.some(u=>u.side==='A')};
setInterval(()=>{ if (IT.k!=='intro' || gStep()!==atkStep || !G || G.over) return;
  if (st.mode==='idle' && G.turn==='O'){ const p=IT.atk; if (!p || !gU(p.u) || !gU(p.e) || gU(p.u).done) IT.atk=gAttackPlan(); } }, 300);
ITUT.intro=[
  {w:'kessler',e:'joie',t:"Clique sur l'infanterie en surbrillance.",setup:guideP1Setup,click:()=>gAt(P().u1),done:()=>st.sel&&st.sel.id===P().u1&&st.mode==='move'},
  {w:'kessler',e:'determination',t:"Clique sur la case en surbrillance : elle y va.",click:()=>[[14,5]],done:()=>{ const u=gU(P().u1); return u&&u.x===14&&u.y===5&&st.mode==='action'; }},
  {w:'kessler',e:'neutre',t:"Choisis « Terminer » : son action est finie pour ce tour.",menu:['Terminer'],done:()=>gGone(P().u1)},
  {w:'kessler',e:'neutre',t:"Clique sur cette deuxième infanterie.",click:()=>gAt(P().u2),done:()=>st.sel&&st.sel.id===P().u2&&st.mode==='move'},
  {w:'kessler',e:'determination',t:"Avance-la d'une seule case.",click:()=>[[15,6]],done:()=>{ const u=gU(P().u2); return u&&u.x===15&&u.y===6&&st.mode==='action'; }},
  {w:'kessler',e:'neutre',t:"Il lui reste des points de mouvement : choisis « Attendre », elle pourra repartir.",menu:['Attendre'],done:()=>{ const u=gU(P().u2); return u&&!u.done&&st.mode==='idle'; }},
  {w:'kessler',e:'joie',t:"Reprends-la : clique dessus.",click:()=>gAt(P().u2),done:()=>st.sel&&st.sel.id===P().u2&&st.mode==='move'},
  {w:'kessler',e:'determination',t:"Avance-la encore d'une case avec ses PM restants.",click:()=>[[14,6]],done:()=>{ const u=gU(P().u2); return u&&u.x===14&&u.y===6&&st.mode==='action'; }},
  {w:'kessler',e:'neutre',t:"Choisis « Terminer ».",menu:['Terminer'],done:()=>gGone(P().u2)},
  {w:'kessler',e:'moqueur',t:"Survole l'émeutier en surbrillance : en rouge, ce qu'il peut atteindre.",hover:()=>{ const e=gNearEnemy(); return e?[[e.x,e.y]]:[]; },done:gHov(()=>{ const e=gNearEnemy(); return e?[[e.x,e.y]]:[]; })},
  {w:'kessler',e:'neutre',t:"Clique sur ton infanterie lourde.",click:()=>gAt(P().ul),done:()=>st.sel&&st.sel.id===P().ul&&st.mode==='move',skipIf:()=>!gU(P().ul)},
  {w:'kessler',e:'determination',t:"Mets-la dans la forêt : elle y est mieux protégée, et cachée dans le brouillard.",click:()=>[[17,7]],done:()=>{ const u=gU(P().ul); return u&&u.x===17&&u.y===7&&st.mode==='action'; },skipIf:()=>!gU(P().ul)},
  {w:'kessler',e:'neutre',t:"Choisis « Terminer ».",menu:['Terminer'],done:()=>gGone(P().ul)},
  {w:'kessler',e:'neutre',t:"Survole la montagne : à pied seulement, +1 vision et +1 portée, mais −1 PM pour en redescendre.",hover:()=>[[17,0]],done:gHov(()=>[[17,0]])},
  {w:'kessler',e:'joie',t:"Clique sur ta caserne, puis choisis une unité à produire.",click:()=>gAll((t,x,y)=>BUILDS[t]&&G.own[y][x]==='O'&&!unitAt(x,y)),prod:1,setup:()=>{ IT.nO=G.units.filter(u=>u.side==='O').length; },done:()=>G.units.filter(u=>u.side==='O').length>IT.nO,skipIf:()=>!gAll((t,x,y)=>BUILDS[t]&&G.own[y][x]==='O'&&!unitAt(x,y)).length},
  capStep,
  atkStep,
  {w:'kessler',e:'neutre',t:"Termine ton tour : bouton « Fin du tour » ou Espace.",el:'bend',keys:['finTour'],setup:()=>{ IT.d0=G.day; },done:()=>G.day>IT.d0&&G.turn==='O'},
  {w:'kessler',e:'joie',t:"À toi maintenant : reprends les greniers ou disperse la foule.",done:()=>IT.tick>10}];
// ======================= PROLOGUE 2 — le combat (Pip) =======================
ITUT.p2=[
  {w:'pip',e:'peur',t:"Les chariots avancent seuls vers le poste. Survole-en un : il faut les protéger.",hover:()=>G.units.filter(u=>u.escort).map(u=>[u.x,u.y]),done:gHov(()=>G.units.filter(u=>u.escort).map(u=>[u.x,u.y]))},
  {w:'pip',e:'determination',t:"Clique sur ton artillerie : elle tire de loin, mais ne bouge pas et ne tire pas le même tour.",click:()=>G.units.filter(u=>u.side==='O'&&U(u).fam==='art'&&!u.done).map(u=>[u.x,u.y]),done:()=>st.sel&&U(st.sel).fam==='art'&&st.mode==='move',skipIf:()=>!G.units.some(u=>u.side==='O'&&U(u).fam==='art'&&!u.done)},
  {w:'pip',e:'neutre',t:"Reclique sur elle pour ouvrir son menu sans la déplacer.",click:()=>st.sel&&U(st.sel).fam==='art'?[[st.sel.x,st.sel.y]]:[],done:()=>st.mode==='action',skipIf:()=>!(st.sel&&U(st.sel).fam==='art')&&st.mode!=='action'},
  {w:'pip',e:'neutre',t:"Choisis « Terminer » : immobile, elle pourra tirer au prochain tour.",menu:['Terminer'],done:()=>st.mode==='idle'},
  {w:'pip',e:'joie',t:"Survole ta ville : une unité dessus récupère 2 PV gratuits à chaque tour.",hover:()=>gAll((t,x,y)=>TINFO[t].prop&&t!=='qg'&&G.own[y][x]==='O'),done:gHov(()=>gAll((t,x,y)=>TINFO[t].prop&&t!=='qg'&&G.own[y][x]==='O'))},
  {w:'pip',e:'surprise',t:"Ta jauge est à moitié : clique sur « Petit » pour lancer le petit pouvoir.",el:'bp',pick:1,click:()=>st.mode==='pick'?gAll(()=>true):[],setup:()=>{ G.meter.O=Math.max(G.meter.O,G.gmax.O/2); refresh(); },done:()=>!!G.power.O},
  {w:'pip',e:'joie',t:"Pleine, la jauge offre le grand pouvoir, bien plus fort. Survole-la.",hoverEl:'meterO',done:()=>IT.hovEl==='meterO'},
  {w:'pip',e:'neutre',t:"Appuie sur Tab (ou X à la manette) : le curseur passe à ta prochaine unité.",keys:['suivante'],setup:()=>{ IT.nu=NU.i; },done:()=>NU.i!==IT.nu},
  {w:'pip',e:'neutre',t:"Clique sur « ? » pour ouvrir l'aide.",el:'bhelp',done:()=>$('mhelp').classList.contains('on')},
  {w:'pip',e:'determination',t:"Clique sur « Forces et faiblesses ».",el:['mhelp'],done:()=>$('mtab').classList.contains('on')},
  {w:'pip',e:'joie',t:"Ferme le tableau avec « Compris ».",el:['mtab'],done:()=>!$('mtab').classList.contains('on')}];

// ======================= PROLOGUE 3 — le terrain et les armes (Veyne) =======================
const gFund = n => { if (G.funds.O<n) G.funds.O=n; refresh(); };
ITUT.p3=[
  {w:'veyne',e:'neutre',t:"Brouillard : on ne voit que ce que nos unités voient. Survole une case sombre.",hover:()=>{ const V=visibleSet('O'); return gAll((t,x,y)=>!V.has(x+','+y)&&x<8); },done:()=>{ const h=st.hover; return !!(h&&inMap(h.x,h.y)&&!visibleSet('O').has(h.x+','+h.y)); },skipIf:()=>!G.fog},
  {w:'veyne',e:'neutre',t:"Ici on tient six jours. Survole l'objectif : des vagues arrivent aux jours 2 et 4.",hoverEl:'objl',done:()=>IT.hovEl==='objl'},
  {w:'veyne',e:'determination',t:"Clique sur ta base aérienne et produis une unité aérienne.",click:()=>gAll((t,x,y)=>t==='base'&&G.own[y][x]==='O'&&!unitAt(x,y)),prod:1,setup:()=>gFund(10000),done:()=>G.units.some(u=>u.side==='O'&&U(u).mt==='air'),skipIf:()=>!gFind((t,x,y)=>t==='base'&&G.own[y][x]==='O')},
  {w:'veyne',e:'neutre',t:"Elle survole tout. Seuls l'anti-aérien et les avions peuvent la toucher : survole-la.",hover:()=>G.units.filter(u=>u.side==='O'&&U(u).mt==='air').map(u=>[u.x,u.y]),done:gHov(()=>G.units.filter(u=>u.side==='O'&&U(u).mt==='air').map(u=>[u.x,u.y])),skipIf:()=>!G.units.some(u=>u.side==='O'&&U(u).mt==='air')},
  {w:'veyne',e:'determination',t:"Clique sur ton port et produis un navire.",click:()=>gAll((t,x,y)=>t==='port'&&G.own[y][x]==='O'&&!unitAt(x,y)),prod:1,setup:()=>gFund(12000),done:()=>G.units.some(u=>u.side==='O'&&U(u).naval),skipIf:()=>!gFind((t,x,y)=>t==='port'&&G.own[y][x]==='O')},
  {w:'veyne',e:'neutre',t:"Clique sur l'infanterie en surbrillance.",setup:()=>{ const n=G.units.find(u=>u.side==='O'&&U(u).naval); IT.p3={n:n&&n.id}; if (n) for (const i of G.units.filter(u=>u.side==='O'&&['inf','infl'].includes(U(u).fam)&&!u.done)){ const r=reach(i)[n.x+','+n.y]; if (r&&r.load){ IT.p3.i=i.id; break; } } },
    click:()=>gAt((IT.p3||{}).i),done:()=>st.sel&&st.sel.id===(IT.p3||{}).i&&st.mode==='move',skipIf:()=>!(IT.p3&&gU(IT.p3.i)&&gU(IT.p3.n))},
  {w:'veyne',e:'determination',t:"Amène-la sur le navire : elle embarque.",click:()=>{ const n=gU((IT.p3||{}).n); return n&&st.R&&st.R[n.x+','+n.y]?[[n.x,n.y]]:(n?[[n.x,n.y]]:[]); },done:()=>{ const n=gU((IT.p3||{}).n); return !!(n&&n.cargo.length); },skipIf:()=>{ const n=gU((IT.p3||{}).n); return !n||(st.sel&&st.R&&!st.R[n.x+','+n.y]); }},
  {w:'veyne',e:'neutre',t:"Termine ton tour : le navire partira au prochain.",el:'bend',keys:['finTour'],done:()=>G.day>=2&&G.turn==='O',skipIf:()=>{ const n=gU((IT.p3||{}).n); return !n||!n.cargo.length; }},
  {w:'veyne',e:'determination',t:"Clique sur le navire, puis sur une case de mer près de la côte.",click:()=>{ const n=gU((IT.p3||{}).n); if (!n) return []; if (st.sel===n && st.R) return Object.values(st.R).filter(r=>r.end).map(r=>[r.x,r.y]); return [[n.x,n.y]]; },done:()=>{ const n=gU((IT.p3||{}).n); return !!(n&&st.sel===n&&st.mode==='action'); },skipIf:()=>{ const n=gU((IT.p3||{}).n); return !n||!n.cargo.length; }},
  {w:'veyne',e:'neutre',t:"Choisis « Débarquer », puis la case de terre où poser l'infanterie.",menu:['Débarquer'],click:()=>{ const n=gU((IT.p3||{}).n); return n&&n.cargo.length&&st.mode==='unload'?unloadSpots(n,n.cargo[0]):[]; },done:()=>IT.unloaded,skipIf:()=>{ const n=gU((IT.p3||{}).n); return !n||(!n.cargo.length&&!IT.unloaded)||(st.mode==='action'&&!(n.cargo.length&&unloadSpots(n,n.cargo[0]).length)); }}];

// ======================= PROLOGUE 4 — les transports (Varenko) =======================
const gTr = () => G.units.filter(u=>u.side==='O'&&U(u).trans&&!U(u).naval);
ITUT.transport=[
  {w:'varenko',e:'neutre',t:"Clique sur l'infanterie en surbrillance.",setup:()=>{ IT.p4={}; for (const t of gTr()) for (const i of G.units.filter(u=>u.side==='O'&&['inf','infl'].includes(U(u).fam)&&!u.done)){ const r=reach(i)[t.x+','+t.y]; if (r&&r.load&&!IT.p4.t) IT.p4={t:t.id,i:i.id}; } },
    click:()=>gAt((IT.p4||{}).i),done:()=>st.sel&&st.sel.id===(IT.p4||{}).i&&st.mode==='move',skipIf:()=>!(IT.p4&&gU(IT.p4.i)&&gU(IT.p4.t))},
  {w:'varenko',e:'determination',t:"Amène-la sur le transporteur : elle embarque.",click:()=>gAt((IT.p4||{}).t),done:()=>{ const t=gU((IT.p4||{}).t); return !!(t&&t.cargo.length); }},
  {w:'varenko',e:'neutre',t:"Clique sur le transporteur, puis sur une case vers l'ouest : il emmène son passager.",click:()=>{ const t=gU((IT.p4||{}).t); if (!t) return []; if (st.sel===t && st.R) return Object.values(st.R).filter(r=>r.end&&r.x<t.x).map(r=>[r.x,r.y]); return [[t.x,t.y]]; },done:()=>{ const t=gU((IT.p4||{}).t); return !!(t&&st.sel===t&&st.mode==='action'); }},
  {w:'varenko',e:'neutre',t:"Choisis « Débarquer », puis une case à côté.",menu:['Débarquer'],click:()=>{ const t=gU((IT.p4||{}).t); return t&&t.cargo.length&&st.mode==='unload'?unloadSpots(t,t.cargo[0]):[]; },done:()=>IT.unloaded,skipIf:()=>{ const t=gU((IT.p4||{}).t); return !t||(st.mode==='action'&&!(t.cargo.length&&unloadSpots(t,t.cargo[0]).length)); }},
  {w:'varenko',e:'determination',t:"Ensuite, chaque unité doit rejoindre la Faille et choisir « Traverser ». Survole-la.",hover:()=>G.faille||[],done:gHov(()=>G.faille||[])}];

// tous les tutoriels interactifs sont imposés, sans bouton « Passer »
FORCED.length=0; FORCED.push(...Object.keys(ITUT));
// le P1 retient l'IA jusqu'à l'étape « Fin du tour »
aiTurn = (old => async function(){ if (IT.k==='intro' && !IT.endOK && G && G.turn==='A'){ st.busy=false; endTurn(); afterTurnStart(); return; } return old(); })(aiTurn);
// déclencheurs du prologue
missionTutos = (old => async function(id){
  if (id==='P1'){ IT.endOK=false; itStart('intro'); return; }
  if (id==='P2'){ itStart('p2'); return; }
  if (id==='P3'){ itStart('p3'); return; }
  if (id==='P4'){ itStart('transport'); return; }
  return old(id); })(missionTutos);
// en glisser-déposer, on ne peut lâcher que sur une case autorisée

// ======================= TUTORIELS DE CAMPAGNE : même format guidé =======================
const gOwnU = () => G.units.filter(u=>u.side==='O').map(u=>[u.x,u.y]);
const gTer = (...T) => () => gAll(t=>T.includes(t));
const gSurv = (w,e,t,f) => [{w,e,t,hover:f,done:gHov(f),skipIf:()=>!gTiles(f).length}];
Object.assign(ITUT, {
  g_ete: gSurv('serena','neutre',"Été : le ciel est dégagé, toutes les unités voient une case plus loin. Survole une de tes unités.",gOwnU),
  g_automne: gSurv('serena','doute',"Automne : hors des routes, la boue ralentit les roues et les chenilles. Survole une route.",gTer('route','pont')),
  g_hiver: gSurv('serena','neutre',"Hiver : la neige ralentit tout le monde hors des routes, mais les rivières gèlent. Survole une rivière.",()=>{ const r=gAll(t=>t==='riviere'); return r.length?r:gAll(t=>t==='route'); }),
  g_brouillard: gSurv('veyne','neutre',"Brouillard : on ne voit que ce que nos unités voient. Survole une case sombre.",()=>{ const V=visibleSet('O'); return gAll((t,x,y)=>!V.has(x+','+y)).slice(0,60); }),
  g_convoi: gSurv('serena','neutre',"Le convoi file vers l'ouest : détruis deux chariots avant qu'ils ne sortent. Survole-en un.",()=>G.units.filter(u=>u.convoy).map(u=>[u.x,u.y])),
  g_retraite2: gSurv('varenko','neutre',"Pas de Faille ici : en fin de mission, on évacue par le bord ouest. Survole ce bord.",()=>[...Array(G.H).keys()].map(y=>[0,y])),
  g_negociation: gSurv('veyne','neutre',"Corwin est un marchand : mets la pression sur son QG et il voudra parler. Survole son QG.",()=>gAll((t,x,y)=>t==='qg'&&G.own[y][x]==='A')),
  g_glace: gSurv('serena','neutre',"Ce lac est gelé : l'infanterie peut le traverser, le reste non. Survole-le.",gTer('lac','glace')),
  g_secrete: gSurv('veyne','surprise',"Une mission que personne n'a ordonnée : ce genre de chance ne revient pas. Survole ton QG.",()=>gAll((t,x,y)=>t==='qg'&&G.own[y][x]==='O')),
  g_faille: gSurv('serena','determination',"Ici, la Faille rend à nos unités la technologie du palier 1. Survole-la.",()=>G.faille||[]),
  g_aerien: gSurv('kessler','surprise',"Aldaria a une base aérienne. Seuls l'anti-aérien et les avions touchent ses unités volantes. Survole-la.",()=>gAll((t,x,y)=>t==='base'&&G.own[y][x]==='A')),
  g_powEnnemi: [{w:'varenko',e:'neutre',t:"L'ennemi aussi a une jauge, cachée. Quand il frappe, il frappe fort : survole son portrait.",hoverEl:'imgA',done:()=>IT.hovEl==='imgA'}],
});
FORCED.length=0; FORCED.push(...Object.keys(ITUT));
// les explications en bloc disparaissent : en mission, chaque tutoriel passe par le format guidé
const G_DROP = ['bases','naval','retraite','retraite8','prison','jauge']; // déjà couverts par un tutoriel guidé
tuto = (old => async function(k){
  const inMission = G && !G.over && CAMP;
  if (inMission && (G_DROP.includes(k) || ITUT['g_'+k])){
    if (OPT.tuto===false || TSEEN[k]) return; TSEEN[k]=1; try{ localStorage.setItem('wt_tuto',JSON.stringify(TSEEN)); }catch(e){}
    if (ITUT['g_'+k]) itStart('g_'+k); return; }
  return old(k); })(tuto);
// file d'attente : un tutoriel à la fois, les suivants attendent leur tour
IT.q=[];
itStart = (old => function(k){ if (IT.k && IT.k!==k){ if (!IT.q.includes(k) && !TSEEN['i_'+k]) IT.q.push(k); return; } old(k); })(itStart);
itEnd = (old => function(){ const k=IT.k; old();
  // ce que le prologue a appris n'est plus réexpliqué en campagne
  const learnt = {intro:['bases'], p2:['jauge','i_jauge','i_table'], p3:['brouillard','naval','i_naval','i_air','aerien'], transport:[]}[k];
  if (learnt){ learnt.forEach(x=>TSEEN[x]=1); try{ localStorage.setItem('wt_tuto',JSON.stringify(TSEEN)); }catch(e){} }
  if (IT.q.length) setTimeout(()=>{ if (G && !G.over) itStart(IT.q.shift()); else IT.q=[]; }, 300); })(itEnd);

// ======================= tutoriels vus : propres à chaque campagne (pas de doublon en reprenant une partie) =======================
const allTutoKeys = () => { const o={}; for (const k in TUTO) o[k]=1; for (const k in ITUT) o['i_'+k]=1; o.i_table=1; return o; };
saveC = (old => function(){ if (C) C.tseen=Object.assign({}, TSEEN); return old(); })(saveC);
loadC = (old => function(n){ const r=old(n); if (r && C){
  // ancienne sauvegarde sans trace : tout est considéré comme vu
  TSEEN = C.tseen ? Object.assign({}, C.tseen) : allTutoKeys();
  try{ localStorage.setItem('wt_tuto',JSON.stringify(TSEEN)); }catch(e){} }
  return r; })(loadC);
// reprise en pleine mission : aucun tutoriel guidé ne redémarre au milieu
resumeMid = (old => function(){ IT.k=null; IT.q=[]; $('itut').classList.remove('on'); IT.endOK=true; return old(); })(resumeMid);

// prologue passé (après une première campagne) : ce qu'il enseigne est considéré comme vu
const G_PRO_LEARNT = ['bases','jauge','i_jauge','i_table','brouillard','naval','i_naval','i_air','aerien','i_intro','i_p2','i_p3','i_transport'];
setInterval(()=>{ if (C && C.f && C.f.proPasse && !C.f.proLearnt){ C.f.proLearnt=true; G_PRO_LEARNT.forEach(k=>TSEEN[k]=1); try{ localStorage.setItem('wt_tuto',JSON.stringify(TSEEN)); }catch(e){} } }, 1000);
