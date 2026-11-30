"use strict";
// ======================= PROLOGUE « Le monde qui s'éteint » : 4 missions linéaires dans Ostral =======================
const inPrologue = () => C && C.pro!=null && C.pro<4;
// mission à jouer maintenant (le prologue passe avant la route de la campagne)
function nodeNow(){ if (inPrologue()) return 'P'+(C.pro+1); return stepAt(C.step); }
const PRO_CP = {cp_defile:[28,6], cp_pont:[25,8], cp_champs:[19,6], cp_ville:[10,5], cp_crevasses:[5,7]};
// --- mission gagnée : pas de loyauté, pas de révélation, la mission suivante du prologue ---
const _missionWon = missionWon;
missionWon = async function(id){
  if (!/^P\d/.test(id)){ if (id!=='M8' && C.f.m8Left>0) C.f.m8Left--; return _missionWon(id); }
  C.done.push(id); C.cur=null; C.mid=null; C.pro=Math.max(C.pro||0, +id[1]); saveC();
  await playScene(id,'apres');
  if (id==='P4'){ await playScene('PRO_FIN'); C.f.proFini=true; }
  saveC(); advance();
};
// --- nouvelle campagne : scène d'ouverture, ou prologue passé (après une première campagne terminée) ---
document.querySelectorAll('#mdiff [data-d]').forEach(b=>b.onclick=async()=>{ hide('mdiff');
  if (C && C.diffChange){ C.diff=b.dataset.d; C.diffChange=false; saveC(); openHQ(); return; }
  newCampaign(b.dataset.d); saveC();
  if ((archivesReal().fins||[]).length){ let skip=false;
    await choose('Le prologue', 'Tu as déjà terminé une campagne. Rejouer le prologue « Le monde qui s\'éteint », ou commencer directement l\'invasion ?',[
      ['Jouer le prologue',()=>{ skip=false; }],['Passer le prologue',()=>{ skip=true; }]],'malvek');
    if (skip){ C.pro=4; C.f.proPasse=true; saveC(); await playScene('PRO_FIN'); return advance(); } }
  playMusic('prologue', true); await playScene('PRO_INTRO'); advance(); });
// --- tutoriels : ceux de M0 passent dans la 1re mission du prologue ---
const _mt2 = missionTutos;
missionTutos = async function(id){
  if (id==='P1'){ await tuto('bases'); itStart('intro'); openTable(true); return; }
  if (id==='M0') return; // M0 est maintenant une bataille normale
  return _mt2(id); };
// --- marche vers la Faille (P4) : un dialogue par étape, déclenché par la première unité qui l'atteint ---
async function marchCheck(){
  if (!G || G.over || !G.obj.march || !CAMP) return;
  G.cpDone=G.cpDone||{};
  for (const k in PRO_CP){ if (G.cpDone[k]) continue; const [x,y]=PRO_CP[k];
    if (G.units.some(u=>u.side==='O' && dist(u.x,u.y,x,y)<=1)){ G.cpDone[k]=true; st.busy=true; await playLines(SCENES.P4[k]); st.busy=false; refresh(); break; } }
  checkWin();
}
// les dialogues de passage attendent que l'unité ait fini son action
const _finishUnitP = finishUnit;
finishUnit = function(u){ _finishUnitP(u); if (G && G.obj.march) marchCheck(); };
const _waitUnitP = waitUnit;
waitUnit = function(){ _waitUnitP(); if (G && G.obj.march) marchCheck(); };
// traverser la Faille : l'unité (et ses passagers) passe de l'autre côté ; la mission est gagnée quand tout le monde est passé
async function crossFaille(u){
  hideMenu(); const n=1+(u.cargo||[]).length; G.units=G.units.filter(z=>z!==u); G.passed=(G.passed||0)+n;
  logMsg(`${U(u).n}${n>1?` et ${n-1} passager${n>2?'s':''}`:''} traverse${n>1?'nt':''} la Faille.`,'O'); sfx('capture');
  st.sel=null; st.mode='idle'; st.R=null; st.pending=null; refresh();
  if (!G.units.some(z=>z.side==='O')){ st.busy=true; await playLines(SCENES.P4.dernier||[]); st.busy=false; }
  checkWin(); }
// les cases d'étape clignotent doucement
const _cm3=computeMarks; computeMarks=function(){ _cm3(); if (!G || !G.obj || !G.obj.march || (st.frame>>5)%2) return;
  G.cpDone=G.cpDone||{}; for (const k in PRO_CP) if (!G.cpDone[k]){ const [x,y]=PRO_CP[k]; st.marks.push([x+','+y,'rgba(240,200,80,.35)']); break; }
  for (let y=0;y<G.H;y++) for (let x=0;x<G.W;x++) if (G.map[y][x]==='faille') st.marks.push([x+','+y,'rgba(200,140,255,.25)']); };
// texte d'objectif
const _objText = typeof objText==='function' ? objText : null;
if (_objText) objText = function(){ if (G && G.obj && G.obj.march) return 'Rejoindre la Faille, à l\'ouest. Aucun ennemi en vue.'; if (G && G.obj && G.obj.escort==='expe') return `Escorter l'expédition Moll jusqu'au poste : ${G.escortIn}/2 chariots arrivés (2 perdus = défaite).`; return _objText(); };
// les émeutiers : des gens d'Ostral, pas des soldats d'Aldaria

// --- tutoriel interactif en 12 étapes (1re mission du prologue) : les émeutiers ne bougent pas avant l'étape 8 ---
ITUT.intro=[
  {w:'kessler',e:'joie',t:"Clique sur une de tes unités, ou attrape-la avec la souris.",done:()=>!!st.sel},
  {w:'kessler',e:'determination',t:"Choisis une case bleue. Le trait te montre le chemin.",done:()=>G.units.some(u=>u.side==='O'&&(u.mvUsed||0)>0)},
  {w:'kessler',e:'neutre',t:"Dans le menu, « Terminer » finit son action pour ce tour.",done:()=>G.units.some(u=>u.side==='O'&&u.done)},
  {w:'kessler',e:'determination',t:"Chaque unité a des points de mouvement (PM). Déplace une autre unité d'une seule case, puis choisis « Attendre » : elle garde ses PM restants.",done:()=>{ const u=G.units.find(u=>u.side==='O'&&!u.done&&(u.mvUsed||0)>0&&st.mode==='idle'); if (u) IT.wu=u.id; return !!u; }},
  {w:'kessler',e:'joie',t:"Reprends-la : elle peut encore avancer avec ce qui lui reste. Puis « Terminer ».",tiles:()=>G.units.filter(u=>u.id===IT.wu).map(u=>[u.x,u.y]),units:1,done:()=>{ const u=G.units.find(u=>u.id===IT.wu); return !u||u.done; }},
  {w:'kessler',e:'moqueur',t:"Survole un émeutier : en rouge, ce qu'il peut atteindre.",done:()=>{ const h=st.hover, u=h&&unitAt(h.x,h.y); return !!(u&&u.side==='A'); }},
  {w:'kessler',e:'neutre',t:"Survole une montagne : en bas, la barre explique chaque case, bonus et malus. Seule l'infanterie y grimpe : +1 vision, +1 portée, mais −1 PM pour redescendre.",tiles:()=>{ const o=[]; for (let y=0;y<G.H;y++) for (let x=0;x<G.W;x++) if (G.map[y][x]==='montagne'&&!unitAt(x,y)) o.push([x,y]); return o; },done:()=>{ const h=st.hover; return !!(h&&inMap(h.x,h.y)&&G.map[h.y][h.x]==='montagne'); }},
  {w:'kessler',e:'determination',t:"Amène une infanterie sur un bâtiment qui n'est pas à nous, puis « Capturer ».",tiles:()=>{ const o=[]; for (let y=0;y<G.H;y++) for (let x=0;x<G.W;x++) if (TINFO[G.map[y][x]].prop && G.own[y][x]!=='O') o.push([x,y]); return o; },done:()=>Object.values(G.capt).some(c=>{ const u=G.units.find(z=>z.id===c.id); return u&&u.side==='O'; })||(G.nCapt&&G.nCapt.O>0)},
  {w:'kessler',e:'joie',t:"Clique sur ta Caserne libre pour produire une unité. Tes fonds sont sous mon portrait.",tiles:()=>{ const o=[]; for (let y=0;y<G.H;y++) for (let x=0;x<G.W;x++) if (BUILDS[G.map[y][x]] && G.own[y][x]==='O') o.push([x,y]); return o; },done:()=>G.units.filter(u=>u.side==='O').length>IT.nO},
  {w:'kessler',e:'colere',t:"Attaque un émeutier : glisse ton unité dessus, ou choisis « Attaquer ».",tiles:()=>G.units.filter(u=>u.side==='A').map(u=>[u.x,u.y]),done:()=>G.units.some(u=>u.side==='O'&&u.atkN>0)||(G.stats&&G.stats.O>0)},
  {w:'kessler',e:'neutre',t:"Termine ton tour : bouton « Fin du tour » ou barre Espace. Les émeutiers vont réagir.",el:'bend',done:()=>G.day>=2},
  {w:'kessler',e:'joie',t:"Une capture prend deux tours : garde ton infanterie dessus. Ensuite, reprends les deux greniers ou disperse la foule.",done:()=>IT.tick>25||(G.nCapt&&G.nCapt.O>0)}];
const _itStart=itStart; itStart=function(k){ if (k==='intro' && G) IT.nO=G.units.filter(u=>u.side==='O').length; _itStart(k); };
const _itShow=itShow; itShow=function(){ if (IT.k==='intro' && IT.i===8 && G) IT.nO=G.units.filter(u=>u.side==='O').length; _itShow(); };
// pendant le tutoriel, les émeutiers attendent l'étape 8
const _aiTurn=aiTurn; aiTurn=async function(){ if (IT.k==='intro' && IT.i<10 && G && G.turn==='A'){ st.busy=false; endTurn(); afterTurnStart(); return; } return _aiTurn(); };
// --- anciennes sauvegardes : le prologue est considéré comme fait ---
const _upg=upgradeSave; upgradeSave=function(c){ _upg(c); if (c.pro==null) c.pro=4; return c; };

// les émeutiers ont leurs propres unités (noms et fiches d'archives à part)
const _addUnitE = addUnit;
addUnit = function(key, side, x, y, hp){ if (G && G.gen && G.gen.A==='emeutiers' && side==='A' && UNITS[key+'E']) key=key+'E'; return _addUnitE(key, side, x, y, hp); };
// musique du prologue : elle remplace les thèmes des généraux pendant les 4 missions
const _pmP = playMusic;
playMusic = function(name, force){ if (name!=='menu' && name!=='prologue' && typeof CAMP!=='undefined' && CAMP && C && C.cur && /^P\d/.test(C.cur)) name='prologue'; return _pmP(name, force); };
