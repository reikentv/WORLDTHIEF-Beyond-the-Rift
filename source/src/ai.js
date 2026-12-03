"use strict";
// ======================= IA =======================
function distMapFor(def, targets){
  const D={}, q=[];
  for (const [x,y] of targets){ D[x+','+y]=0; q.push([0,x,y]); }
  while(q.length){ q.sort((a,b)=>a[0]-b[0]); const [c,x,y]=q.shift(); if (c>D[x+','+y]) continue;
    for (const [dx,dy] of DIRS){ const nx=x+dx, ny=y+dy; if (!inMap(nx,ny)) continue;
      const mc=costFor(def,nx,ny); const nc=c+(mc==null?60:mc);
      if (D[nx+','+ny]==null||D[nx+','+ny]>nc){ D[nx+','+ny]=nc; q.push([nc,nx,ny]); } } }
  return D;
}
function aiPlan(u){
  const side=u.side, R=reach(u), V=visibleSet(side); const aggr = side==='A' && G.obj && G.obj.aggr; // mission où Aldaria fonce
  const enemies=G.units.filter(o=>o.side!==side && V.has(o.x+','+o.y));
  let best={score:-1e9,dest:[u.x,u.y],act:'wait'};
  const consider=(score,dest,act,tgt)=>{ if (G.devMarks && G.devMarks.some(m=>m[0]===dest[0]&&m[1]===dest[1])) score-=5000; if (score>best.score) best={score,dest,act,tgt}; };
  const goals=[];
  for (let y=0;y<G.H;y++) for (let x=0;x<G.W;x++) if (TINFO[G.map[y][x]].prop && G.own[y][x]!==side && (U(u).cap || G.map[y][x]==='qg')) goals.push([x,y]);
  for (const e of enemies) goals.push([e.x,e.y]);
  // la machine des deux mondes : Malvek fonce dessus
  if (G.obj && G.obj.machine2 && side==='A'){ const m=G.units.find(o=>o.machine); if (m){ goals.length=0; goals.push([m.x,m.y]); } }
  if (!goals.length){ const hq=hqOf(OPP[side]); if (hq) goals.push(hq); }
  const D=distMapFor(U(u),goals);
  const myHq=hqOf(side); const threat=myHq && enemies.some(e=>dist(e.x,e.y,myHq[0],myHq[1])<=4);
  for (const k in R){ const r=R[k]; if (!r.end||r.load) continue; const x=r.x, y=r.y;
    const terr=TINFO[G.map[y][x]].def*12;
    if (!isIndirect(u) || (x===u.x&&y===u.y)){
      for (const e of targetsFrom(u,x,y)){ const f=forecast(u,e,x,y); const avg=(f.lo+f.hi)/2, cavg=(f.clo+f.chi)/2;
        let s=U(e).cost*Math.min(avg,e.hp)/100 - U(u).cost*cavg/100*.8; if (avg>=e.hp) s+=U(e).cost*.6; if (e.machine) s+=6000;
        if (G.capt[e.x+','+e.y]) s+=3000; if (myHq&&dist(e.x,e.y,myHq[0],myHq[1])<=3) s+=2500;
        consider(s+terr+200+(aggr?600:0),[x,y],'attack',e); } }
    if (canCapture(u,x,y)){ let s=1800+(G.map[y][x]==='qg'?20000:0)+(['usine','caserne','base','port'].includes(G.map[y][x])?600:0);
      const c=G.capt[x+','+y]; if (c&&c.id===u.id) s+=2500; consider(s+terr,[x,y],'capture'); }
    let dv=D[x+','+y]; if (dv==null) dv=60;
    let s=-dv*(aggr?90:60)+terr; if (threat && !aggr) s-=dist(x,y,myHq[0],myHq[1])*40;
    for (const e of enemies) if (isIndirect(e)){ const d=dist(x,y,e.x,e.y); if (d>=U(e).rng[0]&&d<=U(e).rng[1]+U(e).mv) s-=40; }
    if (isIndirect(u)){ const near=Math.min(...enemies.map(e=>dist(x,y,e.x,e.y)),99); if (near<U(u).rng[0]) s-=300; if (near<=U(u).rng[1]+1) s+=150; }
    if (U(u).rng[1]===0) s=-dv*40+terr; // soutien : suivre l'armée
    if (BUILDS[G.map[y][x]] && G.own[y][x]===side && !G.units.some(e=>e.side!==side && dist(e.x,e.y,x,y)===1)) s-=500;
    consider(s,[x,y],'wait'); }
  return {best,R};
}
// --- choix du pouvoir par l'IA (règles validées) ---
// on ne compte que les attaques réellement possibles ce tour ; le grand pouvoir attend un bon moment (2 tours max),
// le petit ne sert que si la jauge est sous 75 % ; Pip garde ses renforts pour quand il manque de troupes
function attacksNow(side){
  let n=0; const V=visibleSet(side);
  for (const u of G.units){ if (u.side!==side || u.panne || U(u).rng[1]===0) continue; const R=reach(u);
    const ok = isIndirect(u) ? targetsFrom(u,u.x,u.y,false).length>0 : Object.values(R).some(r=>r.end && !r.load && targetsFrom(u,r.x,r.y).length>0);
    if (ok) n++; }
  return n;
}
function aiPowerChoice(side){
  if (G.power[side]) return null;
  const lvlAI = (G.mods && G.mods.ai) || 'officier';
  if (lvlAI==='recrue' && Math.random()<.4) return null; // en Recrue, l'IA rate parfois le bon moment
  G.powWait=G.powWait||{O:0,A:0};
  const mine=G.units.filter(u=>u.side===side), V=visibleSet(side);
  const enemies=G.units.filter(u=>u.side!==side && V.has(u.x+','+u.y));
  const g=genOf(side), att=attacksNow(side), hurtN=mine.filter(u=>u.hp<=60).length;
  const myHq=hqOf(side);
  const urgent = (myHq && G.units.some(e=>e.side!==side && dist(e.x,e.y,myHq[0],myHq[1])<=3)) || mine.length<=3 || hurtN>=Math.max(3,mine.length/2);
  const lacking = mine.length < Math.max(5, enemies.length);
  const good=(lvl)=>{
    if (['brune','serena'].includes(g)) return hurtN>=(lvl==='g'?3:2);
    if (g==='pip') return lacking && nearHQSpots(side,1).length>0;
    if (g==='tobias' && lvl==='g') return !!G.lastKilled[side];
    if (g==='veyne' && lvl==='g') return enemies.length>=3;
    if (g==='odran') return G.fog ? enemies.length<2 : att>=2;
    return att>=(lvl==='g'?3:2);
  };
  if (canPower(side,'g')){
    if (good('g') || urgent){ G.powWait[side]=0; return 'g'; }
    G.powWait[side]++; if (G.powWait[side]>(lvlAI==='archonte'?2:2)){ G.powWait[side]=0; return g==='pip'&&!lacking?null:'g'; }
    return null; }
  if (canPower(side,'p') && G.meter[side] < G.gmax[side]*.75 && (good('p') || (urgent && lvlAI!=='recrue'))) return 'p';
  return null;
}
function aiPicks(side, lvl){
  const g=genOf(side), P=powDef(G.gen[side],lvl,side).pick; if (!P) return null;
  const V=visibleSet(side); const mine=G.units.filter(u=>u.side===side); const en=G.units.filter(u=>u.side!==side&&V.has(u.x+','+u.y));
  if (P.zone){ const pool=P.enemy||g==='odran'?mine:mine; const c=pool.reduce((a,u)=>[a[0]+u.x,a[1]+u.y],[0,0]); return [[Math.round(c[0]/Math.max(1,pool.length)),Math.round(c[1]/Math.max(1,pool.length))]]; }
  if (P.own){ const arr=[...mine].filter(u=>!P.machine||isMachine(u)).sort((a,b)=>(U(b).cost*(g==='tobias'?(100-b.hp):1))-(U(a).cost*(g==='tobias'?(100-a.hp):1))); return arr.slice(0,P.n).map(u=>u.id); }
  if (P.enemy){ const arr=[...en].sort((a,b)=>U(b).cost-U(a).cost); return arr.slice(0,P.n).map(u=>u.id); }
  return null;
}
function aiProduce(side){
  const out=[]; G.airSave=G.airSave||{O:false,A:false};
  // avions : avec une base libre, l'IA met de l'argent de côté une fois sur trois
  const bases=[]; for (let y=0;y<G.H;y++) for (let x=0;x<G.W;x++) if (G.map[y][x]==='base' && G.own[y][x]===side && !unitAt(x,y)) bases.push([x,y]);
  let saving=false;
  const airCap = side==='A' && G.units.filter(u=>u.side==='A'&&U(u).fam==='air').length>=2; // Aldaria : 2 avions en vol au plus
  if (bases.length && !airCap){ const [bx,by]=bases[0]; const air=buildList(side,bx,by).filter(o=>o.def.fam==='air');
    const ok=air.filter(o=>o.ok);
    if (G.airSave[side] && ok.length){ produce(side,ok[0].def,bx,by); out.push([bx,by]); G.airSave[side]=false; }
    else if (!G.airSave[side] && air.some(o=>!o.ok && !o.why) && Math.random()<(side==='A'?1/6:1/3)) G.airSave[side]=true; // Aldaria épargne deux fois moins souvent
    saving = G.airSave[side] && G.units.filter(u=>u.side===side).length>=4; }
  if (saving) return out;
  for (let y=0;y<G.H;y++) for (let x=0;x<G.W;x++){
    const t=G.map[y][x]; if (!BUILDS[t] || G.own[y][x]!==side || unitAt(x,y)) continue;
    if (t==='base' && side==='A' && (airCap || Math.random()<.5)) continue; // Aldaria : une base ne produit qu'un tour sur deux, et 2 avions en vol au plus
    const list=buildList(side,x,y).filter(o=>o.ok); if (!list.length) continue;
    const enemyAir=G.units.some(o=>o.side!==side&&U(o).fam==='air'), myAA=G.units.filter(o=>o.side===side&&U(o).fam==='aa').length;
    let pick=null;
    if (enemyAir && myAA<2) pick=list.find(o=>o.def.fam==='aa');
    // l'anti-aérien ne sert qu'à abattre des avions : on n'en produit que si l'adversaire en a (ou peut en produire)
    const enemyAirBase=G.map.some((r,yy)=>r.some((t,xx)=>t==='base'&&G.own[yy][xx]===OPP[side]));
    if (!pick){ const w={inf:3,infl:3,ecl:2,choc:3,art:2,aa:(enemyAir||enemyAirBase)?1:0,air:side==='A'?1:2,sout:0,nav:2};
      const opts=list.filter(o=>w[o.def.fam]>0); let tot=opts.reduce((a,o)=>a+w[o.def.fam],0), r=Math.random()*tot;
      for (const o of opts){ r-=w[o.def.fam]; if (r<=0){ pick=o; break; } } if (!pick) pick=opts[0]; }
    if (pick){ produce(side,pick.def,x,y); out.push([x,y]); } }
  return out;
}
