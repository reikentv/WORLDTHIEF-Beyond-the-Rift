"use strict";
// ======================= MOTEUR DE RÈGLES =======================
let G = null;
const OPP = {O:'A', A:'O'};
const DIRS = [[1,0],[-1,0],[0,1],[0,-1]];

function newGame(cfg){
  const M = MAPS[cfg.map], H = M.grid.length, W = M.grid[0].length;
  const map = [], own = [];
  for (let y=0;y<H;y++){ map.push([]); own.push([]);
    for (let x=0;x<W;x++){ map[y].push(LET[M.grid[y][x]]||'plaine'); own[y].push(M.own[x+','+y]==='O'?'O':M.own[x+','+y]==='A'?'A':M.own[x+','+y]==='G'?'G':null); } }
  if (cfg.parity && typeof parityBuildings==='function') parityBuildings(map, own, W, H);
  if (cfg.mapFix) cfg.mapFix(map, own, W, H);
  // cartes maritimes : si Aldaria a un port, Ostral commence avec le port neutre le plus proche de son QG
  { const P=s=>{ const o=[]; for (let y=0;y<H;y++) for (let x=0;x<W;x++) if (map[y][x]==='port' && own[y][x]===s) o.push([x,y]); return o; };
    let hq=null; for (let y=0;y<H;y++) for (let x=0;x<W;x++) if (map[y][x]==='qg' && own[y][x]==='O') hq=[x,y];
    if (hq && P('A').length && !P('O').length){ const n=P(null).sort((a,b)=>Math.abs(a[0]-hq[0])+Math.abs(a[1]-hq[1])-Math.abs(b[0]-hq[0])-Math.abs(b[1]-hq[1]))[0]; if (n) own[n[1]][n[0]]='O'; } }
  G = {W,H,map,own,units:[],turn:'O',day:1,season:cfg.season,fog:cfg.fog,mapId:cfg.map,
    gen:{O:cfg.genO,A:cfg.genA}, pal:{O:cfg.palO,A:cfg.palA}, funds:{O:cfg.fundsO,A:cfg.fundsA},
    meter:{O:0,A:0}, uses:{O:0,A:0}, gmax:{O:GEN[cfg.genO].jauge,A:GEN[cfg.genA].jauge}, power:{O:null,A:null},
    eff:{smoke:[],blind:{O:false,A:false},reveal:[],fil:[],prime:null,surcharge:[],first:null,contract:null},
    lastKilled:{O:null,A:null}, mods:cfg.mods||{}, obj:cfg.obj||{}, faucon:0, capt:{}, over:false, winner:null, nextId:1, log:[], said:{}, stats:{O:0,A:0}};
  G.faille = []; for (let y=0;y<H;y++) for (let x=0;x<W;x++) if (map[y][x]==='faille') G.faille.push([x,y]);
  // armée de départ (règle validée : selon la taille et le terrain de la carte)
  G.fac=cfg.fac||null; G.allyGen=cfg.allyGen||null; G.g2=cfg.g2?JSON.parse(JSON.stringify(cfg.g2)):null;
  for (const side of ['O','A']) placeArmy(side, cfg[side==='O'?'armyO':'armyA']);
  if (cfg.armyO2) placeArmy('O', cfg.armyO2, cfg.fac2||'A', cfg.pal2||G.pal.O, 'ally');
  if (cfg.renfA) G.units.forEach(u=>{ if (u.side==='A' && ['inf','infl'].includes(U(u).fam)) u.renf=true; });
  if (G.mods.gmaxA) G.gmax.A=Math.round(G.gmax.A*G.mods.gmaxA);
  G.evac=0; G.burned=0; G.convoyOut=0; G.convoyKilled=0; G.msgKilled=false; G.escortIn=0; G.escortLost=0; spawnSpecial(); spawnArc3();
  return G;
}
function hqOf(side){ for (let y=0;y<G.H;y++) for (let x=0;x<G.W;x++) if (G.map[y][x]==='qg'&&G.own[y][x]===side) return [x,y]; return null; }
function placeArmy(side, list, facOv, palOv, flag){
  const hq = hqOf(side); if (!hq) return;
  const free = [];
  for (let y=0;y<G.H;y++) for (let x=0;x<G.W;x++) free.push([x,y,Math.abs(x-hq[0])+Math.abs(y-hq[1])]);
  free.sort((a,b)=>a[2]-b[2]);
  for (const [fam,n] of list){
    const F0=facOv||fac(side), P0=palOv||G.pal[side];
    const def = UNITS[`${F0}-${fam}-${P0}`]||unitFor(F0,fam,P0); if (!def) continue;
    for (let i=0;i<n;i++){
      const spot = free.find(([x,y])=>!unitAt(x,y) && costFor(def,x,y)!=null && !(TINFO[G.map[y][x]].prop && G.own[y][x]!==side && G.own[y][x]!=null));
      if (!spot) break; const nu=addUnit(def.key, side, spot[0], spot[1]); if (flag) nu[flag]=true;
    }
  }
}
function addUnit(key, side, x, y, hp=100){ const u={id:G.nextId++,key,side,x,y,hp,done:false,cargo:[],noPanne:0,panne:false}; G.units.push(u); if (UNITS[key].one) G.faucon++; return u; }
const U = u => UNITS[u.key];
const inMap = (x,y) => x>=0&&y>=0&&x<G.W&&y<G.H;
const unitAt = (x,y) => G.units.find(u=>u.x===x&&u.y===y);
const disp = hp => Math.ceil(hp/10);
const dist = (a,b,c,d) => Math.abs(a-c)+Math.abs(b-d);
const isIndirect = u => U(u).rng[0]>1;
const isFoot = u => ['inf','infl'].includes(U(u).fam);
// portée réelle depuis une case : une unité à pied sur une montagne gagne +1 portée max
function rngAt(u,x,y){ const [a,b]=U(u).rng; if (!b) return [a,b]; return (isFoot(u) && G.map[y] && G.map[y][x]==='montagne') ? [a,b+1] : [a,b]; }
const isMachine = u => !['inf','infl'].includes(U(u).fam);
function nearFaille(x,y,r=3){ return G.faille.some(([a,b])=>dist(a,b,x,y)<=r); }
// armée d'un camp : quelles unités il aligne (la garnison de Malvek est d'Ostral, côté ennemi)
const fac = s => (G && G.fac && G.fac[s]) || s;
function genOf(side){ const g=G.gen[side]; return TRAITRE[g]||g; }
// général dont le passif s'applique (traîtres et Corwin rallié gardent le leur)
function pasOf(side){ const g=genOf(side); return g==='corwinO'?'corwin':g; }
const movedU = u => (u.mvUsed||0)>0 || (u.ox!=null && (u.x!==u.ox || u.y!==u.oy));
function pw(side, k){ return G.power[side] && genOf(side)===k ? G.power[side] : null; } // 'p' | 'g' | null

// ---------- déplacement ----------
function costFor(def, x, y){
  const t = G.map[y][x]; let c = MOVE[def.mt][t]; if (c==null) return null;
  const ground = !['air','naval','glisnav'].includes(def.mt);
  if (G.season==='printemps' && t==='riviere' && (def.mt==='pied'||def.mt==='lourd')) c+=1;
  if (G.season==='automne' && (def.mt==='roues'||def.mt==='chenilles') && ['plaine','foret','marais'].includes(t)) c+=1;
  if (G.season==='hiver'){
    if (ground && ['plaine','foret'].includes(t)) c+=1;
    if (t==='riviere'){ if (def.mt==='pied'||def.mt==='lourd') c=1; else if (def.mt==='naval'||def.mt==='glisnav') return null; }
  }
  return c;
}
// hiver : une unité à pied qui commence son tour sur une montagne est « Enneigée »
const enneigee = u => !!(G && G.season==='hiver' && isFoot(u) && u.ox!=null && G.map[u.oy] && G.map[u.oy][u.ox]==='montagne' && u.x===u.ox && u.y===u.oy);
function mvOf(u){
  let m = U(u).mv; const s = u.side, ground = !['air','naval','glisnav'].includes(U(u).mt);
  if (pw(s,'kessler')==='p' && ground) m+=1;
  if (pw(s,'gaspard')==='g' && U(u).cav) m+=1;
  if (G.eff.first===u.id) m+=1;
  // une unité à pied qui commence son tour sur une montagne perd 1 PM pour en redescendre
  if (isFoot(u) && u.ox!=null && G.map[u.oy] && G.map[u.oy][u.ox]==='montagne') m-=1;
  return Math.max(1,m);
}
function canCarry(t, u){
  const d=U(t); if (!d.trans || t.side!==u.side || t===u) return false;
  if (!d.naval && !['inf','infl'].includes(U(u).fam)) return false;
  if (d.naval && (U(u).mt==='air' || U(u).naval)) return false;
  return t.cargo.length + 1 <= d.trans; // une place par unité, infanterie lourde comprise
}
function reach(u){
  const res={}, mv=Math.max(0,mvOf(u)-(u.mvUsed||0)), k0=u.x+','+u.y; res[k0]={c:0,p:null,x:u.x,y:u.y};
  const q=[[0,u.x,u.y]];
  while(q.length){ q.sort((a,b)=>a[0]-b[0]); const [c,x,y]=q.shift(); if (c>res[x+','+y].c) continue;
    for (const [dx,dy] of DIRS){ const nx=x+dx, ny=y+dy; if (!inMap(nx,ny)) continue;
      const mc=costFor(U(u),nx,ny); if (mc==null) continue;
      const o=unitAt(nx,ny); if (o&&o.side!==u.side) continue;
      const nc=c+mc; if (nc>mv) continue; const kk=nx+','+ny;
      if (!res[kk]||res[kk].c>nc){ res[kk]={c:nc,p:x+','+y,x:nx,y:ny}; q.push([nc,nx,ny]); } } }
  // embarquement naval : un transport ami sur une case voisine d'une case atteinte
  if (!['air','naval','glisnav'].includes(U(u).mt)) for (const kk of Object.keys(res)){ const r=res[kk]; if (r.c+1>mv) continue;
    for (const [dx,dy] of DIRS){ const nx=r.x+dx, ny=r.y+dy; const nk=nx+','+ny; if (res[nk]) continue;
      const o=unitAt(nx,ny); if (o && o.side===u.side && U(o).naval && canCarry(o,u)) res[nk]={c:r.c+1,p:kk,x:nx,y:ny}; } }
  for (const kk in res){ const r=res[kk]; const o=unitAt(r.x,r.y); r.end=!o||o===u; r.load=!!(o&&o!==u&&canCarry(o,u)); if (r.load) r.end=true; }
  return res;
}
function pathTo(R,x,y){ const p=[]; let k=x+','+y; while(k){ const r=R[k]; p.unshift([r.x,r.y]); k=r.p; } return p; }

// ---------- vision et brouillard ----------
function visibleSet(side){
  const V = new Set();
  if (!G.fog) { // sans brouillard : tout est visible, sauf les forêts sans aucune de nos unités sur la case ou à côté
    for (let y=0;y<G.H;y++) for (let x=0;x<G.W;x++){
      if (TINFO[G.map[y][x]].hide && !G.units.some(u=>u.side===side && dist(x,y,u.x,u.y)<=1)) continue;
      V.add(x+','+y); }
    for (const f of G.eff.fil) if (f.side===side){ const t=G.units.find(o=>o.id===f.id); if (t) V.add(t.x+','+t.y); }
    return V; }
  const blind = G.eff.blind[side];
  for (const u of G.units) if (u.side===side){
    let r = blind ? 1 : U(u).vis + (G.season==='ete'?1:0) + (genOf(side)==='odran'?1:0) + (side==='O'&&G.mods.visO?G.mods.visO:0) + (['inf','infl'].includes(U(u).fam)&&G.map[u.y][u.x]==='montagne'?2:0);
    for (let y=Math.max(0,u.y-r); y<=Math.min(G.H-1,u.y+r); y++) for (let x=Math.max(0,u.x-r); x<=Math.min(G.W-1,u.x+r); x++){
      const d = dist(x,y,u.x,u.y); if (d>r) continue;
      if (TINFO[G.map[y][x]].hide && d>1 && U(u).mt!=='air') continue;
      V.add(x+','+y); } }
  if (!blind){ for (let y=0;y<G.H;y++) for (let x=0;x<G.W;x++) if (G.own[y][x]===side) V.add(x+','+y);
    for (const z of G.eff.reveal) if (z.side===side) for (let y=0;y<G.H;y++) for (let x=0;x<G.W;x++) if (dist(x,y,z.x,z.y)<=z.r) V.add(x+','+y); }
  // Veyne : dans le brouillard, ses unités ne sont vues qu'au contact (sauf zones révélées)
  const foe=side==='O'?'A':'O';
  if (pasOf(foe)==='veyne') for (const u of G.units) if (u.side===foe && V.has(u.x+','+u.y)
      && !G.units.some(o=>o.side===side && dist(o.x,o.y,u.x,u.y)<=1)
      && !G.eff.reveal.some(z=>z.side===side && dist(u.x,u.y,z.x,z.y)<=z.r)) V.delete(u.x+','+u.y);
  for (const f of G.eff.fil) if (f.side===side){ const t=G.units.find(o=>o.id===f.id); if (t) V.add(t.x+','+t.y); }
  return V;
}
function seen(side, u){ return u.side===side || visibleSet(side).has(u.x+','+u.y); }

// ---------- combat ----------
function techOf(u){
  const du=U(u); let t = du.side!==u.side ? TECH[du.side][du.pal] : TECH[u.side][G.pal[u.side]];
  if (u.side==='O' && (nearFaille(u.x,u.y) || G.obj.p1)) t = 3;
  if (G.eff.surcharge.includes(u.id)) t = 3;
  return t;
}
function atkMod(att, def){
  const s=att.side; let m=1;
  if (pw(s,'varenko')==='g' && hasAdjAlly(att)) m += .3;
  const k=pw(s,'kessler'); if (k) m += k==='g'?.3:.2;
  if (G.eff.first===att.id) m+=.3;
  if (pw(s,'pipE')==='g' && U(att).fam==='inf') m+=.3;
  if (G.eff.prime && G.eff.prime.side===s && G.eff.prime.id===def.id) m+=.4;
  const g=pw(s,'gaspard'); if (g && U(att).cav) m += g==='g'?.3:.2;
  // passifs
  const P=pasOf(s);
  if (P==='kessler' && s===G.turn && movedU(att)) m+=.1;
  if (P==='veyne' && !G.fog && isIndirect(att)) m+=.1;
  if (P==='gaspard' && U(att).cav) m+=.1;
  return m;
}
function defMod(def){
  const s=def.side; let f=1;
  if (pw(s,'brune')==='g') f*=.8;
  if (pw(s,'varenko')==='g' && hasAdjAlly(def)) f*=.7;
  if (pasOf(s)==='pipE' && U(def).fam==='inf') f*=.9;
  if (pasOf(s)==='varenko' && hasAdjAlly(def)) f*=.9;
  if (pw(s,'pipE')==='g' && U(def).fam==='inf') f*=.8;
  return f;
}
function hasAdjAlly(u){ return G.units.some(o=>o!==u && o.side===u.side && dist(o.x,o.y,u.x,u.y)===1); }
function stars(u){ return U(u).mt==='air' ? 0 : TINFO[G.map[u.y][u.x]].def; }
function baseDmg(att, def){
  let b = (MAT[U(att).fam]||{})[U(def).fam] || 0;
  if (U(att).faible) b = b/2;
  if (U(att).solmalus && U(def).fam!=='air') b *= .7;
  return b;
}
function canHit(att, def){ return baseDmg(att,def)>0; }
function smoked(u){ return G.eff.smoke.some(z=>z.side===u.side && dist(z.x,z.y,u.x,u.y)<=z.r); }
function targetsFrom(u, x, y, moved){
  if (U(u).rng[1]===0) return [];
  if (moved==null) moved = (u.mvUsed||0)>0 || x!==u.x || y!==u.y;
  const [a,b]=rngAt(u,x,y); const V=visibleSet(u.side); const aa=U(u).fam==='aa';
  return G.units.filter(o=>{ if (o.side===u.side||!canHit(u,o)) return false; const d=dist(x,y,o.x,o.y); if (d<a||d>b) return false;
    // anti-aérien : au sol à portée 1 seulement ; contre l'aérien à distance seulement s'il n'a pas bougé
    if (aa && d>1 && (U(o).mt!=='air' || moved)) return false;
    if (!V.has(o.x+','+o.y)) return false; if (d>1 && smoked(o)) return false; if (o.escort && G.obj.escortSafe) return false; return true; });
}
function calcDmg(att, attHp, def, defHp, luck){
  if (G.cheatKill && att.side==='O') return 999; // mode Admin : tue en un coup
  if (G.cheatInv && def.side==='O') return 0;    // mode Admin : unités invincibles
  const b = baseDmg(att,def); if (!b) return 0;
  const tf = Math.sqrt(techOf(att)/techOf(def));
  const raw = (b+luck) * tf * (disp(attHp)/10) * atkMod(att,def) * defMod(def) * (100 - stars(def)*disp(defHp))/100;
  const m = (def.side==='O'?(G.mods.dmgO||1):1) * (att.side==='A'?(G.mods.atkA||1):1);
  return Math.max(0, Math.floor(raw*m));
}
function canCounter(att, def, ax, ay){
  if (U(def).rng[1]===0) return false;
  const d=dist(ax,ay,def.x,def.y);
  if (d===1){ if (isIndirect(def)) return false; }
  else { // tir à distance contre une unité à distance : elle riposte si le tireur est dans sa portée
    if (!isIndirect(att) || !isIndirect(def)) return false;
    const [a,b]=rngAt(def,def.x,def.y); if (d<a || d>b) return false;
    if (smoked(att)) return false; }
  if (pw(att.side,'gaspard')==='g' && U(att).cav) return false;
  return canHit(def,att);
}
function forecast(att, def, ax, ay){
  const sx=att.x, sy=att.y; att.x=ax; att.y=ay;
  const lo=calcDmg(att,att.hp,def,def.hp,0), hi=calcDmg(att,att.hp,def,def.hp,9);
  let clo=0, chi=0;
  if (canCounter(att,def,ax,ay)){ const r1=Math.max(0,def.hp-hi), r2=Math.max(0,def.hp-lo);
    if (r1>0) clo=calcDmg(def,r1,att,att.hp,0); if (r2>0) chi=calcDmg(def,r2,att,att.hp,9); }
  att.x=sx; att.y=sy; return {lo,hi,clo,chi};
}
function charge(side, v){ if (side==='A') v*=(G.mods.gaugeA||1); if (!G.power[side]) G.meter[side]=Math.min(G.gmax[side], G.meter[side]+v); }
function hurt(def, d, by){ def.hp-=d; const v=U(def).cost*d/100; charge(by.side, v*.5); charge(def.side, v); }
function attack(att, def){
  const res = {att,def,d1:0,d2:0,kill1:false,kill2:false, hp0a:att.hp, hp0d:def.hp};
  const d = Math.min(def.hp, calcDmg(att,att.hp,def,def.hp,Math.floor(Math.random()*10)));
  hurt(def,d,att); res.d1=d;
  if (def.hp<=0){ kill(def, att); res.kill1=true; }
  else if (canCounter(att,def,att.x,att.y)){
    const d2 = Math.min(att.hp, calcDmg(def,def.hp,att,att.hp,Math.floor(Math.random()*10)));
    hurt(att,d2,def); res.d2=d2; if (att.hp<=0){ kill(att, def); res.kill2=true; } }
  return res;
}
// transport détruit : sur terre, les passagers sautent sur les cases libres voisines à mi-PV ; en mer, ils sombrent avec lui
function unloadWreck(t){
  const naval=!!U(t).naval, lost=[], saved=[];
  for (const c of t.cargo){
    const spot = naval ? null : [[t.x,t.y],...DIRS.map(([dx,dy])=>[t.x+dx,t.y+dy])].find(([x,y])=>inMap(x,y)&&!unitAt(x,y)&&costFor(U(c),x,y)!=null);
    if (spot){ c.x=spot[0]; c.y=spot[1]; c.hp=Math.max(10,Math.round(c.hp/2/10)*10); c.done=true; c.boardedNow=false; G.units.push(c); saved.push(c); }
    else { lost.push(c); if (typeof fxPush==='function') fxPush(t.x,t.y,'boom'); if (typeof stat==='function') stat(c.side==='A'?'detruites':'perdues'); } }
  t.cargo=[];
  if (saved.length) logMsg(`${saved.map(c=>U(c).n).join(', ')} ${saved.length>1?'sautent':'saute'} du transport en flammes (PV divisés par 2).`, t.side);
  if (lost.length) logMsg(naval ? `${lost.map(c=>U(c).n).join(', ')} ${lost.length>1?'sombrent':'sombre'} avec le navire. PV : 0.` : `${lost.map(c=>U(c).n).join(', ')} : aucune place pour sortir, ${lost.length>1?'détruites':'détruite'}.`, t.side);
  if (typeof onWreck==='function') onWreck(t, saved, lost);
}
function kill(u, by){
  if (typeof stat==='function') stat(u.side==='A'?'detruites':'perdues');
  G.units = G.units.filter(o=>o!==u);
  if (u.convoy){ G.convoyKilled++; logMsg('Un chariot du convoi est détruit !','O'); }
  if (u.escort){ G.escortLost++; logMsg(G.obj.escort==='expe'?'Un chariot de l\'expédition est détruit.':'Un chariot de réfugiés est détruit.','A'); }
  if (u.msg){ G.msgKilled=true; logMsg('Le messager est abattu. Sa lettre est à nous.','O'); }
  for (const k in G.capt) if (G.capt[k].id===u.id) delete G.capt[k];
  if (u.cargo && u.cargo.length) unloadWreck(u);
  G.stats[by.side]++;
  if (by){ const s=by.side;
    if (pw(s,'corwin')==='p') G.funds[s]+=Math.round(U(u).cost*.5);
    if (pasOf(s)==='corwin') G.funds[s]+=Math.round(U(u).cost*.1/100)*100;
    if (G.eff.prime && G.eff.prime.id===u.id && G.eff.prime.side===s){ G.funds[s]+=Math.round(U(u).cost*.75); G.eff.prime=null; }
    G.lastKilled[s] = {key:U(u).key, x:u.x, y:u.y};
    if (pw(s,'kessler')==='g' && !by.extra && G.units.includes(by)) by.rejoue = true; }
  fxPush(u.x,u.y,'boom'); logMsg(`${U(u).n} détruite.`, u.side);
  checkWin();
}

// ---------- capture (toujours 2 tours) ----------
function canCapture(u, x, y){ return U(u).cap && TINFO[G.map[y][x]].prop && G.own[y][x]!==u.side; }
function capture(u){
  const k=u.x+','+u.y; let c=G.capt[k]; if (!c||c.id!==u.id) c={id:u.id,left:20};
  c.left -= (pw(u.side,'pipE')==='g') ? 20 : 10; G.capt[k]=c;
  let prev=null;
  if (c.left<=0){ prev=G.own[u.y][u.x]; G.own[u.y][u.x]=u.side; delete G.capt[k]; G.nCapt=G.nCapt||{O:0,A:0}; G.nCapt[u.side]++;
    logMsg(`${TINFO[G.map[u.y][u.x]].n} capturé${G.map[u.y][u.x]==='ville'?'e':''} !`, u.side);
    if (G.map[u.y][u.x]==='qg' && prev && prev!==u.side) endGame(u.side,'qg');
    if (u.side==='O' && G.obj.prison && G.obj.prison[0]===u.x && G.obj.prison[1]===u.y) endGame('O','prison'); }
  else logMsg('Capture en cours : encore 1 tour.', u.side);
  if (typeof barkCapture==='function') barkCapture(u,k,c,prev);
  if (typeof onCapture==='function') onCapture(u,k,c);
}
function clearStale(){ for (const k in G.capt){ const c=G.capt[k]; const u=G.units.find(o=>o.id===c.id); const [x,y]=k.split(',').map(Number); if (!u||u.x!==x||u.y!==y) delete G.capt[k]; } }

// ---------- production ----------
function costOf(def, side){ return Math.round(def.cost * (genOf(side)==='pip'?.9:1)); }
function buildList(side, x, y){
  const fams = BUILDS[G.map[y][x]]||[]; const out=[];
  for (const f of fams){ const def=UNITS[`${fac(side)}-${f}-${G.pal[side]}`]; if (!def) continue;
    let ok = G.funds[side]>=costOf(def,side); let why='';
    if (def.one && G.faucon>=1){ ok=false; why='1 seul par mission'; }
    out.push({def, ok, why, cost:costOf(def,side)}); }
  return out;
}
function produce(side, def, x, y){ G.funds[side]-=costOf(def,side); const u=addUnit(def.key, side, x, y); u.done=true; logMsg(`Production : ${def.n}`, side); if (typeof barkProduce==='function') barkProduce(side,def); return u; }

// ---------- transport ----------
function unloadSpots(t, c){ const out=[]; for (const [dx,dy] of DIRS){ const x=t.x+dx, y=t.y+dy; if (inMap(x,y)&&!unitAt(x,y)&&costFor(U(c),x,y)!=null) out.push([x,y]); } return out; }

// ---------- tours ----------
function startTurn(side){
  G.turn = side;
  // fin des effets du camp
  G.power[side]=null; G.eff.surcharge=[]; G.eff.first=null; G.eff.smoke=G.eff.smoke.filter(z=>z.side!==side);
  G.eff.reveal=G.eff.reveal.filter(z=>z.side!==side);
  if (G.eff.prime && G.eff.prime.side===side) G.eff.prime=null;
  if (side==='A'){ G.eff.fil.forEach(f=>f.turns--); G.eff.fil=G.eff.fil.filter(f=>f.turns>0); }
  // revenus
  let inc=0; for (let y=0;y<G.H;y++) for (let x=0;x<G.W;x++) if (G.own[y][x]===side && TINFO[G.map[y][x]].prop) inc+=G.map[y][x]==='qg'?2000:1000;
  if (side==='A') inc=Math.round(inc*(G.mods.incA||1)/100)*100;
  G.funds[side]+=inc;
  if (side==='A' && G.obj.waves && G.obj.waves.includes(G.day)) reinforce();
  for (const u of G.units) if (u.side===side){
    u.done=false; u.extra=false; u.rejoue=false; u.panne=false; u.mvUsed=0; u.atk2=false; u.atkN=0; u.ox=u.x; u.oy=u.y;
    for (const c of (u.cargo||[])){ c.boardedNow=false; c.done=false; c.mvUsed=0; }
    const t=G.map[u.y][u.x], d=U(u);
    if (TINFO[t].prop && G.own[u.y][u.x]===side && u.hp<100 && (d.mt!=='air'||t==='base') && (!d.naval||t==='port')){
      u.hp+=Math.min(pasOf(side)==='brune'?30:20, 100-u.hp); } // réparation gratuite
    else if (pasOf(side)==='serena' && isMachine(u) && u.hp<100) u.hp=Math.min(100,u.hp+10); // Séréna : machines hors bâtiment +1 PV
    if (d.rep) for (const o of G.units) if (o.side===side && o!==u && dist(o.x,o.y,u.x,u.y)===1) o.hp=Math.min(100,o.hp+d.rep*10);
    // pannes des copies
    if (d.copie){ if (u.noPanne>0) u.noPanne--; else if (Math.random() < ((nearFaille(u.x,u.y,4)||G.obj.p1)?.3:(pasOf(side)==='tobias'?.05:.1))){ u.panne=true; u.done=true; logMsg(`${d.n} tombe en panne ce tour.`, side); if (typeof barkPanne==='function') barkPanne(); } }
  }
}
function endTurn(){
  if (G.over) return;
  for (const u of G.units) u.done=false;
  clearStale(); G.eff.blind[G.turn]=false;
  if (G.turn==='O') startTurn('A'); else { G.day++; if (G.obj.hold && G.day>G.obj.hold){ if (G.obj.minEvac && G.evac<G.obj.minEvac) endGame('A','evac'); else if (G.obj.minBurn && G.burned<G.obj.minBurn) endGame('A','burn'); else endGame('O','hold'); return; } startTurn('O'); if (G.obj.escort){ moveEscort(); G.units.forEach(u=>{ if (u.escort) u.done=true; }); } }
}
function checkWin(){
  if (G.over) return;
  if (G.obj.convoy){ if (G.convoyKilled>=2) return endGame('O','convoi'); if (G.convoyOut>=2) return endGame('A','convoi'); }
  if (!G.units.some(u=>u.side==='O') && G.evac>0) return (G.obj.minEvac && G.evac<G.obj.minEvac) ? endGame('A','evac') : endGame('O','hold');
  if (G.obj.escort){ if (G.escortIn>=2) return endGame('O','escorte'); if (G.escortLost>=2) return endGame('A','escorte'); }
  if (G.obj.machine && !G.units.some(u=>u.machine)) return endGame('O','machine');
  if (G.obj.conf && G.obj.conf.some(([x,y])=>G.own[y][x]==='A')) return endGame('A','conference');
  if (G.obj.gate && G.units.some(u=>u.side==='A'&&G.map[u.y][u.x]==='faille')) return endGame('A','faille');
  if (G.obj.march){ if (!G.units.some(u=>u.side==='O')) return endGame(G.passed?'O':'A', G.passed?'marche':'wipe'); return; } // marche sans ennemi : tout le monde doit traverser
  for (const s of ['O','A']) if (!G.units.some(u=>u.side===s)) { endGame(OPP[s],'wipe'); return; }
}
function endGame(winner, why){ if (G.over) return; G.over=true; G.winner=winner; G.why=why; if (typeof onGameEnd==='function') onGameEnd(); }

// ---------- pouvoirs ----------
function canPower(side, lvl){ if (G.power[side]) return false; return G.meter[side] >= (lvl==='g' ? G.gmax[side] : G.gmax[side]/2); }
function nearHQSpots(side, n){
  const hq=hqOf(side); if (!hq) return []; const out=[];
  const cand=[]; for (let y=0;y<G.H;y++) for (let x=0;x<G.W;x++) cand.push([x,y,dist(x,y,hq[0],hq[1])]);
  cand.sort((a,b)=>a[2]-b[2]);
  for (const [x,y] of cand){ if (out.length>=n) break; if (!unitAt(x,y) && costFor(UNITS[`${side}-inf-1`]||UNITS[`O-inf-1`],x,y)!=null && !out.some(o=>o[0]===x&&o[1]===y)) out.push([x,y]); }
  return out;
}
// définition d'un pouvoir (Séréna change de grand pouvoir au palier 1)
function powDef(g, lvl, side){ const b=TRAITRE[g]||g; if (b==='serena' && lvl==='g' && G && G.pal && G.pal[side]===1) return GEN.serena.g1; return GEN[g][lvl]; }
const fmtN = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,'\u202f');
function usePower(side, lvl, picks){
  if (typeof barkPower==='function') barkPower(side);
  if (!canPower(side,lvl)) return false;
  const g=genOf(side);
  // coût : le grand pouvoir vide la barre ; le petit en prend 50 % (65 % si la barre est remplie à 75 % ou plus)
  if (lvl==='g') G.meter[side]=0;
  else { const full=G.gmax[side]; const cost = G.meter[side] >= full*.75 ? full*.65 : full*.5; G.meter[side]=Math.max(0, G.meter[side]-cost); }
  G.uses[side]++; G.power[side]=lvl;
  const base=GEN[g].jauge; let grow=Math.min(1, .2*G.uses[side]); if (g==='pip' && lvl==='g') grow=Math.min(1,grow+.2);
  G.gmax[side]=Math.round(base*(1+grow));
  const mine=G.units.filter(u=>u.side===side);
  const heal=(arr,v)=>arr.forEach(u=>u.hp=Math.min(100,u.hp+v));
  switch(g){
    case 'varenko': if (lvl==='p') for (const id of (picks||[]).slice(0,2)){ const u=G.units.find(o=>o.id===id); if (u) u.atk2=true; } break;
    case 'serena':
      if (lvl==='g' && G.pal[side]===1){ heal(mine.filter(isMachine),50);
        // 3 machines au hasard parmi celles qui ont déjà agi
        mine.filter(u=>isMachine(u)&&u.done&&!u.panne&&!u.machine).sort(()=>Math.random()-.5).slice(0,3).forEach(u=>{ u.done=false; u.mvUsed=0; u.atkN=0; }); }
      else { heal(mine.filter(isMachine),20); if (lvl==='g') G.eff.surcharge=(picks||[]).slice(0,3); } break;
    case 'veyne': if (lvl==='p'){ const p=picks&&picks[0]; if (p) G.eff.smoke.push({side,x:p[0],y:p[1],r:3}); } else G.eff.blind[OPP[side]]=true; break;
    case 'pip': { const spots=nearHQSpots(side, lvl==='g'?3:1); const fams=lvl==='g'?['inf','inf','ecl']:['inf'];
      spots.forEach(([x,y],i)=>{ const d=UNITS[`${fac(side)}-${fams[i]}-${G.pal[side]}`]||unitFor(fac(side),fams[i],G.pal[side]); if (d){ addUnit(d.key,side,x,y); } }); break; }
    case 'pipE': if (lvl==='p'){ const n=(G.nCapt&&G.nCapt[side])||0, gain=Math.min(8000, n*1000); G.funds[side]+=gain; logMsg(`Mon propre argent : +${fmtN(gain)}.`, side); } break;
    case 'brune': heal(mine, lvl==='g'?30:20); break;
    case 'corwin': case 'corwinO': if (lvl==='g' && picks && picks[0]) G.eff.prime={side,id:picks[0]}; break;
    case 'odran': if (lvl==='p'){ const p=picks&&picks[0]; if (p) G.eff.reveal.push({side,x:p[0],y:p[1],r:5}); }
                  else (picks||[]).slice(0,2).forEach(id=>G.eff.fil.push({side,id,turns:2})); break;
    case 'tobias': if (lvl==='p'){ const u=G.units.find(o=>o.id===(picks&&picks[0])); if (u){ u.hp=Math.min(100,u.hp+30); if (U(u).copie) u.noPanne=2; } }
                   else { const lk=G.lastKilled[side]; if (lk){ const spot=[[lk.x,lk.y],...nearAround(lk.x,lk.y)].find(([x,y])=>inMap(x,y)&&!unitAt(x,y)&&costFor(UNITS[lk.key],x,y)!=null);
                     if (spot){ const key=lk.key; const u=addUnit(key,side,spot[0],spot[1]); u.done=true; u.stolen=true; G.lastKilled[side]=null; logMsg(`${UNITS[key].n} passe sous les ordres de Tobias !`,side); } } } break;
  }
  if (g==='corwinO' && lvl==='g' && picks && picks[0]) G.eff.prime={side,id:picks[0]};
  logMsg(`${GEN[g].n} : « ${powDef(g,lvl,side).n} » !`, side);
  return true;
}
function nearAround(x,y){ const o=[]; for (let r=1;r<=3;r++) for (let dy=-r;dy<=r;dy++) for (let dx=-r;dx<=r;dx++) if (Math.abs(dx)+Math.abs(dy)===r) o.push([x+dx,y+dy]); return o; }
function logMsg(s, side){ G.log.unshift({s,side}); if (G.log.length>60) G.log.pop(); if (typeof onLog==='function') onLog(); }
let fxList=[]; function fxPush(x,y,kind){ fxList.push({x,y,t:0,kind}); }

// ---------- objectifs spéciaux ----------
function spawnSpecial(){
  const o=G.obj; if (!o.convoy && !o.msg) return;
  // le convoi (ou le messager) part de l'est de la carte, sur la route la plus centrale, et file vers l'ouest
  const cx=Math.floor(G.W*.72); let best=null;
  for (let y=0;y<G.H;y++) for (let x=cx-2;x<=cx+2;x++) if (inMap(x,y)&&!unitAt(x,y)&&G.map[y][x]==='route'){ const d=Math.abs(y-G.H/2); if (!best||d<best[2]) best=[x,y,d]; }
  if (!best) best=[cx,Math.floor(G.H/2)];
  const spots=[[best[0],best[1]],...nearAround(best[0],best[1]),...nearAround(best[0]+1,best[1])].filter(([x,y])=>inMap(x,y)&&!unitAt(x,y)&&costFor(UNITS['A-sout-1'],x,y)!=null);
  if (o.convoy) for (let i=0;i<3&&i<spots.length;i++){ const u=addUnit('A-sout-1','A',spots[i][0],spots[i][1]); u.convoy=true; }
  if (o.msg){ const s=spots[0]; const u=addUnit('A-ecl-1','A',s[0],s[1]); u.msg=true; }
}
// déplacement automatique d'une unité de convoi ou du messager vers le bord ouest
function runWest(u){
  if (u.x===0){ G.units=G.units.filter(z=>z!==u); if (u.convoy){ G.convoyOut++; logMsg('Un chariot du convoi a quitté la carte !','A'); } else logMsg('Le messager s\'est échappé.','A'); checkWin(); return null; }
  const R=reach(u); let b=null;
  const lim=u.convoy?2:4;
  for (const k in R){ const r=R[k]; if (!r.end || (unitAt(r.x,r.y)&&unitAt(r.x,r.y)!==u) || Math.abs(r.x-u.x)+Math.abs(r.y-u.y)>lim) continue; const sc=r.x*10+Math.abs(r.y-u.y); if (!b||sc<b.sc) b={x:r.x,y:r.y,sc}; }
  return b ? {R, x:b.x, y:b.y} : null;
}

// renforts d'Aldaria en 3 vagues (jours 3, 5 et 7) sur les missions de retraite
function reinforce(){
  const hq=hqOf('A'); if (!hq) return; const p=G.pal.A;
  const list=['inf','inf','ecl','inf','ecl','inf'].slice(0, G.obj.wave||3); let n=0;
  const spots=[[hq[0],hq[1]],...nearAround(hq[0],hq[1]),...nearAround(hq[0],hq[1]+2),...nearAround(hq[0],hq[1]-2)];
  for (const [x,y] of spots){ if (n>=list.length) break;
    const key=`A-${list[n]}-${p}`; if (!UNITS[key]||!inMap(x,y)||unitAt(x,y)||costFor(UNITS[key],x,y)==null) continue;
    const u=addUnit(key,'A',x,y); u.done=true; n++; }
  if (n) logMsg('Des renforts d\'Aldaria arrivent !','A');
}

// ---------- objectifs de l'arc 3 et des fins ----------
function spawnArc3(){
  const o=G.obj, hqO=hqOf('O'), hqA=hqOf('A');
  if (o.escort && hqO){ // 3 chariots de civils partent du côté d'Aldaria et rejoignent notre QG
    const sx=Math.floor(G.W*.6); let y0=hqO[1];
    const spots=[[sx,y0],...nearAround(sx,y0)].filter(([x,y])=>inMap(x,y)&&!unitAt(x,y)&&costFor(UNITS['O-sout-1'],x,y)!=null);
    for (let i=0;i<3&&i<spots.length;i++){ const u=addUnit(`O-sout-${G.pal.O}`,'O',spots[i][0],spots[i][1]); u.escort=true; u.done=true; } }
  if (o.machine){ const cx=Math.floor(G.W/2), cy=Math.floor(G.H/2);
    const s=[[cx,cy],...nearAround(cx,cy)].find(([x,y])=>inMap(x,y)&&!unitAt(x,y)) ;
    const u=addUnit(`A-aa-${G.pal.A}`,'A',s[0],s[1]); u.machine=true; u.hp=100; }
  if (o.conf){ const c=[]; for (let y=0;y<G.H;y++) for (let x=0;x<G.W;x++) if (G.map[y][x]==='ville') c.push([x,y,Math.abs(x-G.W/2)+Math.abs(y-G.H/2)]);
    c.sort((a,b)=>a[2]-b[2]); o.conf=c.slice(0,2).map(([x,y])=>[x,y]); o.conf.forEach(([x,y])=>G.own[y][x]='O'); }
}
// les chariots de réfugiés avancent seuls de 4 cases par tour vers notre QG
function moveEscort(){
  const hq=hqOf('O'); if (!hq) return; const resv=new Set();
  for (const u of G.units.filter(u=>u.escort)){
    if (dist(u.x,u.y,hq[0],hq[1])<=1){ G.units=G.units.filter(z=>z!==u); G.escortIn++; logMsg(G.obj.escort==='expe'?'Un chariot de l\'expédition est arrivé au poste !':'Un chariot de réfugiés est à l\'abri !','O'); continue; }
    const R=reach(u); let b=null;
    for (const k in R){ const r=R[k]; if (!r.end||(unitAt(r.x,r.y)&&unitAt(r.x,r.y)!==u)||resv.has(r.x+','+r.y)||Math.abs(r.x-u.x)+Math.abs(r.y-u.y)>4) continue; const d=dist(r.x,r.y,hq[0],hq[1]); if (!b||d<b.d) b={x:r.x,y:r.y,d}; }
    if (b){ resv.add(b.x+','+b.y);
      // avec l'interface : le chariot roule case par case (animé au début du tour) ; sinon il est posé directement
      if (typeof ESC_ANIM!=='undefined' && ESC_ANIM && (b.x!==u.x||b.y!==u.y)) (G.escQ=G.escQ||[]).push({u,path:pathTo(R,b.x,b.y)}); else { u.x=b.x; u.y=b.y; } }
    u.done=true; }
  checkWin();
}
