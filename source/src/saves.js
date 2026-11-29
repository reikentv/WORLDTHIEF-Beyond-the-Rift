"use strict";
// ======================= SAUVEGARDES : 5 emplacements, auto à chaque tour, export / import =======================
let SLOT = 1;
const slotKey = n => 'wt_campagne_'+n;
// ancienne sauvegarde unique → emplacement 1
try{ const old=localStorage.getItem('wt_campagne'); if (old) localStorage.setItem('wt_secours_ancienne', old); if (old && !localStorage.getItem(slotKey(1))){ localStorage.setItem(slotKey(1),old); } if (old) localStorage.removeItem('wt_campagne'); }catch(e){}
saveC = function(){ if (!C) return; C.slot=SLOT; try{ localStorage.setItem(slotKey(SLOT), JSON.stringify(C)); }catch(e){} };
loadC = function(n){ n=n||SLOT; try{ const s=localStorage.getItem(slotKey(n)); if (s){ C=JSON.parse(s); SLOT=n; return C; } }catch(e){} return null; };
function slotInfo(n){ try{ const s=localStorage.getItem(slotKey(n)); if (!s) return null; const c=JSON.parse(s);
  const st=ROUTE[c.step]; const arc=c.step<9?1:c.step<20?2:3;
  return {c, txt: c.finished?`Campagne terminée — ${FIN_NOM[(c.ending||{}).F]||''}`:`${ARC_NOM[arc]} · ${c.cur?MIS[c.cur][0]+(c.mid?' (en cours)':''):Array.isArray(st)?'carte de campagne':typeof st==='string'&&MIS[st]?MIS[st][0]:'état-major'}`, diff:DIFF[c.diff].n, t:c.t}; }catch(e){ return null; } }
// sauvegarde automatique au début de chaque tour d'Ostral (partie en cours)
function autoSaveTurn(){ if (!CAMP || !C || !G || G.over || G.turn!=='O') return; C.mid=JSON.stringify(G); C.t=Date.now(); saveC(); }
function resumeMid(){
  let g=null; try{ g=JSON.parse(C.mid); }catch(e){} if (!g){ C.mid=null; return startMission(C.cur); } G=g; for (const s of ['O','A']) if (GEN[G.gen[s]]&&GEN[G.gen[s]].none) G.gmax[s]=Infinity;
  CAMP=true; screen(null); hide('mhq'); hide('mtitle'); hide('mslots');
  sidePanels(); terrainDirty=true; layout(); st.sel=null; st.mode='idle'; st.busy=false; $('log').innerHTML='';
  $('imgO').src=portrait(G.gen.O); $('imgA').src=portrait(G.gen.A); refresh.wasFull=false; refresh(); banner(MIS[C.cur][0],'O');
  { const g=barkGen(G.turn); playMusic(g&&TRACKS[g]?g:G.turn==='O'?'ostral':'aldaria'); } if (G.turn==='A') setTimeout(aiTurn,700);
}
// écran des emplacements
function openSlots(mode){ // mode : 'charger' ou 'nouvelle'
  const box=$('slList'); box.innerHTML=''; $('slT').textContent = mode==='nouvelle'?'Nouvelle campagne — choisis un emplacement':'Charger une campagne';
  for (let n=1;n<=5;n++){ const inf=slotInfo(n); const row=document.createElement('div'); row.className='card'; row.style.cssText='display:flex;gap:8px;align-items:center';
    row.innerHTML=`<b style="width:26px">${n}</b><div style="flex:1">${inf?inf.txt+'<div class="small">'+inf.diff+(inf.t?' · '+new Date(inf.t).toLocaleString('fr-FR'):'')+'</div>':'<span class="m">Vide</span>'}</div>`;
    const bt=(l,f,dis)=>{ const b=document.createElement('button'); b.textContent=l; b.onclick=f; if (dis) b.disabled=true; row.appendChild(b); };
    if (mode==='nouvelle') bt(inf?'Écraser':'Choisir',()=>{ if (inf && !confirm(`Écraser l'emplacement ${n} ?`)) return; SLOT=n; hide('mslots'); show('mdiff'); });
    else { bt('Charger',()=>{ if (!loadC(n)) return; hide('mslots'); if (C.finished) { openHQ(); return; } if (C.cur && C.mid) resumeMid(); else if (C.cur) startMission(C.cur); else advance(); }, !inf);
      bt('Exporter',()=>exportSlot(n), !inf); bt('Importer',()=>importSlot(n));
      bt('Effacer',()=>{ if (confirm(`Effacer l'emplacement ${n} ?`)){ localStorage.removeItem(slotKey(n)); openSlots(mode); } }, !inf); }
    box.appendChild(row); }
  show('mslots');
}
function exportSlot(n){ const s=localStorage.getItem(slotKey(n)); if (!s) return;
  const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([s],{type:'application/json'})); a.download=`WORLDTHIEF_sauvegarde_${n}.json`; a.click(); }
function importSlot(n){ const inp=document.createElement('input'); inp.type='file'; inp.accept='.json,application/json';
  inp.onchange=()=>{ const f=inp.files[0]; if (!f) return; const r=new FileReader();
    r.onload=()=>{ try{ const c=JSON.parse(r.result); if (!c || c.v!==1 || !c.loy) throw 0; localStorage.setItem(slotKey(n), JSON.stringify(c)); openSlots('charger'); }catch(e){ alert("Ce fichier n'est pas une sauvegarde de WORLDTHIEF."); } };
    r.readAsText(f); }; inp.click(); }
$('slBack').onclick=()=>{ hide('mslots'); openTitle(); };
// titre : Continuer = la dernière partie ; Charger = les 5 emplacements
const _openTitle2 = openTitle;
openTitle = function(){ _openTitle2(); let last=null, lt=-1;
  for (let n=1;n<=5;n++){ const i=slotInfo(n); if (i && !i.c.finished && (i.t||0)>=lt){ lt=i.t||0; last=n; } }
  $('tCont').style.display=''; $('tCont').disabled=!last; $('tCont').title=last?'':'Aucune campagne en cours'; $('tCont').dataset.slot=last||''; };
$('tCont').onclick=()=>{ const n=+$('tCont').dataset.slot; if (!n || !loadC(n)) return; hide('mtitle'); if (C.cur && C.mid) resumeMid(); else if (C.cur) startMission(C.cur); else advance(); };
$('tLoad').onclick=()=>{ hide('mtitle'); openSlots('charger'); };
$('tNew').onclick=()=>{ hide('mtitle'); openSlots('nouvelle'); };

// ---------- rejouer une mission réussie (après avoir fini le jeu une fois) ----------
let REPLAY=false;
function openReplay(){
  const box=$('rpList'); box.innerHTML='';
  for (const id of C.done){ if (/^F/.test(id)||id==='M8'||id==='M18') continue; const b=document.createElement('button'); b.textContent=`${id} — ${MIS[id][0]}`; b.style.cssText='display:block;width:100%;text-align:left;margin-bottom:4px';
    b.onclick=()=>{ hide('mreplay'); REPLAY=true; startMission(id); }; box.appendChild(b); }
  show('mreplay');
}
$('rpClose').onclick=()=>hide('mreplay');
$('hqReplay').onclick=()=>{ hide('mhq'); openReplay(); };
const _openHQ = openHQ;
openHQ = function(){ _openHQ(); $('hqReplay').style.display = (archives().fins||[]).length ? '' : 'none'; };
