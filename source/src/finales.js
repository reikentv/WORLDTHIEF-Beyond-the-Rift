// ======================= MISSIONS FINALES : Malvek général, deux généraux d'un même camp =======================
// --- l'Archonte prend le commandement : un seul pouvoir, il copie celui de ses adversaires ---
GEN.malvek = {n:'Archonte Malvek', side:'A', jauge:42000, img:'malvek',
  passif:'Ses troupes ne reculent pas : son infanterie est renforcée (15 PV).',
  p:{n:'Larcin', q:'Ce qui est à vous est à moi.', d:"Copie le petit pouvoir d'un général adverse, au choix de l'Archonte."},
  g:{n:'Voleur de mondes', q:"Tout ce que vous avez bâti, je l'ai déjà pris.", d:"Copie le petit ou le grand pouvoir d'un général adverse, au choix de l'Archonte."},
  full:''};
NOMS.malvek = NOMS.malvek || 'Archonte Malvek';
GTINT['A:malvek'] = ['#4a4554','#1c1a22','#b23a3a'];

// --- pouvoirs actifs : le général principal, le second (alliance) et la copie de Malvek ---
pw = function(side, k){
  let r=null; const g=genOf(side);
  if (G.power[side]){ if (g==='malvek'){ const c=G.copied&&G.copied[side]; if (c && c.g===k) r=c.lvl; } else if (g===k) r=G.power[side]; }
  if (!r && G.g2 && G.g2[side] && G.g2[side].power && G.g2[side].gen===k) r=G.g2[side].power;
  return r; };
startTurn = (old => function(side){ if (G.g2 && G.g2[side]) G.g2[side].power=null; if (G.copied) G.copied[side]=null; return old(side); })(startTurn);
charge = (old => function(side, v){ old(side, v); const s=G.g2&&G.g2[side]; if (s && !s.power){ const k=side==='A'?(G.mods.gaugeA||1):1; s.meter=Math.min(s.gmax, s.meter+v*k); } })(charge);
// infanterie renforcée : 15 PV, soit un tiers de dégâts en moins
defMod = (old => function(def){ return old(def) * (def.renf ? 2/3 : 1); })(defMod);

// --- Malvek choisit le pouvoir à voler, selon la situation ---
function malvekPick(side, lvl){
  const opp=OPP[side], cand=[genOf(opp)]; if (G.g2 && G.g2[opp]) cand.push(G.g2[opp].gen);
  const mine=G.units.filter(u=>u.side===side), V=visibleSet(side), en=G.units.filter(u=>u.side!==side&&V.has(u.x+','+u.y));
  const hurt=mine.filter(u=>u.hp<=60).length, att=attacksNow(side), lacking=mine.length<Math.max(5,en.length);
  const score=(g,l)=>{ const b=TRAITRE[g]||g; let s=0;
    if (b==='brune') s=hurt*1.5; else if (b==='serena') s=mine.filter(u=>isMachine(u)&&u.hp<100).length*1.2;
    else if (['kessler','varenko','pipE','gaspard'].includes(b)) s=att*1.3; else if (b==='pip') s=lacking?4:0;
    else if (b==='veyne') s=l==='g'?(en.length>=3?3:0):1; else if (b==='tobias') s=l==='g'?(G.lastKilled[side]?4:0):hurt;
    else if (b==='odran') s=G.fog?2:1; else if (b==='corwin'||b==='corwinO') s=att;
    return s + (l==='g'?2:0); };
  let best=null; for (const g of cand){ if (!GEN[g] || GEN[g].none) continue; for (const l of (lvl==='g'?['p','g']:['p'])){ const s=score(g,l); if (!best||s>best.s) best={g,l,s}; } }
  return best; }
usePower = (old => function(side, lvl, picks){
  if (genOf(side)!=='malvek') return old(side, lvl, picks);
  if (!canPower(side,lvl)) return false;
  const P=malvekPick(side,lvl); if (!P) return false;
  const m=G.meter[side], uses=G.uses[side];
  // on prête la place à la victime le temps d'un pouvoir, puis l'Archonte reprend la sienne
  G.gen[side]=P.g; G.meter[side]=G.gmax[side]=GEN[P.g].jauge;
  const pk=aiPicks(side, P.l); old(side, P.l, pk);
  G.gen[side]='malvek'; G.uses[side]=uses+1; G.gmax[side]=Math.round(GEN.malvek.jauge*(1+Math.min(1,.2*G.uses[side])));
  G.meter[side] = lvl==='g' ? 0 : Math.max(0, m - G.gmax[side]*.5);
  G.power[side]=lvl; G.copied=G.copied||{}; G.copied[side]={g:P.g, lvl:P.l};
  G.log.shift(); logMsg(`Archonte Malvek : « ${GEN.malvek[lvl].n} » — il vole « ${powDef(P.g,P.l,side).n} » à ${GEN[P.g].n}.`, side);
  return true; })(usePower);

// --- deux généraux du même côté : le joueur passe de l'un à l'autre ---
function swapGen(side){
  const s=G.g2&&G.g2[side]; if (!s) return;
  [G.gen[side], s.gen] = [s.gen, G.gen[side]]; [G.meter[side], s.meter] = [s.meter, G.meter[side]];
  [G.gmax[side], s.gmax] = [s.gmax, G.gmax[side]]; [G.power[side], s.power] = [s.power, G.power[side]]; [G.uses[side], s.uses] = [s.uses||0, G.uses[side]];
  $('imgO').src=portrait(G.gen.O); refresh.wasFull=canPower('O','p'); sfx('clic'); refresh(); }
(()=>{ const c=$('pO').querySelector('.c'); const d=document.createElement('div'); d.id='g2box'; d.style.cssText='display:none;margin-top:4px;font-size:11px';
  d.innerHTML='<button id="bswap" style="padding:1px 8px;font-size:11px;width:100%"></button><div class="meter" id="meterO2" style="height:5px;margin-top:3px"><i></i></div>';
  c.appendChild(d); $('bswap').onclick=()=>{ if (G && G.turn==='O' && !st.busy && st.mode!=='pick') swapGen('O'); }; })();
refresh = (old => function(){ old(); if (!G) return; const s=G.g2&&G.g2.O, box=$('g2box'); if (!box) return;
  box.style.display = s ? 'block' : 'none'; if (!s) return;
  $('bswap').textContent='⇄ Commander '+(GEN[s.gen].n.split(' ').slice(-1)[0])+(s.power?' (pouvoir actif)':'');
  $('bswap').title=`Passer à ${GEN[s.gen].n} : sa jauge et ses pouvoirs. Le passif appliqué est celui du général aux commandes.`;
  $('meterO2').querySelector('i').style.width=(s.power?100:100*s.meter/s.gmax)+'%'; $('bswap').disabled = G.turn!=='O'||st.busy||G.over; })(refresh);
// unités alliées d'Aldaria : la couleur de leur général
unitSprite = (old => function(u, grey){
  if (!u.ally || !G.allyGen) return old(u, grey);
  GTINT['O:allie']=GTINT['A:'+G.allyGen]||TEAMC.A; const g0=G.gen.O; G.gen.O='allie'; try{ return old(u, grey); } finally { G.gen.O=g0; } })(unitSprite);
updateInfo = (old => function(){ old(); const h=st.hover; if (!G || !h || !inMap(h.x,h.y)) return; const u=unitAt(h.x,h.y); if (!u) return;
  const ic=document.querySelector('#info .ic'); if (!ic) return;
  if (u.renf) ic.insertAdjacentHTML('beforeend','<div class="m">Renforcée : 15 PV (un tiers de dégâts en moins)</div>');
  if (u.ally && G.allyGen) ic.insertAdjacentHTML('beforeend',`<div class="m">Alliée : troupes de ${GEN[G.allyGen].n}</div>`);
  if (u.machine && G.obj.machine2) ic.insertAdjacentHTML('beforeend',`<div class="gold">La machine des deux mondes : chargée à ${G.machCharge||0} / ${G.obj.machine2}</div>`); })(updateInfo);

// ======================= les quatre finales refaites =======================
MIS.F2[3]='malvek'; MIS.F3[3]='malvek'; MIS.F5[3]='malvek';
MIS.F3[4]='F3O'; MIS.F3[5]='cendre';
MIS.F4[3]='gaspard'; MIS.F4[4]='F4D'; MIS.F4[5]='printemps'; MIS.F4[6]=0; MIS.F4[7]={duel:5};
MIS.F5[7]={machine2:10};
const ALLY_POOL = ['brune','odran','gaspard','tobias'];
function allyOf(){ const ok=g=> g==='gaspard' ? !C.f.gaspardMort : g==='tobias' ? C.f.tobias!=='execute' : true;
  return ALLY_POOL.filter(ok).sort((a,b)=>(C.resp[b]||0)-(C.resp[a]||0))[0]||'brune'; }
function secondOf(og){ const b=(TRAITRE[og]||og).replace(/E$/,'').replace(/O$/,'');
  const l=OGENS.filter(g=>g!==b && present(g)).sort((a,c)=>C.loy[c]-C.loy[a]); return l[0] ? (l[0]==='pip'?pipKey():l[0]) : null; }
aGenFor = (old => function(id){
  if (['F2','F3','F5'].includes(id)) return 'malvek';
  if (id==='F4') return C.f.gaspardMort ? 'brune' : 'gaspard';
  return old(id); })(aGenFor);
const g2of = g => ({gen:g, meter:0, gmax:GEN[g].jauge, power:null, uses:0});
// bâtiments : la garnison garde son QG, une caserne et une usine ; nous, au moins n bâtiments (hors QG), ajoutés sur des plaines si besoin
function finFix(n){ return (map, own, W, H)=>{
  const at=(s,t)=>{ const o=[]; for (let y=0;y<H;y++) for (let x=0;x<W;x++) if (own[y][x]===s && (!t||map[y][x]===t)) o.push([x,y]); return o; };
  const hqA=at('A','qg')[0], hqO=at('O','qg')[0]; if (!hqA||!hqO) return;
  const d=(p,q)=>Math.abs(p[0]-q[0])+Math.abs(p[1]-q[1]);
  for (const t of ['caserne','usine']){ const l=at('A',t).sort((a,b)=>d(a,hqA)-d(b,hqA)); l.slice(1).forEach(([x,y])=>own[y][x]=null); }
  for (const [x,y] of at('A')) if (!['qg','caserne','usine'].includes(map[y][x])) own[y][x]=null;
  // ce qui est de notre côté de la carte nous revient
  for (let y=0;y<H;y++) for (let x=0;x<W;x++) if (TINFO[map[y][x]] && TINFO[map[y][x]].prop && own[y][x]==null && d([x,y],hqO)<d([x,y],hqA)-6) own[y][x]='O';
  let have=at('O').length-1;
  for (let r=2; r<12 && have<n; r++) for (let y=1;y<H-1 && have<n;y++) for (let x=1;x<W-1 && have<n;x++){
    if (map[y][x]!=='plaine' || d([x,y],hqO)!==r) continue;
    let near=false; for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ const X=x+dx,Y=y+dy; if (X>=0&&Y>=0&&X<W&&Y<H && TINFO[map[Y][X]]&&TINFO[map[Y][X]].prop) near=true; }
    if (near) continue; map[y][x]='ville'; own[y][x]='O'; have++; } }; }
const MALVEK_ARMY = [['inf',10],['ecl',2],['choc',2],['air',2]];
missionCfg = (old => function(id){ const cfg=old(id); if (!/^F[2-5]$/.test(id)) return cfg;
  const og=cfg.genO;
  if (id!=='F4'){ cfg.genA='malvek'; cfg.fac={A:'O'}; cfg.palA=1; cfg.armyA=MALVEK_ARMY.map(x=>x.slice()); cfg.renfA=true; cfg.fundsA=2000; cfg.fundsO=6000; }
  if (id==='F2'){ const ag=allyOf(); cfg.allyGen=ag; cfg.g2={O:g2of(ag)};
    cfg.armyO=[['inf',2],['choc',1],['aa',1]]; cfg.armyO2=[['inf',2],['ecl',1],['art',1]]; cfg.fac2='A'; cfg.pal2=3;
    cfg.obj={hold:10, conf:1}; cfg.mapFix=finFix(7); cfg.mods=Object.assign({},cfg.mods,{incA:(cfg.mods&&cfg.mods.incA||1)*.5}); }
  if (id==='F3'){ const s2=secondOf(og); if (s2) cfg.g2={O:g2of(s2)};
    cfg.palO=1; cfg.armyO=[['inf',2],['infl',1],['choc',1]]; cfg.armyO2=[['inf',2],['ecl',1],['aa',1]]; cfg.fac2='O'; cfg.pal2=1;
    cfg.obj={}; cfg.mapFix=finFix(6); }
  if (id==='F4'){ cfg.genA=aGenFor('F4'); cfg.fundsO=0; cfg.fundsA=0; cfg.fog=false;
    const A=[['inf',3],['infl',1],['ecl',1],['choc',1],['art',1]]; cfg.armyO=A.map(x=>x.slice()); cfg.armyA=A.map(x=>x.slice()); cfg.obj={duel:5}; }
  if (id==='F5'){ cfg.allyGen='tobias'; cfg.g2={O:g2of('tobias')};
    cfg.armyO=[['inf',2],['infl',1],['choc',1],['aa',1]]; cfg.armyO2=[['inf',2],['infl',1],['art',1]]; cfg.fac2='A'; cfg.pal2=3;
    cfg.armyA=[['inf',12],['ecl',2],['choc',2],['air',2]]; cfg.obj={machine2:10}; }
  return cfg; })(missionCfg);

// --- La Faille refermée : un duel amical, personne ne meurt ---
canCapture = (old => function(u,x,y){ return G && G.obj && G.obj.duel ? false : old(u,x,y); })(canCapture);
kill = (old => function(u, by){
  if (G.obj && G.obj.duel){ G.ko=G.ko||{O:0,A:0}; G.ko[u.side]++;
    G.units=G.units.filter(o=>o!==u); fxPush(u.x,u.y,'boom'); logMsg(`${U(u).n} : hors combat.`, u.side); if (typeof refresh==='function') refresh();
    C.f.duelO=G.gen.O; C.f.duelA=G.gen.A;
    if (G.ko.A>=G.obj.duel){ C.f.duel='gagne'; endGame('O','duel'); } else if (G.ko.O>=G.obj.duel){ C.f.duel='perdu'; endGame('O','duel'); }
    return; }
  if (u.machine && G.obj && G.obj.machine2){ old(u, by); if (!G.over) endGame('A','machine'); return; }
  return old(u, by); })(kill);
// --- Deux mondes, une faille : la machine au cœur de la carte ---
spawnArc3 = (old => function(){ old(); const o=G.obj; if (!o.machine2) return;
  const F=G.faille.length?G.faille:[[Math.floor(G.W/2),Math.floor(G.H/2)]], c=F[Math.floor(F.length/2)];
  const s=[[c[0],c[1]],...nearAround(c[0],c[1])].find(([x,y])=>inMap(x,y)&&!unitAt(x,y)&&!['mer','lac','faille'].includes(G.map[y][x]))||c;
  const u=addUnit('O-sout-'+G.pal.O,'O',s[0],s[1]); u.machine=true; u.done=true; G.machCharge=0;
  // nos deux armées campent autour de la machine
  const spots=nearAround(u.x,u.y).filter(([x,y])=>inMap(x,y)&&!unitAt(x,y)).sort((a,b)=>dist(a[0],a[1],u.x,u.y)-dist(b[0],b[1],u.x,u.y)||(a[0]-b[0]));
  for (const o of G.units.filter(o=>o.side==='O'&&o!==u)){ const i=spots.findIndex(([x,y])=>!unitAt(x,y)&&costFor(U(o),x,y)!=null&&x<=u.x+1); if (i<0) continue; const [x,y]=spots.splice(i,1)[0]; o.x=x; o.y=y; } })(spawnArc3);
// la machine est blindée : elle encaisse mieux que n'importe quelle unité
defMod = (old => function(def){ return old(def) * (def.machine ? .45 : 1); })(defMod);
// le duel amical se fait à armes égales
techOf = (old => function(u){ return G && G.obj && G.obj.duel ? 2 : old(u); })(techOf);
startTurn = (old => function(side){ const r=old(side);
  if (G.obj && G.obj.machine2 && !G.over){ const m=G.units.find(u=>u.machine);
    if (m){ m.done=true; if (side==='O' && G.day>1){ const adj=G.units.filter(u=>u.side==='O'&&!u.machine&&dist(u.x,u.y,m.x,m.y)===1);
      const both=adj.some(u=>U(u).side==='O') && adj.some(u=>U(u).side==='A');
      G.machCharge=(G.machCharge||0)+(both?2:1); logMsg(`La machine se charge : ${Math.min(G.machCharge,G.obj.machine2)} / ${G.obj.machine2}${both?' (les deux mondes ensemble : ×2)':''}.`,'O');
      if (G.machCharge>=G.obj.machine2) endGame('O','machineOK'); } } }
  return r; })(startTurn);
objText = (old => function(){ const o=G.obj; let s=old();
  const add=t=>{ s = s ? s+' · '+t : '🎯 '+t; };
  if (o.duel){ const k=G.ko||{O:0,A:0}; add(`Duel amical : mettre ${o.duel} unités adverses hors combat (${k.A}/${o.duel}) — les nôtres : ${k.O}/${o.duel}`); }
  if (o.machine2) add(`Défendre la machine : charge ${Math.min(G.machCharge||0,o.machine2)}/${o.machine2} (×2 avec une unité d'Ostral et une d'Aldaria à son contact)`);
  if (/^F[23]$/.test(C&&C.cur||'') && CAMP && !o.conf) add("Prendre la citadelle de l'Archonte");
  return s; })(objText);
showResult = (old => function(win, sub){
  if (G && G.obj && G.obj.duel && G.why==='duel'){ const p=old(true, sub); const b=$('mres');
    b.querySelector('.ttl').textContent = C.f.duel==='perdu' ? 'DUEL PERDU' : 'DUEL GAGNÉ'; if (C.f.duel==='perdu') b.className='on lose';
    b.querySelector('.sub').textContent = (C.f.duel==='perdu' ? `${NOMS[G.gen.A]||GEN[G.gen.A].n} remporte le duel. Sans rancune.` : `${GEN[G.gen.O].n} remporte le duel. Sans rancune.`);
    return p; }
  if (G && G.why==='machineOK' && win) return old(true, 'La machine est chargée ! — '+(sub||'').replace(/^.*— /,''));
  return old(win, sub); })(showResult);
epilogueLines = (old => function(){ const L=old(); if (C.ending && C.ending.F==='F4' && C.f.duel){
  const w=C.f.duel==='gagne', nm=g=>NOMS[g]||(GEN[g]&&GEN[g].n)||g, o=nm(C.f.duelO||'kessler'), a=nm(C.f.duelA||'gaspard');
  L.push({w:'',raw:1,t:`${w?o:a} a gagné le duel. ${w?a:o} a ri le premier. Ce soir-là, les deux camps ont bu à la même table.`}); }
  return L; })(epilogueLines);

canCarry = (old => function(t,u){ return t && t.machine ? false : old(t,u); })(canCarry);

// La Trêve : nos deux armées escortent les délégations, elles commencent autour des villes de la conférence
spawnArc3 = (old => function(){ old(); const o=G.obj; if (!o.conf || G.gen.A!=='malvek') return;
  const O=G.units.filter(u=>u.side==='O'); O.forEach((u,i)=>{ const [cx,cy]=o.conf[i%o.conf.length];
    const s=nearAround(cx,cy).filter(([x,y])=>inMap(x,y)&&!unitAt(x,y)&&costFor(U(u),x,y)!=null&&x<=cx).sort((a,b)=>dist(a[0],a[1],cx,cy)-dist(b[0],b[1],cx,cy))[0]; if (s){ u.x=s[0]; u.y=s[1]; } }); })(spawnArc3);

// ======================= 1.12.2 : tutoriels, villes de Malvek, Faille dévorante =======================
// --- tutoriels des nouveautés : le général prévu parle s'il est là, sinon celui de la mission ---
function tutoSay(key, w, e, t){ if (TSEEN[key]) return Promise.resolve();
  const sp = (OGENS.includes(w.replace(/E$/,'')) && C && !present(w.replace(/E$/,''))) ? (TRAITRE[G.gen.O]||G.gen.O).replace(/E$/,'').replace(/O$/,'') : w;
  TUTO[key]=[[sp,e,t]]; return tuto(key); }
const TXT_DEVORE = "La Faille grandit. Tous les trois tours, elle avale deux cases : celles où quelqu'un est resté planté. Les cases qui clignotent en noir, quittez-les avant le tour suivant.";
missionTutos = (old => async function(id){ await old(id); if (!G) return;
  if (G.g2 && G.g2.O) await tutoSay('deuxGen','varenko','neutre',"Deux états-majors, un seul front. Le bouton sous mon portrait vous donne l'autre commandement : sa jauge, ses pouvoirs.");
  if (G.units.some(u=>u.renf && u.side==='A')) await tutoSay('renforcee','kessler','colere',"Ses fantassins encaissent comme des murs. Il en faut moitié plus pour en coucher un.");
  if (G.obj.duel) await tutoSay('duel','kessler','joie',"Personne ne meurt aujourd'hui. Une unité à terre est hors combat, c'est tout. Le premier à cinq a gagné.");
  if (G.obj.machine2){ await tutoSay('machine','serena','determination',"Elle se charge chaque tour. Deux fois plus vite si un des nôtres et un des siens la touchent.");
    await tutoSay('devore','serena','peur',TXT_DEVORE); }
})(missionTutos);
// la première copie de Malvek : Veyne prévient au début de notre tour suivant
afterTurnStart = (old => function(){ old(); if (!G || G.over || G.turn!=='O' || !G.malvekVu || TSEEN.copie) return;
  let n=0; const go=()=>{ if (!G || G.over) return; if ((st.busy || $('scene').classList.contains('on')) && n++<60){ setTimeout(go,300); return; }
    tutoSay('copie','veyne','doute',"Il ne se bat pas avec ses armes. Il se bat avec les nôtres. Gardez vos pouvoirs pour le bon moment."); };
  setTimeout(go,900); })(afterTurnStart);
usePower = (old => function(side, lvl, picks){ const r=old(side, lvl, picks); if (r && genOf(side)==='malvek') G.malvekVu=true; return r; })(usePower);

// --- villes neutres de Malvek : jusqu'à 3 de son côté, hors d'atteinte au premier tour ---
function malvekCities(map, own, W, H){
  const at=(s,t)=>{ for (let y=0;y<H;y++) for (let x=0;x<W;x++) if (own[y][x]===s && map[y][x]===t) return [x,y]; return null; };
  const hA=at('A','qg'), hO=at('O','qg'); if (!hA||!hO) return;
  const d=(x,y,q)=>Math.abs(x-q[0])+Math.abs(y-q[1]); const cand=[];
  for (let y=1;y<H-1;y++) for (let x=1;x<W-1;x++){ if (map[y][x]!=='plaine') continue;
    const da=d(x,y,hA), dO=d(x,y,hO); if (da<7 || da>=dO-2) continue;
    let near=false; for (let dy=-1;dy<=1;dy++) for (let dx=-1;dx<=1;dx++){ const t=map[y+dy]&&map[y+dy][x+dx]; if (t && TINFO[t] && TINFO[t].prop) near=true; }
    if (!near) cand.push([x,y,da]); }
  cand.sort((a,b)=>a[2]-b[2]); const got=[];
  for (const c of cand){ if (got.length>=3) break; if (got.some(g=>d(c[0],c[1],g)<3)) continue; got.push(c); map[c[1]][c[0]]='ville'; own[c[1]][c[0]]=null; } }
missionCfg = (old => function(id){ const cfg=old(id); if (['F2','F3','F5'].includes(id)){ const f=cfg.mapFix; cfg.mapFix=(m,o,W,H)=>{ if (f) f(m,o,W,H); malvekCities(m,o,W,H); }; } return cfg; })(missionCfg);

// --- Deux mondes, une faille : la Faille dévore 2 cases tous les 3 tours (marquées un tour avant) ---
startTurn = (old => function(side){
  if (G && G.obj && G.obj.machine2 && !G.over){
    if (side==='O'){
      if (G.day%3===0 && G.devMarks && G.devMarks.length){            // 3e tour : elle mange
        for (const [x,y] of G.devMarks){ const u=unitAt(x,y); if (u && !u.machine){ logMsg(`La Faille engloutit ${U(u).n}.`, u.side); fxPush(x,y,'boom'); G.units=G.units.filter(o=>o!==u); }
          G.map[y][x]='vide'; G.own[y][x]=null; }
        G.devMarks=[]; terrainDirty=true; }
      if (G.day%3===2){                                               // 2e tour : elle choisit
        const m=G.units.find(u=>u.machine), mk=[];
        const still=G.units.filter(u=>!u.machine && G.map[u.y][u.x]!=='qg' && u.sx===u.x && u.sy===u.y && !(m && u.x===m.x && u.y===m.y)).sort(()=>Math.random()-.5);
        for (const u of still){ if (mk.length>=2) break; mk.push([u.x,u.y]); }
        if (mk.length<2){ const bord=[]; for (let y=0;y<G.H;y++) for (let x=0;x<G.W;x++){ if (['vide','faille'].includes(G.map[y][x]) || G.map[y][x]==='qg') continue;
            if (m && x===m.x && y===m.y) continue; if (mk.some(p=>p[0]===x&&p[1]===y) || unitAt(x,y)) continue;
            if ([[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>inMap(x+dx,y+dy)&&['vide','faille'].includes(G.map[y+dy][x+dx]))) bord.push([x,y]); }
          bord.sort(()=>Math.random()-.5); while (mk.length<2 && bord.length) mk.push(bord.pop()); }
        G.devMarks=mk; if (mk.length) logMsg('La Faille gronde… deux cases clignotent en noir : elles seront englouties au prochain tour.', 'O'); }
    }
    for (const u of G.units) if (u.side===side){ u.sx=u.x; u.sy=u.y; }   // position au début de son tour
  }
  return old(side); })(startTurn);

// tutoriels de campagne : une simple information, un clic sur la bulle passe à la suite
$('itut').addEventListener('click', ()=>{ if (!IT.k || FORCED.includes(IT.k) || !ITUT[IT.k]) return;
  IT.i++; IT.tick=0; if (IT.i>=ITUT[IT.k].length) itEnd(); else itShow(); });
$('itut').style.cursor='pointer';

// ======================= IA : un pouvoir n'est lancé que s'il sert vraiment ce tour-ci =======================
aiPowerChoice = function(side){
  if (G.power[side]) return null;
  const lvlAI = (G.mods && G.mods.ai) || 'officier';
  if (lvlAI==='recrue' && Math.random()<.4) return null;          // en Recrue, l'IA rate parfois le bon moment
  const mine=G.units.filter(u=>u.side===side), V=visibleSet(side);
  const enemies=G.units.filter(u=>u.side!==side && V.has(u.x+','+u.y));
  const g0=genOf(side), g=(TRAITRE[g0]||g0);
  const att=attacksNow(side), hurt=n=>mine.filter(u=>u.hp<=n).length;
  const myHq=hqOf(side);
  const urgent = (myHq && enemies.some(e=>dist(e.x,e.y,myHq[0],myHq[1])<=3)) || mine.length<=3;
  const lacking = mine.length < Math.max(5, enemies.length);
  const mach = mine.filter(isMachine), cav = mine.filter(u=>['ecl','choc'].includes(U(u).fam));
  const cavAtt = cav.filter(u=>G.units.some(o=>o.side!==side && V.has(o.x+','+o.y) && dist(u.x,u.y,o.x,o.y)<=U(u).mv+1)).length;
  const useful=(lvl)=>{ const th=(lvl==='g'?3:2) - (urgent?1:0);
    switch (g.replace(/E$/,'') + (g==='pipE'?'E':'')){
      case 'varenko': case 'kessler': return att>=th;
      case 'serena': return mach.filter(u=>u.hp<=80).length>=th;
      case 'veyne': return lvl==='g' ? enemies.length>=3 : mine.filter(u=>enemies.some(e=>U(e).rng[1]>1 && dist(e.x,e.y,u.x,u.y)<=U(e).rng[1]+U(e).mv)).length>=th;
      case 'pip': return lacking && nearHQSpots(side, lvl==='g'?2:1).length>=(lvl==='g'?2:1);
      case 'pipE': return lvl==='p' ? ((G.nCapt&&G.nCapt[side])||0)>=3 : att>=th;
      case 'brune': return hurt(80)>=th;
      case 'corwin': case 'corwinO': return lvl==='p' ? att>=th : enemies.some(e=>U(e).cost>=6000) && att>=1;
      case 'odran': return !!G.fog && (lvl==='g' ? enemies.length>=2 : enemies.length<3);
      case 'tobias': return lvl==='g' ? !!G.lastKilled[side] : hurt(60)>=1;
      case 'gaspard': return cavAtt>=th;
      case 'malvek': { const P=malvekPick(side,lvl); return !!P && P.s - (lvl==='g'?2:0) > 1.5; }
      default: return att>=th; } };
  if (canPower(side,'g')) return useful('g') ? 'g' : null;     // jauge pleine : on garde pour le grand
  if (canPower(side,'p') && G.meter[side] < G.gmax[side]*.75 && useful('p')) return 'p';
  return null; };

// ---------- 1.12.4 : bouton « Recommencer » en mission ----------
const NO_RESTART = ['LAB','ATL'];   // missions à une seule tentative
const canRestart = () => !!(G && !G.over && CAMP && C && C.cur && !REPLAY && !NO_RESTART.includes(C.cur) && !/^P\d/.test(C.cur) && !(typeof isLib==='function' && isLib(C.cur)));
$('brestart').onclick=()=>{ if (!canRestart() || st.busy || G.turn!=='O') return;
  const id=C.cur;
  choose('Recommencer la mission ?', 'La partie en cours sera effacée. Ça ne compte pas comme une défaite.', [
    ['Recommencer', ()=>{ G.over=true; hideMenu(); st.sel=null; st.mode='idle'; st.busy=false; startMission(id); }],
    ['Annuler', ()=>{}]]); };
refresh = (old => function(...a){ const r=old.apply(this,a); try{ $('brestart').style.display = canRestart() ? '' : 'none'; }catch(e){} return r; })(refresh);

// ---------- 1.12.4 : mode « Toutes les missions » (campagne finie au moins une fois) ----------
openReplay = function(){
  const box=$('rpList'); box.innerHTML='';
  const all=[]; for (const s of ROUTE){ if (typeof s!=='string'){ all.push(...s); continue; } if (s[0]!=='#') all.push(s); }
  for (const extra of ['M10bis','M20bis']) if (MIS[extra] && !all.includes(extra)){ const i=all.indexOf(extra.replace('bis','')); all.splice(i+1,0,extra); }
  let arc=0;
  for (const id of all){ if (!MIS[id] || /^F/.test(id)) continue;
    if (MIS[id][1]!==arc){ arc=MIS[id][1]; const h=document.createElement('div'); h.className='small'; h.style.cssText='margin:8px 0 4px;opacity:.8'; h.textContent=ARC_NOM[arc]; box.appendChild(h); }
    const b=document.createElement('button'); b.textContent=`${C.done.includes(id)?'✓ ':''}${id} — ${MIS[id][0]}`; b.style.cssText='display:block;width:100%;text-align:left;margin-bottom:4px';
    b.onclick=()=>{ hide('mreplay'); REPLAY=true; startMission(id); }; box.appendChild(b); }
  show('mreplay');
};
$('hqReplay').onclick=()=>{ hide('mhq'); openReplay(); };
{ const _o=openHQ; openHQ=function(){ _o(); $('hqReplay').textContent='Toutes les missions'; }; }
