"use strict";
// ======================= 1.13 : l'arc de Gwen (Laboratoire, Atelier royal, Sternes, autres sujets) =======================

// ---------- terrains et bâtiments uniques ----------
Object.assign(LET, {Q:'chaumiere', T:'atelier', Z:'cellule', Y:'labo2'});
Object.assign(TINFO, {chaumiere:{n:'Laboratoire de la Reine',def:3,prop:1}, atelier:{n:"L'Atelier royal",def:4,prop:1},
  cellule:{n:'Bloc de cellules',def:3,prop:1}, labo2:{n:'Laboratoire',def:3}});
for (const k in MOVE){ const m=MOVE[k]; if (m.ville!=null) Object.assign(m, {chaumiere:1, atelier:1, cellule:1, labo2:1}); }
Object.assign(TEFF, {chaumiere:'Une chaumière qui fume vert. <span class="ok">À capturer.</span>', atelier:"La tour de l'Atelier royal. <span class=\"ok\">À capturer.</span>",
  cellule:'Des prisonniers derrière les barreaux. <span class="ok">La capturer les libère.</span>', labo2:'Le laboratoire de Cendrecuve.'});
TEAMC.G = ['#3aa84a','#1e6a2a','#8ee08e'];   // les villages des Sternes qui résistent

building = (old => function(x, t, X, Y, o){
  if (!['chaumiere','atelier','cellule'].includes(t)) return old(x, t, X, Y, o);
  const tc = o ? (GTINT[tintKey(o)]||TEAMC[o]) : TEAMC.N, c = tc[0];
  const box=(a,b,w,h,col)=>{ x.fillStyle=K; x.fillRect(X+a-1,Y+b-1,w+2,h+2); x.fillStyle=col; x.fillRect(X+a,Y+b,w,h); };
  x.fillStyle='rgba(20,30,20,.35)'; x.fillRect(X+3,Y+13,13,3);
  if (t==='chaumiere'){ // chaumière : toit de chaume, cheminée, fumée verte
    box(3,8,10,7,'#a8784a'); x.fillStyle='#46281a'; x.fillRect(X+7,Y+11,3,4); x.fillStyle='#8cff8c'; x.fillRect(X+11,Y+10,1,2);
    x.fillStyle=K; x.beginPath(); x.moveTo(X,Y+9); x.lineTo(X+8,Y+1); x.lineTo(X+16,Y+9); x.fill();
    x.fillStyle='#d8b048'; x.beginPath(); x.moveTo(X+2,Y+8); x.lineTo(X+8,Y+2); x.lineTo(X+14,Y+8); x.fill();
    x.fillStyle='#a8842c'; for (let i=3;i<14;i+=3) x.fillRect(X+i,Y+6,1,2);
    x.fillStyle=K; x.fillRect(X+10,Y-1,3,5); x.fillStyle='#6e6a66'; x.fillRect(X+11,Y,1,4);
    x.fillStyle='rgba(150,230,150,.85)'; x.beginPath(); x.arc(X+12,Y-3,2,0,7); x.fill(); x.beginPath(); x.arc(X+14,Y-6,2.5,0,7); x.fill();
    x.fillStyle=c; x.fillRect(X+3,Y+8,10,1); return; }
  if (t==='atelier'){ // tour de pierre et ateliers à lueur verte
    x.fillStyle='rgba(120,255,120,.18)'; x.beginPath(); x.arc(X+8,Y+6,10,0,7); x.fill();
    box(0,8,4,7,'#8e8880'); box(12,8,4,7,'#8e8880'); box(5,-2,6,17,'#a29c94');
    x.fillStyle='#7c766e'; for (let k=1;k<16;k+=4) x.fillRect(X+5,Y+k,6,1);
    x.fillStyle=K; x.beginPath(); x.moveTo(X+4,Y-1); x.lineTo(X+8,Y-8); x.lineTo(X+12,Y-1); x.fill();
    x.fillStyle=c; x.beginPath(); x.moveTo(X+5,Y-2); x.lineTo(X+8,Y-7); x.lineTo(X+11,Y-2); x.fill();
    x.fillStyle='#8cff8c'; x.fillRect(X+7,Y+2,2,3); x.fillRect(X+1,Y+10,2,2); x.fillRect(X+13,Y+10,2,2); return; }
  // bloc de cellules : pierre, barreaux, lueur verte
  box(1,5,14,10,'#7c766e'); x.fillStyle=c; x.fillRect(X+1,Y+4,14,2);
  x.fillStyle='#1e2e1e'; x.fillRect(X+4,Y+8,8,7); x.fillStyle='#8cff8c'; x.fillRect(X+7,Y+10,2,2);
  x.fillStyle='#c8c8c8'; for (let k=4;k<12;k+=2) x.fillRect(X+k,Y+8,1,7);
})(building);
// laboratoire décoratif (non capturable)
drawTerrain = (old => function(){ old(); if (!G || !terrainCanvas) return; const x=terrainCanvas.getContext('2d');
  for (let ty=0;ty<G.H;ty++) for (let tx=0;tx<G.W;tx++) if (G.map[ty][tx]==='labo2'){ const X=tx*T, Y=ty*T;
    x.fillStyle='rgba(120,255,120,.2)'; x.beginPath(); x.arc(X+8,Y+8,9,0,7); x.fill();
    x.fillStyle=K; x.fillRect(X,Y+4,16,12); x.fillStyle='#8a8278'; x.fillRect(X+1,Y+5,14,10);
    x.fillStyle=K; x.beginPath(); x.moveTo(X-1,Y+5); x.lineTo(X+8,Y-2); x.lineTo(X+17,Y+5); x.fill(); x.fillStyle='#6e3a32'; x.beginPath(); x.moveTo(X+1,Y+4); x.lineTo(X+8,Y-1); x.lineTo(X+15,Y+4); x.fill();
    x.fillStyle='#8cff8c'; x.fillRect(X+3,Y+8,3,3); x.fillRect(X+10,Y+8,3,3); x.fillStyle='#3c2a20'; x.fillRect(X+7,Y+11,2,4);
    x.fillStyle=K; x.fillRect(X+12,Y-4,2,5); x.fillStyle='rgba(150,230,150,.85)'; x.beginPath(); x.arc(X+13,Y-6,2,0,7); x.fill(); } })(drawTerrain);

// ---------- personnages ----------
Object.assign(NOMS, {gwen:'Gwen', cendrecuve:'Cendrecuve'});
Object.assign(ROLES, {gwen:'Rebelle des Sternes', cendrecuve:'Alchimiste de la Reine-Mère'});
Object.assign(AGES, {gwen:32, cendrecuve:67});
Object.assign(PERSOS, {gwen:"Gwen Ressac, des Sternes. « Sujet Sept » dans les registres de l'Atelier. Des années d'expériences sur la Sève l'ont marquée. Elle n'oublie rien.",
  cendrecuve:"Maître Ambroise Cendrecuve, alchimiste de la Reine-Mère. Il parle de ses « sujets » comme de ses enfants."});
VICDEF.gwen = [['joie','Encore un. La reine me doit toujours des années.'],['colere','Je me suis relevée de pire. On recommence.']];
GEN.gwen = {n:'Gwen Ressac', side:'O', jauge:28000, passif:'Unités sous la moitié de leurs PV : +20 % de dégâts.',
  p:{n:'Saignée', q:"On m'a saignée pendant des années. À votre tour.", d:'Une unité ennemie perd 2 PV (jamais sous 1 PV), puis une de tes unités en récupère 2.', pick:{n:2, seq:['enemy','own']}},
  g:{n:"Ce qu'ils ont fait de moi", q:"Regardez bien. C'est votre reine qui m'a appris ça.", d:'Pendant ce tour, chaque attaque de tes unités les soigne de 50 % des dégâts infligés.'},
  full:'Ça brûle sous ma peau. Dites un mot.'};
GEN.ilmara = {n:'Reine-Mère Ilmara', side:'A', jauge:16000, passif:'',
  p:{n:"Serment d'allégeance", q:'Cette terre est mienne. Elle ne se donne pas.', d:"Toutes les captures en cours sur les bâtiments d'Aldaria repartent de zéro."},
  g:{n:"Serment d'allégeance", q:'Cette terre est mienne. Elle ne se donne pas.', d:"Toutes les captures en cours sur les bâtiments d'Aldaria repartent de zéro."},
  full:'Le royaume attend mon ordre.'};
speakerSide = (old => function(w){ return w==='cendrecuve' ? 'A' : old(w); })(speakerSide);

// ---------- pouvoirs et passif de Gwen, pouvoir d'Ilmara ----------
atkMod = (old => function(att, def){ return old(att, def) + (pasOf(att.side)==='gwen' && att.hp<50 ? .2 : 0); })(atkMod);
attack = (old => function(att, def){ const r=old(att, def);
  if (pw(att.side,'gwen')==='g' && r.d1>0 && G.units.includes(att)) att.hp=Math.min(100, att.hp+Math.round(r.d1*.5));
  return r; })(attack);
usePower = (old => function(side, lvl, picks){ const r=old(side, lvl, picks); if (!r) return r; const g=genOf(side);
  if (g==='gwen' && lvl==='p'){ const [eid, oid]=picks||[]; const e=G.units.find(u=>u.id===eid), o=G.units.find(u=>u.id===oid);
    if (e) e.hp=Math.max(Math.min(e.hp,10), e.hp-20); if (o) o.hp=Math.min(100, o.hp+20); }
  if (g==='ilmara'){ for (const k in G.capt){ const [x,y]=k.split(',').map(Number); if (G.own[y][x]===side) delete G.capt[k]; } logMsg('Les captures en cours sont annulées.', side); }
  return r; })(usePower);
// choix en deux temps pour la Saignée : une unité ennemie, puis une des tiennes
powerClick = (old => function(lvl){ if (!G || !canPower('O',lvl) || st.busy) return; const P=powDef(G.gen.O,lvl,'O').pick;
  if (P && P.seq){ st.mode='pick'; st.sel=null; hideMenu(); st.pick={lvl, P, chosen:[], msg:'Saignée : choisis une unité ennemie visible.'}; refresh(); return; }
  return old(lvl); })(powerClick);
pickClick = (old => function(x, y, u){ const P=st.pick && st.pick.P; if (!P || !P.seq) return old(x, y, u); if (!u) return;
  const step=P.seq[st.pick.chosen.length], V=visibleSet('O');
  if (step==='enemy' && (u.side==='O' || !V.has(x+','+y))) return; if (step==='own' && u.side!=='O') return;
  st.pick.chosen.push(u.id);
  if (st.pick.chosen.length>=P.seq.length) firePower('O', st.pick.lvl, st.pick.chosen.slice()); else { st.pick.msg='Saignée : choisis une de tes unités à soigner.'; refresh(); } })(pickClick);
aiPicks = (old => function(side, lvl){ const g=genOf(side);
  if (g==='gwen' && lvl==='p'){ const V=visibleSet(side); const e=G.units.filter(o=>o.side!==side && V.has(o.x+','+o.y) && o.hp>10).sort((a,b)=>U(b).cost-U(a).cost)[0];
    const o=G.units.filter(u=>u.side===side).sort((a,b)=>a.hp-b.hp)[0]; return [e&&e.id, o&&o.id]; }
  return old(side, lvl); })(aiPicks);
const atelierEnCapture = side => Object.keys(G.capt).some(k=>{ const [x,y]=k.split(',').map(Number); return G.map[y][x]==='atelier' && G.own[y][x]===side; });
aiPowerChoice = (old => function(side){
  if (genOf(side)==='ilmara') return (!G.power[side] && canPower(side,'p') && atelierEnCapture(side)) ? 'p' : null;
  return old(side); })(aiPowerChoice);

// ---------- unités marquées (prisonniers libérés) ----------
for (const p of [1,2,3]){ const b=UNITS[`O-infl-${p}`]; if (b) UNITS[`O-marq-${p}`] = {...b, key:`O-marq-${p}`, n:'Sujet marqué', mv:4, mt:'pied', marque:1, cost:4000}; }

// ---------- règles des nouvelles missions ----------
newGame = (old => function(cfg){ const g=old(cfg); const M=MAPS[cfg.map];
  g.greenLeft = Object.keys(M.own||{}).filter(k=>M.own[k]==='G'); g.greenAll = g.greenLeft.slice(); g.freed=0; g.cellsFreed=0;
  return g; })(newGame);
onCapture = (old => function(u, k, c){ if (typeof old==='function') old(u, k, c); if (!G || c.left>0) return;
  const [x,y]=k.split(',').map(Number), t=G.map[y][x];
  if (t==='chaumiere' && u.side==='O'){ G.labDay=G.day; endGame('O','labo'); return; }
  if (t==='atelier' && u.side==='O'){ endGame('O','atelier'); return; }
  if (G.greenLeft && G.greenLeft.includes(k)){ G.greenLeft=G.greenLeft.filter(z=>z!==k);
    if (u.side==='O'){ G.freed++; const s=[...nearAround(x,y)].find(([a,b])=>inMap(a,b)&&!unitAt(a,b)&&costFor(UNITS[`O-inf-${G.pal.O}`],a,b)!=null);
      if (s){ const n=addUnit(`O-inf-${G.pal.O}`,'O',s[0],s[1]); n.done=true; } logMsg('Le village se soulève : un insulaire rejoint Gwen !','O'); }
    else logMsg('Aldaria a soumis un village des Sternes.','A'); }
  if (t==='cellule' && u.side==='O'){ G.cellsFreed++; let n=0;
    for (const [a,b] of nearAround(x,y)){ if (n>=2) break; const key=`O-marq-${G.pal.O}`; if (!UNITS[key]||!inMap(a,b)||unitAt(a,b)||costFor(UNITS[key],a,b)==null) continue; const m=addUnit(key,'O',a,b); m.done=true; n++; }
    logMsg('Les prisonniers sont libérés : des sujets marqués rejoignent Gwen.','O');
    if (G.cellsFreed===1) sujCellScene(); }
})(typeof onCapture==='function' ? onCapture : null);
startTurn = (old => function(side){ old(side); if (!G || G.over) return;
  // la Sève ronge les sujets marqués
  let mort=false; if (side==='O') for (const u of G.units.slice()) if (U(u).marque){ u.hp-=10; if (u.hp<=0){ mort=true; G.units=G.units.filter(o=>o!==u); logMsg('Un sujet marqué s\'effondre, rongé par la Sève.','O'); } }
  if (side==='A' && G.obj.cycle && G.day%3===0) cycleReinforce();
  if (side==='A' && G.mapId==='LAB') labGuardOrders();
  if (mort) checkWin();
})(startTurn);
// renforts d'Ilmara : un cycle de trois vagues qui recommence
function cycleReinforce(){
  const hq=hqOf('A'); if (!hq) return; const p=G.pal.A; const i=((G.day/3)-1)%3;
  const list=[['air','air','ecl'],['inf','inf','inf','inf','choc'],['ecl','choc','art']][i]; let n=0;
  const spots=[[hq[0],hq[1]],...nearAround(hq[0],hq[1]),...nearAround(hq[0]+2,hq[1])];
  for (const [x,y] of spots){ if (n>=list.length) break; const key=`A-${list[n]}-${p}`;
    if (!UNITS[key]||!inMap(x,y)||unitAt(x,y)||costFor(UNITS[key],x,y)==null) continue; const u=addUnit(key,'A',x,y); u.done=true; n++; }
  if (n){ logMsg('Des renforts de la Reine-Mère arrivent !','A'); if (!G.atlRenf1){ G.atlRenf1=true; G.atlRenfSay=true; } }
}
// les gardes du Laboratoire ne quittent pas les abords de l'îlot
aiPlan = (old => function(u){ const res=old(u); if (!u.guard) return res; const [gx,gy]=u.guard, R=res.R, r=4;
  const b=res.best; if (dist(b.dest[0],b.dest[1],gx,gy)<=r) return res;
  let best={score:-1e9, dest:[u.x,u.y], act:'wait'};
  for (const k in R){ const t=R[k]; if (!t.end||t.load||dist(t.x,t.y,gx,gy)>r) continue;
    for (const e of targetsFrom(u,t.x,t.y)){ const f=forecast(u,e,t.x,t.y); const s=U(e).cost*Math.min((f.lo+f.hi)/2,e.hp)/100+500; if (s>best.score) best={score:s,dest:[t.x,t.y],act:'attack',tgt:e}; }
    const s=-dist(t.x,t.y,gx,gy)*30+TINFO[G.map[t.y][t.x]].def*12; if (s>best.score) best={score:s,dest:[t.x,t.y],act:'wait'}; }
  if (best.score===-1e9) for (const k in R){ const t=R[k]; if (!t.end||t.load||(unitAt(t.x,t.y)&&unitAt(t.x,t.y)!==u)) continue; const s=-dist(t.x,t.y,gx,gy)*30; if (s>best.score) best={score:s,dest:[t.x,t.y],act:'wait'}; }
  return {best, R}; })(aiPlan);
// Laboratoire : 3 gardiens fixes ; les autres jouent normalement, sauf alerte (Ostral à 5 cases de la chaumière) : les 2 plus proches reviennent
function labGuardOrders(){ const gid=G.labGuards||[];
  for (const u of G.units) if (u.side==='A' && !gid.includes(u.id)) u.guard=null;
  const alert=G.units.some(u=>u.side==='O' && dist(u.x,u.y,13,8)<=5);
  if (alert) G.units.filter(u=>u.side==='A' && !gid.includes(u.id) && !U(u).naval).sort((a,b)=>dist(a.x,a.y,13,8)-dist(b.x,b.y,13,8)).slice(0,2).forEach(u=>u.guard=[13,8]); }
// la forteresse des autres sujets est connue si Cendrecuve a parlé
visibleSet = (old => function(side){ const V=old(side);
  if (side==='O' && G.revealFort) for (let y=5;y<=16;y++) for (let x=7;x<=16;x++) V.add(x+','+y);
  return V; })(visibleSet);
// unités d'Aldaria volées : achetables par Ostral en M19 et M20
buildList = (old => function(side, x, y){ const out=old(side, x, y);
  if (side==='O' && CAMP && C && C.f.voleAld && /^M(19|20)/.test(C.cur||'') && !REPLAY)
    for (const f of BUILDS[G.map[y][x]]||[]){ const def=UNITS[`A-${f}-${G.pal.A||3}`]; if (!def) continue; out.push({def, ok:G.funds.O>=costOf(def,'O'), why:'', cost:costOf(def,'O')}); }
  return out; })(buildList);
objText = (old => function(){ const r=old(); const o=G.obj, s=[];
  if (o.labo) s.push(G.day<=8 ? `Capturer la chaumière avant la fin du jour 8 (jour ${G.day})` : 'Capturer la chaumière (les registres brûlent)');
  if (o.atelier) s.push("Capturer l'Atelier royal");
  if (o.cycle) s.push(`Renforts de la reine tous les 3 jours (prochains : jour ${Math.ceil((G.day+.5)/3)*3})`);
  if (G.greenAll && G.greenAll.length) s.push(`Villages des Sternes libérés : ${G.greenAll.filter(k=>{ const [x,y]=k.split(',').map(Number); return G.own[y][x]==='O'; }).length} / ${G.greenAll.length}`);
  if (o.cells) s.push(`Blocs de cellules libérés : ${G.cellsFreed||0} / 3`);
  if (!s.length) return r; return (r?r+' · ':'🎯 ')+s.join(' · '); })(objText);

// ======================= campagne =======================
Object.assign(MIS, {
  LAB:['Le Laboratoire de la Reine',1,'veyne','corwin','LAB','automne',0,{labo:1}],
  ATL:["L'Atelier royal",2,'serena','ilmara','ATL','printemps',1,{atelier:1,cycle:1}],
  STE:['Retour aux Sternes',3,'gwen','brune','STE','ete',1],
  SUJ:['Les autres sujets',3,'gwen','gaspard','SUJ','ete',1,{cells:1}]});
const SIDE = ['LAB','ATL','STE','SUJ'];
Object.assign(REV, {
  R26:['Registre du laboratoire, page 7','Registre',"« Sujet Sept. Femme, des Sternes, prise lors de la révolte de Port-Sterne. Résiste à la Sève au-delà de toute attente : les marques brillent sans la tuer. Transfert à l'Atelier royal ordonné. — A. C. »"],
  R27:['Lettre de Cendrecuve à la Reine-Mère','Lettre',"« Majesté, vos réserves de Sève s'épuisent, mais Sept prouve qu'un corps peut la porter. Donnez-moi dix sujets des îles, et je vous rendrai un royaume qui ne meurt pas. Votre humble serviteur, Ambroise Cendrecuve. »"],
  R28:['Ordre royal scellé','Ordre officiel',"« Nous, Ilmara, Reine-Mère d'Aldaria, autorisons Maître Cendrecuve à poursuivre ses travaux sur les rebelles des Sternes, par tous les moyens qu'il jugera nécessaires. Que nul n'en parle hors de ces murs. — I. »"],
  R29:['Les notes de Cendrecuve','Carnet',"« La Sève ne se crée pas, elle se déplace. Ce qu'on retire à un corps, il faut le prendre ailleurs. Sept le prend aux autres. »"],
  R30:['Les autres laboratoires','Aveu',"« Il y en a d'autres. Le plus proche, près des falaises de l'ouest. Les sujets y sont plus jeunes. Je n'y suis pour rien… presque. »"]});
const O1 = pref => (C && present(pref)) ? pref : (OGENS.filter(g=>C&&present(g)).sort((a,b)=>C.loy[b]-C.loy[a])[0] || 'varenko');
const gwenPresent = () => !!(C && C.st && C.st.gwen==='ok');
// réplique en pleine mission : on attend notre tour et que rien d'autre ne soit affiché
function midLines(L){ return new Promise(res=>{ let n=0; const go=()=>{ if (!G || G.over){ res(); return; }
  if ((st.busy || $('scene').classList.contains('on') || G.turn!=='O') && n++<120){ setTimeout(go,300); return; }
  st.busy=true; playLines(L).then(()=>{ st.busy=false; refresh(); res(); }); }; go(); }); }

SCENES.LAB = {avant:[
  {w:'veyne',e:'neutre',t:'Une chaumière au fond des marais… et une compagnie entière pour la garder.'},
  {w:'veyne',e:'doute',t:'On ne paie pas des mercenaires pour surveiller des choux.'},
  {w:'corwin',e:'moqueur',t:'Ostral ! Vous êtes perdus ? Ici, il n\'y a que de la boue et des moustiques.'},
  {w:'veyne',e:'moqueur',t:'Et un mercenaire très bien payé pour les garder.'},
  {w:'corwin',e:'neutre',t:'Je ne pose pas de questions, l\'ami. C\'est pour ça qu\'on me paie si bien.'}]};
SCENES.STE = {avant:[
  {w:'gwen',e:'surprise',t:'Attendez… Regardez les toits.'},
  {w:'gwen',e:'joie',t:'Le vert des Sternes ! Ils ont gardé nos couleurs !'},
  {w:'gwen',e:'joie',t:'Ces imbéciles têtus… Ils ont tenu tout ce temps. Je savais qu\'ils tiendraient !'},
  {w:'brune',e:'doute',t:'Ostral sur nos côtes… et ces maudits insulaires qui ne paient plus rien. Manquait plus que ça.'},
  {w:'gwen',e:'moqueur',t:'Tu entends ça ? Même tes impôts ne veulent plus de toi.'}]};

// ---------- carte de campagne : missions annexes ----------
function sideForced(){ if (!gwenPresent()) return null; const s=nodeNow();
  const iM21=ROUTE.findIndex(n=>Array.isArray(n)&&n.includes('M21A'));
  if (C.step===iM21 && !C.done.includes('STE')) return 'STE';
  if (s==='M23' && !C.done.includes('SUJ')) return 'SUJ';
  return null; }
function sideExtra(){ const o=[], s=nodeNow(), i6=ROUTE.indexOf('M6'), i8=ROUTE.indexOf('M8');
  if (C.step>i6 && C.step<=i8 && C.done.includes('M6') && !C.f.labTente) o.push('LAB');
  if (s==='M18' && C.f.labArchive && !C.f.atlTente) o.push('ATL');
  return o; }
wmChoices = (old => function(){ const base=old(); if (!C || inPrologue() || (typeof WM!=='undefined' && WM.final)) return base;
  const f=sideForced(); if (f) return [f]; return base.concat(sideExtra().filter(x=>!base.includes(x))); })(wmChoices);

// ---------- lancement : choix du commandement, scènes variables, installation ----------
const GWEN_CMD = id => gwenPresent() && !REPLAY && !SIDE.includes(id) && ((MIS[id] && MIS[id][1]===3) || ['F1','F3','F5'].includes(id));
oGenFor = (old => function(id){ if (C && C.f && C.f.gwenCmd===id && gwenPresent()) return 'gwen'; return old(id); })(oGenFor);
startMission = (old => async function(id){
  if (!REPLAY && C){
    C.f.gwenCmd=null;
    if (id==='F2' && gwenPresent()){ await playLines([say('gwen',"Une trêve ? Avec elle ? Faites ce que vous voulez. Moi, je ne serrerai pas cette main.",'colere')]);
      if (C.loy.gwen<40){ C.st.gwen='deserte'; await news(['Gwen est partie avant la signature, avec ses insulaires.']); } }
    if (GWEN_CMD(id)){ const prev=old===null?null:oGenFor(id);
      if (prev && prev!=='gwen') await choose('Commandement', `Gwen est disponible. Garder ${NOMS[prev.replace(/E$/,'').replace(/O$/,'')]||prev}, ou lui laisser le commandement ?`, [
        [`Garder ${NOMS[prev.replace(/E$/,'').replace(/O$/,'')]||prev}`, ()=>{}],
        ['Laisser le commandement à Gwen', ()=>{ C.f.gwenCmd=id; const p=prev.replace(/E$/,'').replace(/O$/,''); if (C.loy[p]!=null) loy(p, dn(1)); }]], 'gwen'); }
    if (id==='ATL'){ const e=C.f.emissaire;
      SCENES.ATL={avant:[
        {w:O1('serena'),e:'doute',t:"L'Atelier royal. D'après le registre, c'est ici qu'ils ont emmené le Sujet Sept."},
        {w:'ilmara',e:'neutre',t:"Vous voilà donc, gens d'Ostral. Vous avez pillé mon laboratoire, et maintenant vous venez frapper à ma porte."},
        e==='recevoir' ? {w:'ilmara',e:'colere',t:'Je vous ai tendu la main par la bouche de Messire Aldéric. Et c\'est ainsi que vous me répondez.'}
        : e==='abattre' ? {w:'ilmara',e:'colere',t:'Vous avez abattu Aldéric, qui ne portait qu\'un parchemin. N\'attendez aucune pitié.'}
        : {w:'ilmara',e:'neutre',t:'Vous avez renvoyé mon chambellan sans l\'entendre. Je ne vous ferai pas l\'honneur d\'en dire davantage.'},
        {w:'cendrecuve',e:'neutre',t:'Majesté, Majesté ! Ils viennent pour Sept, n\'est-ce pas ? Oh, comme c\'est flatteur.'},
        {w:'ilmara',e:'neutre',t:'Taisez-vous, Maître Cendrecuve. Et que personne ne franchisse ces portes.'},
        {w:O1('serena'),e:'determination',t:"Si ce qu'ils font là-dedans ressemble à ce qu'on a lu… on ne repartira pas sans elle."}]}; }
    if (id==='SUJ'){ const g=C.f.gaspardMort?'brune':'gaspard';
      SCENES.SUJ={avant:[
        {w:'gwen',e:'colere',t:"Un autre labo. Je reconnais l'odeur d'ici."},
        g==='gaspard' ? {w:'gaspard',e:'joie',t:'Halte-là ! Ces murs sont sous la protection de Montclair. Nul ne passe !'} : {w:'brune',e:'neutre',t:'On m\'a confié ces murs. Vous n\'irez pas plus loin.'},
        {w:'gwen',e:'moqueur',t: g==='gaspard' ? 'Tu sais au moins ce que tu protèges, joli cœur ?' : 'Tu sais au moins ce que tu protèges, l\'aubergiste ?'},
        {w:g,e:'doute',t:'Des… réserves de la couronne. C\'est ce qu\'on m\'a dit.'}]}; } }
  await old(id);
  if (!G || !CAMP) return;
  if (id==='LAB'){ // garnison de l'îlot, gardes de Corwin
    for (const [x,y] of [[14,8],[13,9]]) if (!unitAt(x,y)){ const u=addUnit(`A-inf-${G.pal.A}`,'A',x,y); u.guard=[13,8]; }
    const free=G.units.filter(u=>u.side==='A'&&!u.guard).sort((a,b)=>dist(a.x,a.y,13,8)-dist(b.x,b.y,13,8)); if (free[0]) free[0].guard=[13,8];
    G.labGuards=G.units.filter(u=>u.guard).map(u=>u.id); }
  if (id==='SUJ'){ if (C.f.cendrecuve==='interroge') G.revealFort=true;
    else for (const [cx,cy] of [[10,8],[10,14]]){ const s=nearAround(cx,cy).find(([x,y])=>inMap(x,y)&&!unitAt(x,y)&&costFor(UNITS[`A-infl-${G.pal.A}`],x,y)!=null); if (s) addUnit(`A-infl-${G.pal.A}`,'A',s[0],s[1]); } }
  terrainDirty=true; refresh();
  setTimeout(async()=>{ if (!G || G.over) return;
    if (id==='LAB') await tutoSay('labo','veyne','neutre',"Il faut prendre la chaumière avant la fin du jour 8, sinon ils brûlent les registres. Et on n'aura qu'un essai.");
    if (id==='ATL') await tutoSay('serment',O1('serena'),'doute',"La reine peut annuler une capture en cours. Prends la tour quand sa jauge est vide, ou tiens-la assez longtemps pour une deuxième tentative.");
    if (id==='STE') await tutoSay('sternes','gwen','determination',"Les villages verts ne paient personne. Si tu en prends un, il te donne un homme. Brune peut les soumettre aussi.");
    if (id==='SUJ') await tutoSay('marques','gwen','neutre',"Chaque bloc de cellules libère deux des nôtres. Ils frappent fort, mais la Sève les ronge : un PV de moins à chaque tour.");
  }, 1400);
})(startMission);
// premier renfort de la reine (Atelier royal)
afterTurnStart = (old => function(){ old(); if (!G || G.over || G.turn!=='O' || !G.atlRenfSay) return; G.atlRenfSay=false;
  midLines([say('ilmara','Vous comptiez mes soldats, Commandante ? Levez donc les yeux. Aldaria n\'est jamais à court de renforts.','moqueur'),
    say('ilmara','Chaque village de ce royaume m\'envoie ses fils. Vous, combien vous en reste-t-il, de l\'autre côté de votre Faille ?','neutre'),
    say(O1('serena'),'Elle n\'a pas tort… Il faut prendre la tour avant qu\'ils ne soient trop nombreux.','doute')]); })(afterTurnStart);
function sujCellScene(){ const g=C&&C.f.gaspardMort?'brune':'gaspard';
  midLines(g==='gaspard' ? [say('gaspard','Des gens ? Il y avait des gens enfermés là-dedans ?','surprise'), say('gwen','Bienvenue dans le royaume de ta reine, chevalier.','colere'), say('gaspard','… Ce n\'est pas ça, l\'honneur que j\'ai juré de servir.','tristesse')]
    : [say('brune','Des gens ? On m\'a fait garder des gens en cage ?','surprise'), say('gwen','Bienvenue dans le royaume de ta reine, l\'aubergiste.','colere'), say('brune','… Ce n\'est pas pour ça que j\'ai pris les armes.','tristesse')]); }

// ---------- conditions de la mission (forces) ----------
missionCfg = (old => function(id){ const cfg=old(id);
  if (id==='STE'||id==='SUJ') cfg.palO=2;
  if (id==='M23' && C.f.marques>0) cfg.armyO=cfg.armyO.concat([['marq',C.f.marques]]);
  const ren={F1:3,F3:3,F5:2}[id]; if (ren && C.f.sternes8 && gwenPresent()) cfg.armyO=cfg.armyO.concat([['inf',ren]]);
  return cfg; })(missionCfg);

// ---------- défaite : une seule tentative pour le Laboratoire et l'Atelier ----------
campaignGameEnd = (old => function(){ const id=C.cur;
  if (!REPLAY && (id==='LAB'||id==='ATL') && G.winner!=='O'){
    setTimeout(async()=>{ stat('defaites'); await playLines(vdLine(G.gen.O,false)); await showResult(false, MIS[id][0]+' — occasion perdue');
      C.f[id==='LAB'?'labTente':'atlTente']=true; CAMP=false; C.cur=null; C.mid=null; saveC();
      await playLines([narr(id==='LAB' ? "Le laboratoire a été vidé dans la nuit. Personne n'y reviendra." : "L'Atelier reste aux mains de la reine. Le Sujet Sept ne sera jamais libéré.")]);
      openHQ(); },600); return; }
  return old(); })(campaignGameEnd);

// ---------- après les missions ----------
missionWon = (old => async function(id){
  if (!SIDE.includes(id)){ if (C.f.gwenCmd===id) loy('gwen', 3); C.f.gwenCmd=null; return old(id); }
  C.done.push(id); C.cur=null; C.mid=null; const g=G?G.gen.O:null; if (g && C.loy[g]!=null) loy(g, 2);
  if (id==='LAB') await afterLab(); if (id==='ATL') await afterAtl(); if (id==='STE') await afterSte(); if (id==='SUJ') await afterSuj();
  checkRevs(id); await showNewRevs(); if (C.f.news){ await news(C.f.news); C.f.news=null; }
  saveC(); advance(); })(missionWon);
async function afterLab(){ C.f.labTente=true; const ok=G && G.labDay!=null && G.labDay<=8;
  if (ok){ C.f.labArchive=true; gainRev('R26');
    await playLines([say(O1('veyne'),'Des cages. Des sangles. Et ce registre… « Sujet Sept. Résiste à la Sève au-delà de toute attente. »','doute'),
      say(O1('veyne'),'« Transfert à l\'Atelier royal ordonné. » Il y a quelqu\'un, quelque part, qu\'on a gardé vivant pour ça.','neutre')]);
    await playLines([say('ilmara','Le laboratoire est tombé. Aux mains de ces… voleurs de mondes.','colere'),
      say('cendrecuve','Oh, mais tout l\'essentiel a été déplacé, Majesté ! Mes sujets sont à l\'abri à l\'Atelier. Surtout Sept. Elle brille encore, vous savez. Elle brille si joliment.','neutre'),
      say('ilmara','Épargnez-moi vos ravissements, Maître Cendrecuve. Je veux des résultats, pas des poèmes.','neutre'),
      say('ilmara','La Sève faiblit. Si votre science ne sauve pas Aldaria, rien ne la sauvera.','determination')]); }
  else await playLines([say('corwin','Trop lent, le renseignement. Mes gars ont eu le temps de faire un joli feu de joie.','moqueur'),
      say('corwin','Tu voulais des secrets ? Respire bien fort, il en reste un peu dans la fumée.','moqueur'),
      say(O1('veyne'),'Des cendres… Quoi qu\'ils cachaient ici, c\'est perdu.','colere')]); }
async function afterAtl(){ C.f.atlTente=true; gainRev('R28'); const s=O1('serena');
  await playLines([narr('Au fond de l\'Atelier, une cellule. Une silhouette recroquevillée, des marques vertes qui luisent dans le noir.'),
    say(s,'… Elle est vivante.','surprise'), say('gwen','Vous n\'êtes pas des gardes.','doute'), say(s,'Non. On vient d\'en tuer une bonne partie.','neutre'),
    say('gwen','Alors vous êtes mes nouveaux amis.','moqueur'), say(s,'Sur la porte, il y a écrit « Sept ».','neutre'),
    say('gwen','C\'est eux qui m\'appellent comme ça. Moi, c\'est Gwen.','colere'), say(s,'D\'accord, Gwen. Tu peux marcher ?','neutre'),
    say('gwen','Donnez-moi une arme, et je cours.','determination'),
    say('cendrecuve','Sept ! Ma belle Sept… Vous n\'allez pas partir, voyons ?','neutre'), say('gwen','… Toi.','colere')]);
  const v=present('veyne')?'veyne':O1('varenko');
  await choose('Le sort de Cendrecuve', "L'alchimiste de la reine est entre vos mains.", [
    ['Le laisser à Gwen', ()=>{ brut(5); C.loy.gwen=85; C.f.cendrecuve='gwen'; if (C.loy.serena!=null) loy('serena', dn(1)); }],
    ['L\'emmener à Ostral', ()=>{ C.loy.gwen=35; C.f.cendrecuve='ostral'; if (C.loy.serena!=null) loy('serena', up(2)); gainRev('R29'); }],
    [`Le livrer à ${NOMS[v]} pour un interrogatoire`, ()=>{ brut(10); C.loy.gwen=70; C.f.cendrecuve='interroge'; loy(v, up(2)); if (C.loy.serena!=null) loy('serena', dn(2)); gainRev('R29'); gainRev('R30'); }]], 'gwen');
  if (C.f.cendrecuve==='gwen') await playLines([say('gwen','Des années que j\'attends ce moment.','colere'), narr('Le cri de Maître Cendrecuve résonne longtemps dans l\'Atelier. Puis plus rien.'), say(s,'… Je n\'ai rien vu.','doute')]);
  if (C.f.cendrecuve==='ostral') await playLines([say(s,'Il en sait plus sur la Sève que n\'importe qui. On a besoin de lui vivant.','neutre'), say('gwen','Vous gardez le monstre ? Alors je saurai de quel côté vous êtes.','colere'), say('cendrecuve','Ostral ! Quelle chance… Tant de nouveaux sujets.','neutre')]);
  if (C.f.cendrecuve==='interroge') await playLines([say(v,'Un homme qui a tant de secrets mérite qu\'on prenne le temps de les écouter.','neutre'), say('cendrecuve','Je… je suis un homme de science ! Vous ne pouvez pas…','neutre'), say('gwen','Si. Ils peuvent. Je reste regarder.','moqueur'),
    narr(`L'interrogatoire dure toute la nuit. Au matin, ${NOMS[v]} ressort avec un carnet rempli, et Gwen avec un sourire que personne n'ose commenter.`), say(v,'Il a tout dit. Les réserves de Sève, les autres laboratoires, les noms. Absolument tout.','neutre')]);
  C.st.gwen='ok'; C.f.gwenLibre=true;
  if (present('serena')){ C.f.voleAld=true;
    await playLines([say('serena','Ces engrenages… ce sont les nôtres. Pas une copie grossière. Une copie exacte.','surprise'),
      say('serena','Ils n\'ont jamais eu nos plans. Alors comment… ? Ils ont ramassé nos épaves sur le champ de bataille, pièce par pièce.','doute'),
      say('serena','Non. Ramasser ne suffit pas. Ils ont compris pourquoi elles fonctionnent. Avec des forges et des marteaux.','doute'),
      say('serena','Et là, ces notes sur la Sève… Ils ne copient pas seulement nos machines. Ils les nourrissent avec ce qui coule dans leur monde.','neutre'),
      say('serena','Tobias Grell. Tu as fait en quelques saisons ce que mes ingénieurs mettent des années à faire. Je devrais te détester.','moqueur'),
      say('serena','Très bien. S\'ils ont pu apprendre de nous, je peux apprendre d\'eux. J\'étudie tout ça, et bientôt leurs machines rouleront pour Ostral.','determination')]); }
  await news(['Gwen Ressac rejoint Ostral.']); }
async function afterSte(){ const n=G?G.greenAll.filter(k=>{ const [x,y]=k.split(',').map(Number); return G.own[y][x]==='O'; }).length:0;
  C.f.steLibres=n; if (n>=5) C.f.sternesAllie=true; if (n>=8) C.f.sternes8=true;
  if (n>=5) await playLines([say('gwen','Tous… Ils sont tous sortis dans les rues.','joie'), say('gwen','Ils me demandent si je reste. Je leur ai dit que la reine me devait encore quelque chose.','neutre'),
    say('brune','J\'ai défendu des gens qui ne voulaient pas de moi. Ça fait une drôle de défaite.','tristesse'), ...(n>=8?[say('gwen','Ils viendront avec nous jusqu\'au bout.','determination')]:[])]);
  else await playLines([say('gwen','Brune est partie, mais certains villages portent encore le rouge.','colere'), say('gwen','Ils ne le porteront pas longtemps.','determination')]); }
async function afterSuj(){ C.f.marques = G ? G.units.filter(u=>u.side==='O' && U(u).marque).length : 0; const g=C.f.gaspardMort?'brune':'gaspard';
  await playLines([say(g, g==='gaspard'?'Prenez-les. Emmenez-les loin d\'ici. Je ne défendrai plus ces murs.':'Prenez-les. Emmenez-les loin d\'ici. Je ne garderai plus ces murs.','tristesse'),
    say('gwen','Tu les as gardés sans savoir. Maintenant tu sais. Fais-en quelque chose.','neutre'), say('gwen','Debout. On a une Faille à aller voir.','determination')]);
  if (C.f.marques) await news([`${C.f.marques} sujet${C.f.marques>1?'s':''} marqué${C.f.marques>1?'s':''} rejoindr${C.f.marques>1?'ont':'a'} Gwen au Siège de la Faille.`]); }
// l'Archive 2 : la lettre, dans les affaires de Corwin (M11A)
checkRevs = (old => function(id){ old(id); if (id==='M11A' && C.f.labArchive) gainRev('R27'); })(checkRevs);
// la loyauté de Gwen suit la dureté envers Aldaria
brut = (old => function(d){ old(d); if (gwenPresent() && d) loy('gwen', d>0?up(1):dn(1)); })(brut);

// ---------- état-major : Gwen dans les jauges, missions annexes dans la liste ----------
openHQ = (old => function(){ const add = C && C.st && C.st.gwen && !OGENS.includes('gwen'); if (add) OGENS.push('gwen');
  try { return old(); } finally { if (add) OGENS.splice(OGENS.indexOf('gwen'),1); } })(openHQ);
openReplay = (old => function(){ old(); const box=$('rpList'); const after={M6:'LAB',M17B:'ATL',M20bis:'STE',M22C:'SUJ'};
  for (const b of [...box.querySelectorAll('button')]){ const id=(b.textContent.match(/(M\d+\w*)\s—/)||[])[1]; const s=after[id]; if (!s) continue;
    const n=document.createElement('button'); n.textContent=`${C.done.includes(s)?'✓ ':''}${s} — ${MIS[s][0]}`; n.style.cssText=b.style.cssText;
    n.onclick=()=>{ hide('mreplay'); REPLAY=true; startMission(s); }; b.after(n); } })(openReplay);

// ---------- après M6 : le bon de livraison ----------
AFTER.M6 = (old => async function(){ if (old) await old();
  await playLines([say(O1('veyne'),'Maréchale, un instant. On a trouvé ça dans les Forges, coincé sous une enclume.','neutre'),
    say('varenko','Un bon de livraison. Et alors ?','doute'),
    say(O1('veyne'),'Quarante fioles de Sève. Destination : un laboratoire, au fond des marais. Aucune de nos cartes ne le mentionne.','neutre'),
    say('varenko','Combien d\'hommes pour le garder ?','neutre'),
    say(O1('veyne'),'Trop pour un tas de fioles. Assez pour un secret.','moqueur'),
    say('varenko','Ils vont comprendre qu\'on a trouvé ce papier.','neutre'),
    say(O1('veyne'),'Pas tout de suite. Mais le jour où on attaque, au moindre recul, ils videront les lieux. On n\'aura qu\'un seul essai.','neutre'),
    say('varenko','Le front reste notre priorité. Ce laboratoire ne s\'envolera pas d\'ici la fin de l\'hiver. Préparez-vous, et choisissez votre moment.','neutre')]); })(AFTER.M6);

// ---------- épilogue de Gwen ----------
const EPI_GWEN = {F1:'Gwen est rentrée aux Sternes. Les îles ont un nouveau port, et Ostral n\'y entre que sur invitation.',
  F2:'Gwen n\'a jamais signé la paix. On dit qu\'elle attend, quelque part sur la côte, que la reine sorte de son palais.',
  F3:'Gwen commande la garde du nouveau pouvoir. Personne n\'ose lui demander d\'où viennent ses marques.',
  F4:'Quand la Faille s\'est refermée, les marques de Gwen ont cessé de briller. Elle dit que, cette nuit-là, elle a dormi pour la première fois.',
  F5:'Gwen a laissé Séréna étudier ses marques. Une seule fois. Elle n\'a pas crié.'};
epilogueLines = (old => function(){ const L=old(); let t=null, e='neutre';
  if (C.st.gwen==='ok'){ t=EPI_GWEN[C.ending.F]; if (C.f.sternesAllie && C.ending.F==='F1') t+=' Les Sternes ont dressé son portrait sur chaque port.'; }
  else if (C.st.gwen==='deserte'){ t='Gwen Ressac a disparu. Aux Sternes, on raconte qu\'une femme aux marques vertes coule les navires d\'Aldaria.'; e='moqueur'; }
  else if (C.f.labArchive){ t='Dans les ruines de l\'Atelier, une cellule est restée fermée. Sur la porte, un seul mot : « Sept ». Personne n\'est venu.'; L.push({w:'',t,raw:1}); return L; }
  if (t){ const i=L.findIndex(l=>['brune','odran','tobias','gaspard'].includes(l.w)); L.splice(i<0?L.length:i,0,{w:'gwen',e,t,raw:1}); }
  return L; })(epilogueLines);
// archives : Gwen apparaît en pied
openArchives = (old => function(tab){ const r=old(tab); try{ const src=pimg('gwen'); const pied=pimg('gwen','pied');
  for (const im of document.querySelectorAll('img')) if (im.src===src && im.style.width==='110px'){ im.src=pied; im.style.width='220px'; im.style.height='124px'; im.style.objectFit='cover'; im.style.objectPosition='center 20%'; } }catch(e){} return r; })(openArchives);

// ======================= 1.13.1 : l'IA apprend le transport naval =======================
function landComp(){ // composantes terrestres (pour l'infanterie)
  const key=`${G.mapId}`; if (G._comp && G._compKey===key) return G._comp;
  const def=UNITS['A-inf-1'], comp=new Int32Array(G.W*G.H).fill(-1); let n=0;
  for (let y=0;y<G.H;y++) for (let x=0;x<G.W;x++){ if (comp[y*G.W+x]>=0 || costFor(def,x,y)==null) continue;
    const q=[[x,y]]; comp[y*G.W+x]=n;
    while (q.length){ const [a,b]=q.pop(); for (const [dx,dy] of DIRS){ const c=a+dx, d=b+dy; if (!inMap(c,d) || comp[d*G.W+c]>=0 || costFor(def,c,d)==null) continue; comp[d*G.W+c]=n; q.push([c,d]); } }
    n++; }
  G._comp=comp; G._compKey=key; return comp; }
function aiNavalPhase(side){
  const ships=G.units.filter(u=>u.side===side && !u.done && U(u).naval && U(u).trans && !u.msg && !u.convoy); if (!ships.length) return;
  const comp=landComp(), cid=(x,y)=>comp[y*G.W+x];
  const isTarget=(x,y)=>(TINFO[G.map[y][x]].prop && G.own[y][x]!==side) || G.units.some(o=>o.side!==side && o.x===x && o.y===y && !U(o).naval && U(o).mt!=='air');
  const targetComps=new Set(); for (let y=0;y<G.H;y++) for (let x=0;x<G.W;x++) if (cid(x,y)>=0 && isTarget(x,y)) targetComps.add(cid(x,y));
  if (!targetComps.size) return;
  const ground=u=>!U(u).naval && U(u).mt!=='air';
  const stranded=G.units.filter(u=>u.side===side && !u.done && ground(u) && !targetComps.has(cid(u.x,u.y)));
  const waterNext=(set)=>{ const out=[]; for (const k of set){ const [x,y]=k.split(',').map(Number); for (const [dx,dy] of DIRS){ const a=x+dx, b=y+dy; if (inMap(a,b) && cid(a,b)<0) out.push([a,b]); } } return out; };
  for (const s of ships){
    const d=U(s); let goal=[];
    if (s.cargo.length){ // livrer : vers la côte d'une île qui contient une cible
      const land=new Set(); for (let y=0;y<G.H;y++) for (let x=0;x<G.W;x++){ const c=cid(x,y); if (targetComps.has(c) && c!==s.fromComp) land.add(x+','+y); }
      goal=waterNext(land); }
    else { // ramasser : vers des troupes bloquées sur une île sans cible
      const near=stranded.filter(u=>!u.done && canCarry(s,u)); if (!near.length) continue;
      const land=new Set(); for (const u of near){ land.add(u.x+','+u.y); for (const [dx,dy] of DIRS) if (inMap(u.x+dx,u.y+dy) && cid(u.x+dx,u.y+dy)===cid(u.x,u.y)) land.add((u.x+dx)+','+(u.y+dy)); }
      goal=waterNext(land); }
    if (!goal.length) continue;
    const D=distMapFor(d, goal), R=reach(s); let best=null;
    for (const k in R){ const r=R[k]; if (!r.end || r.load) continue; const v=D[k]; if (v==null) continue; if (!best || v<best.v) best={x:r.x,y:r.y,v}; }
    if (best){ s.x=best.x; s.y=best.y; }
    if (s.cargo.length){ // débarquer si la côte touche une île cible
      for (const [dx,dy] of DIRS){ if (!s.cargo.length) break; const a=s.x+dx, b=s.y+dy; if (!inMap(a,b) || unitAt(a,b) || !targetComps.has(cid(a,b)) || cid(a,b)===s.fromComp) continue;
        const c=s.cargo[0]; if (costFor(U(c),a,b)==null) continue; s.cargo.shift(); c.x=a; c.y=b; c.done=true; c.mvUsed=0; G.units.push(c); logMsg(`${U(c).n} débarque.`, side); } }
    else { // embarquer les troupes qui peuvent atteindre le navire
      for (const u of stranded){ if (u.done || !canCarry(s,u)) continue; const Ru=reach(u); const r=Ru[s.x+','+s.y]; if (!r || !r.load) continue;
        G.units=G.units.filter(o=>o!==u); u.boardedNow=true; u.done=true; s.fromComp=cid(u.x,u.y); s.cargo.push(u); logMsg(`${U(u).n} embarque.`, side); } }
    s.done=true; }
}
aiTurn = (old => async function(){ if (G && !G.over && G.turn==='A'){ try{ aiNavalPhase('A'); }catch(e){ console.warn(e); } refresh(); } return old(); })(aiTurn);
// Retour aux Sternes : Brune fait débarquer des troupes tous les 4 jours
startTurn = (old => function(side){ old(side); if (!G || G.over || side!=='A' || G.mapId!=='STE' || G.day%4!==0) return;
  const key=`A-inf-${G.pal.A}`; let spots=[];
  const green=(G.greenLeft||[]).map(k=>k.split(',').map(Number)).filter(([x,y])=>G.own[y][x]==='G');
  if (green.length){ const [gx,gy]=green[Math.floor(Math.random()*green.length)]; spots=nearAround(gx,gy); }
  else { const hq=hqOf('O'); if (hq) spots=nearAround(hq[0],hq[1]).filter(([x,y])=>dist(x,y,hq[0],hq[1])>=2); }
  let n=0; for (const [x,y] of spots){ if (n>=2) break; if (!inMap(x,y)||unitAt(x,y)||costFor(UNITS[key],x,y)==null) continue; const u=addUnit(key,'A',x,y); u.done=true; n++; }
  if (n) logMsg('Des troupes d\'Aldaria débarquent dans les Sternes !','A'); })(startTurn);

// ---------- 1.13.2 : portraits de Gwen de la tête à la taille (format 4:3, cadre élargi) ----------
{ const css=document.createElement('style');
  css.textContent='#scene img.gw43,#bark img.gw43,#itut img.gw43,#chI.gw43,.gp img.gw43{aspect-ratio:4/3!important;width:auto!important;object-fit:contain!important;object-position:center bottom!important}';
  document.head.appendChild(css);
  const tails=new Set(Object.keys(PORTRAITS).filter(k=>/^gwen_/.test(k)&&k!=='gwen_pied').map(k=>PORTRAITS[k].slice(-48)));
  const tag=im=>{ const s=im.getAttribute('src')||''; im.classList.toggle('gw43', s.length>48 && tails.has(s.slice(-48))); };
  new MutationObserver(ms=>{ for (const m of ms){ if (m.type==='attributes' && m.target.tagName==='IMG') tag(m.target);
    else for (const n of m.addedNodes||[]){ if (n.tagName==='IMG') tag(n); else if (n.querySelectorAll) n.querySelectorAll('img').forEach(tag); } } })
    .observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['src']}); }
