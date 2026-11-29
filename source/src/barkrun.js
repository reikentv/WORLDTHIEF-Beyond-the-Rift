"use strict";
// ======================= RÉPLIQUES EN JEU : moteur =======================
// Règles du doc : 6 échanges max par mission, 1 par tour, 2 tours d'écart (la priorité 1 passe outre l'écart), émotion tirée avec la réplique.
function barkGen(side){
  const g=G.gen[side]; if (!g || GEN[g]&&GEN[g].none) return null;
  if (g==='pipT') return 'pipE';
  if (g==='corwinO') return 'corwin';
  return TRAITRE[g] && TRAITRE[g]!=='pipE' ? TRAITRE[g] : g;
}
function barkInit(){ G.bark={n:0,lastTurn:-9,contact:{O:false,A:false},dernier:{O:false,A:false},lead:null,rival:false}; }
function turnIndex(){ return G.day*2+(G.turn==='A'?1:0); }
function bark(side, trig){
  if (!G || G.over || !G.bark) return false;
  const g=barkGen(side); if (!g || !BARKS[g] || !BARKS[g][trig]) return false;
  const gr=G.gen[side]; if ((trig==='repris'||trig==='panne') && (gr==='corwinO' || TRAITRE[gr])) return false; // camp changé : répliques hors contexte
  const B=G.bark, ti=turnIndex(), prio=BARK_PRIO[trig]||3;
  if (B.n>=6) return false;
  if (B.lastTurn===ti) return false;
  if (prio>1 && ti-B.lastTurn<4) return false; // 2 tours d'écart (un tour = Ostral + Aldaria)
  B.n++; B.lastTurn=ti;
  const [e,t]=BARKS[g][trig][Math.random()<.5?0:1];
  showBark(side, g, e, t); return true;
}
function showBark(side, g, e, t){
  const b=$('bark'); if (!b) return;
  b.querySelector('img').src=pimg(g==='pipE'?'pip':g,e);
  b.querySelector('.who').textContent=NOMS[g]||GEN[g]&&GEN[g].n||g; b.querySelector('.who').className='who '+(side==='O'?'ost':'ald');
  b.querySelector('.txt').textContent='« '+t+' »';
  b.className='on '+((side==='O')===ORIGHT?'o':'a')+(side==='O'?' ost':' ald')+(['colere','surprise','peur'].includes(e)?' shake':'');
  clearTimeout(b._t); b._t=setTimeout(()=>b.className='', 5000);
}
// ---------- détection des déclencheurs ----------
const enemyOf = s => s==='O'?'A':'O';
function barkTurnStart(side){
  if (!G.bark) barkInit();
  // rivaux : début du tour 3
  if (side==='O' && G.day===3 && !G.bark.rival){ G.bark.rival=true; const ex=rivalExchange(); if (ex){ G.bark.n++; G.bark.lastTurn=turnIndex(); return playLines(ex.map(([w,e,t])=>({w,e,t}))); } }
  const hq=hqOf(side); if (hq && G.units.some(u=>u.side!==side && dist(u.x,u.y,hq[0],hq[1])<=2)) bark(side,'qg');
  barkContact(side); barkLead();
}
function barkContact(side){
  if (!G.fog || G.bark.contact[side]) return; const V=visibleSet(side);
  if (G.units.some(u=>u.side!==side && V.has(u.x+','+u.y))){ G.bark.contact[side]=true; bark(side,'contact'); }
}
function armyValue(s){ return G.units.filter(u=>u.side===s && !u.convoy && !u.msg && !u.machine && !u.escort).reduce((a,u)=>a+U(u).cost*u.hp/100,0); }
function barkLead(){
  const o=armyValue('O'), a=armyValue('A'); const lead = o>a*1.15?'O':a>o*1.15?'A':G.bark.lead;
  if (G.bark.lead && lead && lead!==G.bark.lead) bark(lead,'bascule');
  G.bark.lead=lead;
}
function barkAfterAttack(res){
  if (!res || !G.bark) return;
  for (const [u,killed] of [[res.att,res.kill2],[res.def,res.kill1]]){
    if (killed){ const d=U(u); if (['choc','air','nav','art'].includes(d.fam) || d.cost>=7000) bark(u.side,'perteValeur'); }
    else if (u && G.units.includes(u) && disp(u.hp)===1) bark(u.side,'unPV'); }
  for (const s of ['O','A']){ const n=G.units.filter(u=>u.side===s && !u.convoy && !u.msg && !u.machine && !u.escort).length;
    if (n===1 && !G.bark.dernier[s]){ G.bark.dernier[s]=true; bark(enemyOf(s),'dernier'); } }
  barkLead();
}
function barkCapture(u,k,c,prev){
  if (!G.bark) return; const [x,y]=k.split(',').map(Number);
  if (G.map[y][x]==='qg' && c.left===10 && G.own[y][x] && G.own[y][x]!==u.side) bark(G.own[y][x],'capture');
  if (c.left<=0 && prev && prev!==u.side){ // bâtiment repris : Ostral se plaint de la perte, Aldaria se réjouit du retour
    if (u.side==='A') bark(Math.random()<.5?'A':'O','repris'); }
}
function barkProduce(side, d){ if (G.bark && ['choc','air'].includes(d.fam)) bark(side,'prodLourd'); }
function barkPower(side){ if (G.bark) bark(enemyOf(side),'pouvoirAdv'); }
function barkPanne(){ if (G.bark) bark(Math.random()<.5?'O':'A','panne'); }
// échange entre rivaux selon l'arc
function rivalExchange(){
  const go=G.gen.O==='corwinO'?'corwin':G.gen.O, ga=barkGen('A');
  const arc = (typeof CAMP!=='undefined' && CAMP && C && C.cur && MIS[C.cur]) ? Math.min(3,MIS[C.cur][1]) : G.pal.O;
  const r=RIVALS.find(r=>(r.a===go&&r.b===ga)); if (!r) return null;
  return r.arcs[arc-1];
}
