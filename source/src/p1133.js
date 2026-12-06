// ======================= 1.13.3 =======================

// ---------- révélations : une réplique avant « Relevés n° 4 » et « Ordre scellé » ----------
checkRevs = (old => function(id){ if (C) C.f.revFrom=id; return old(id); })(checkRevs);
const REV_PRE = {
  R02: id => say('serena', id==='M3B' ? "Pendant que vous teniez les collines, j'ai relancé mes mesures. Regardez ça." : "Pendant que vous preniez le port, j'ai relancé mes mesures. Regardez ça.", 'doute'),
  R04: id => say('veyne', (id==='M4A' ? "Pendant que vous fouilliez cette abbaye" : "Pendant que vous chassiez ce convoi")+", j'ai fouillé certains tiroirs. Lisez ça, et oubliez où vous l'avez eu.", 'neutre')};
showNewRevs = async function(){
  while (C.newRevs.length){ const r=C.newRevs.shift(); const R=REV[r];
    if (REV_PRE[r]) await playLines([REV_PRE[r](C.f.revFrom||'')]);
    sfx('revelation'); $('rvT').textContent=R[0]; $('rvF').textContent=R[1]; $('rvX').textContent=R[2]; show('mrev'); saveC();
    await new Promise(res=>{ $('rvOk').onclick=()=>{ hide('mrev'); res(); }; }); await tuto('revelation'); } };

// ---------- pouvoirs du général ennemi : affichés une fois vus ----------
function powSeenStore(){ if (CAMP && C){ C.f.powSeen=C.f.powSeen||{}; return C.f.powSeen; } G.powSeen=G.powSeen||{}; return G.powSeen; }
usePower = (old => function(side, lvl, picks){ if (side==='A' && G){ const st0=powSeenStore(), g=G.gen.A; st0[g]=st0[g]||{}; st0[g][lvl]=1; if (CAMP && C) saveC(); } return old(side, lvl, picks); })(usePower);
refresh = (old => function(){ old(); if (!G || !$('pwA')) return;
  const g=G.gen.A, none=GEN[g]&&GEN[g].none; $('pwA').style.visibility=none?'hidden':'visible'; if (none) return;
  const seen=(powSeenStore()[g])||{};
  for (const [lvl,id,lab] of [['p','bpA','Petit'],['g','bgA','Grand']]){ const b=$(id); let d=null; try{ d=powDef(g,lvl,'A'); }catch(e){}
    if (seen[lvl] && d){ b.textContent=lab+' : '+d.n; b.title=d.d||''; } else { b.textContent=lab+' : ???'; b.title='Pouvoir encore inconnu : il apparaîtra dès que ce général l\'aura utilisé.'; }
    b.classList.toggle('act', G.power.A===lvl); } })(refresh);
['bpA','bgA'].forEach(id=>{ const b=$(id); if (b) b.onclick=e=>e.preventDefault(); });

// ---------- missions sans production (Fort Givre) ----------
buildList = (old => function(side, x, y){ if (G && G.obj && G.obj.noBuild) return []; return old(side, x, y); })(buildList);
aiProduce = (old => function(side){ if (G && G.obj && G.obj.noBuild) return []; return old(side); })(aiProduce);

// ---------- convoi et messagers : points de départ fixes, loin d'Ostral ----------
const RUN_SPOTS = { M4B:[[9,3],[10,9],[9,14]], M7A:[[17,3],[17,11]], M7B:[[16,0],[12,9]] };
spawnSpecial = (old => function(){ const o=G.obj, sp=RUN_SPOTS[G.mapId]; if (!sp || (!o.convoy && !o.msg)) return old();
  const free=(x,y,key)=>{ for (const [a,b] of [[x,y],...nearAround(x,y)]) if (inMap(a,b)&&!unitAt(a,b)&&costFor(UNITS[key],a,b)!=null) return [a,b]; return null; };
  if (o.convoy) for (const [x,y] of sp){ const s=free(x,y,'A-sout-1'); if (s){ const u=addUnit('A-sout-1','A',s[0],s[1]); u.convoy=true; } }
  if (o.msg){ const key=G.mapId==='M7B'?'A-nav-1':'A-ecl-1'; const pts=sp.slice(); if (Math.random()<.5) pts.reverse();
    pts.forEach(([x,y],i)=>{ const s=free(x,y,key); if (!s) return; const u=addUnit(key,'A',s[0],s[1]); u.msg=true; if (i===1) u.leurre=true; }); }
})(spawnSpecial);
// course vers l'ouest par le plus court chemin (plus de blocage derrière une montagne ou une île)
runWest = (old => function(u){
  if (u.x===0){ if (u.leurre){ G.units=G.units.filter(z=>z!==u); logMsg('Le leurre a quitté la carte.','A'); return null; } return old(u); }
  const def=U(u); const goals=[]; for (let y=0;y<G.H;y++) if (costFor(def,0,y)!=null) goals.push([0,y]);
  if (!goals.length) return old(u);
  const D=strictDist(def,goals), R=reach(u), lim=u.convoy?2:4; let b=null;
  for (const k in R){ const r=R[k]; if (!r.end || r.load || (unitAt(r.x,r.y)&&unitAt(r.x,r.y)!==u)) continue; if (Math.abs(r.x-u.x)+Math.abs(r.y-u.y)>lim) continue;
    const v=D[k]; if (v==null) continue; if (!b||v<b.v||(v===b.v&&r.x<b.x)) b={x:r.x,y:r.y,v}; }
  return b ? {R, x:b.x, y:b.y} : null; })(runWest);
function strictDist(def, targets){ const D={}, q=[]; for (const [x,y] of targets){ D[x+','+y]=0; q.push([0,x,y]); }
  while (q.length){ q.sort((a,b)=>a[0]-b[0]); const [c,x,y]=q.shift(); if (c>D[x+','+y]) continue;
    for (const [dx,dy] of DIRS){ const nx=x+dx, ny=y+dy; if (!inMap(nx,ny)) continue; const mc=costFor(def,nx,ny); if (mc==null) continue; const nc=c+mc, k=nx+','+ny; if (D[k]==null||D[k]>nc){ D[k]=nc; q.push([nc,nx,ny]); } } }
  return D; }
// le leurre abattu : la mission continue
kill = (old => function(u, by){ if (!u.leurre) return old(u, by);
  u.msg=false; const r=old(u, by); logMsg('Ce n\'était qu\'un leurre !','O');
  const w = G.gen.O==='veyne' ? 'veyne' : 'varenko';
  const t = w==='veyne' ? (G.msgKilled ? "Du vent, en effet. Le vrai message, on l'a déjà." : "Du vent, en effet. Il reste l'autre.")
                        : (G.msgKilled ? "Une sacoche vide. Le vrai est déjà tombé." : "Une sacoche vide. Le vrai court encore.");
  setTimeout(()=>midLines([say(w, t, 'neutre')]), 500); return r; })(kill);

// ---------- Fort Givre : renforts d'Ostral au jour 4 ----------
startTurn = (old => function(side){ old(side); if (!G || G.over || side!=='O' || !G.obj.renfO || G.day!==G.obj.renfO || G.renfODone) return;
  G.renfODone=true; const p=G.pal.O; let n=0;
  const place=(key, cands)=>{ for (const [x,y] of cands) if (inMap(x,y)&&!unitAt(x,y)&&costFor(UNITS[key],x,y)!=null){ addUnit(key,'O',x,y); n++; return true; } return false; };
  const north=[]; for (let y=0;y<4;y++) for (let x=G.W-1;x>=Math.floor(G.W/2);x--) north.push([x,y]);
  for (const f of ['inf','inf','inf','ecl']){ const key=UNITS[`O-${f}-${p}`]?`O-${f}-${p}`:`O-${f}-1`; place(key, north); }
  const se=[]; for (let y=G.H-1;y>=0;y--) for (let x=G.W-1;x>=0;x--) se.push([x,y]); se.sort((a,b)=>(G.W-1-a[0]+G.H-1-a[1])-(G.W-1-b[0]+G.H-1-b[1]));
  const ak=UNITS[`O-air-${p}`]?`O-air-${p}`:'O-air-1'; place(ak, se);
  if (n){ logMsg('Les renforts d\'Ostral arrivent : infanterie au nord, appui aérien au sud-est.','O'); G.renfOSay=true; }
})(startTurn);
afterTurnStart = (old => function(){ old(); if (!G || G.over || G.turn!=='O' || !G.renfOSay) return; G.renfOSay=false;
  midLines([say('varenko','Vous voilà. Un jour de plus, et je vous comptais parmi les pertes.','neutre')]); })(afterTurnStart);

// ---------- IA : transport terrestre ----------
function aiGoals(side){ const goals=[];
  for (let y=0;y<G.H;y++) for (let x=0;x<G.W;x++) if (TINFO[G.map[y][x]].prop && G.own[y][x]!==side) goals.push([x,y]);
  for (const e of G.units) if (e.side!==side && !e.convoy && !e.msg) goals.push([e.x,e.y]);
  return goals; }
const isTruck = u => U(u).trans && !U(u).naval && !u.convoy && !u.msg && !u.escort && !u.machine;
function footDef(side){ return Object.values(UNITS).find(d=>d.side===side && d.fam==='inf' && !d.emeutier); }
function aiLandPhase(side){
  const trucks=G.units.filter(u=>u.side===side && !u.done && isTruck(u)); if (!trucks.length) return;
  const goals=aiGoals(side); if (!goals.length) return;
  const fd=footDef(side); if (!fd) return; const DF=distMapFor(fd, goals);
  const far=u=>{ const v=DF[u.x+','+u.y]; return v!=null && v>10; };
  const unload=t=>{ for (const [dx,dy] of DIRS){ if (!t.cargo.length) break; const a=t.x+dx, b=t.y+dy; if (!inMap(a,b)||unitAt(a,b)) continue;
      const c=t.cargo[0]; if (costFor(U(c),a,b)==null) continue; t.cargo.shift(); c.x=a; c.y=b; c.done=true; c.mvUsed=0; G.units.push(c); logMsg(`${U(c).n} débarque.`, side); } };
  for (const t of trucks){
    if (t.cargo.length){ // livrer : rouler vers l'objectif, déposer à 2 ou 3 cases
      const D=distMapFor(U(t), goals), R=reach(t); let best=null;
      for (const k in R){ const r=R[k]; if (!r.end || r.load || (unitAt(r.x,r.y)&&unitAt(r.x,r.y)!==t)) continue; const v=D[k]; if (v==null) continue;
        const near=Math.min(...goals.map(([gx,gy])=>dist(r.x,r.y,gx,gy))); const sc = near<2 ? 50+v : v; // ne pas coller l'ennemi
        if (!best||sc<best.sc) best={x:r.x,y:r.y,sc}; }
      if (best){ t.x=best.x; t.y=best.y; }
      const near=Math.min(...goals.map(([gx,gy])=>dist(t.x,t.y,gx,gy)));
      if (near<=4 || !best) unload(t);
      t.done=true; continue; }
    // ramasser : infanterie lente loin de ses objectifs
    const cands=()=>G.units.filter(u=>u.side===side && !u.done && canCarry(t,u) && far(u) && !u.guard);
    const board=()=>{ let n=0; for (const u of cands()){ if (!canCarry(t,u)) break; const r=reach(u)[t.x+','+t.y]; if (!r || !r.load) continue;
        G.units=G.units.filter(o=>o!==u); u.boardedNow=true; u.done=true; t.cargo.push(u); n++; logMsg(`${U(u).n} embarque.`, side); } return n; };
    if (board()){ t.done=true; continue; }
    const cs=cands(); if (!cs.length) continue; // personne à porter : le chariot suit l'armée (comportement normal)
    const tg=[]; for (const u of cs) for (const [dx,dy] of DIRS) if (inMap(u.x+dx,u.y+dy)) tg.push([u.x+dx,u.y+dy]);
    const D=distMapFor(U(t), tg), R=reach(t); let best=null;
    for (const k in R){ const r=R[k]; if (!r.end || r.load || (unitAt(r.x,r.y)&&unitAt(r.x,r.y)!==t)) continue; const v=D[k]; if (v==null) continue; if (!best||v<best.v) best={x:r.x,y:r.y,v}; }
    if (best){ t.x=best.x; t.y=best.y; }
    board(); t.done=true; }
}
aiTurn = (old => async function(){ if (G && !G.over && G.turn==='A'){ try{ aiLandPhase('A'); }catch(e){ console.warn(e); } refresh(); } return old(); })(aiTurn);
// achat de chariots : objectifs lointains, au moins 3 fantassins à porter, 2 chariots au plus
aiProduce = (old => function(side){ const out=[];
  try{ if (side==='A' && G && !(G.obj&&G.obj.noBuild)){
    const trucks=G.units.filter(u=>u.side==='A' && isTruck(u)).length, goals=aiGoals('A'), fd=footDef('A');
    if (trucks<2 && goals.length && fd && Math.random()<.5){ const DF=distMapFor(fd, goals);
      const n=G.units.filter(u=>u.side==='A' && ['inf','infl'].includes(U(u).fam) && !u.guard && (DF[u.x+','+u.y]||0)>10).length;
      if (n>=3) outer: for (let y=0;y<G.H;y++) for (let x=0;x<G.W;x++){ if (G.map[y][x]!=='usine' || G.own[y][x]!=='A' || unitAt(x,y)) continue;
        const o=buildList('A',x,y).find(o=>o.ok && o.def.trans && !o.def.naval); if (o){ produce('A',o.def,x,y); out.push([x,y]); break outer; } } } } }catch(e){ console.warn(e); }
  return out.concat(old(side)); })(aiProduce);
objText = (old => function(){ let s=old(); if (G.obj.msg && RUN_SPOTS[G.mapId] && !G.msgKilled) s=s.replace('abattre le messager','abattre le messager (l\'un des deux est un leurre)'); return s; })(objText);
