"use strict";
// ======================= SAUVEGARDES RENFORCÉES : validation, copie de secours, alerte si l'écriture échoue =======================
function toast(msg, bad){ let t=$('toast'); if (!t){ t=document.createElement('div'); t.id='toast'; document.body.appendChild(t); }
  t.textContent=msg; t.className='on'+(bad?' bad':''); clearTimeout(t._t); t._t=setTimeout(()=>t.className='', bad?6000:2500); }
// une sauvegarde est-elle cohérente ? renvoie la raison du refus, ou null
function checkSave(c){
  if (!c || typeof c!=='object') return 'fichier illisible';
  if (c.v!==1) return 'version de sauvegarde inconnue';
  if (!DIFF[c.diff]) return 'difficulté inconnue';
  if (!Number.isInteger(c.step) || c.step<0 || c.step>=ROUTE.length) return 'étape de campagne invalide';
  if (!Array.isArray(c.done) || c.done.some(id=>!MIS[id])) return 'liste de missions invalide';
  if (!c.loy || typeof c.loy!=='object' || Object.values(c.loy).some(v=>typeof v!=='number' || !isFinite(v))) return 'loyautés invalides';
  if (!c.st || typeof c.st!=='object') return 'états des généraux manquants';
  if (!c.resp || typeof c.resp!=='object') return 'respect des Aldariens manquant';
  if (!c.f || typeof c.f!=='object') return 'drapeaux de campagne manquants';
  if (c.cur && !MIS[c.cur]) return 'mission en cours inconnue';
  if (c.mid){ try{ const g=JSON.parse(c.mid); if (!g || !Array.isArray(g.units) || !Array.isArray(g.map) || !g.gen) return 'partie en cours abîmée'; }catch(e){ return 'partie en cours abîmée'; } }
  return null;
}
// complète les champs ajoutés depuis (anciennes sauvegardes)
function upgradeSave(c){ c.revs=c.revs||[]; c.newRevs=c.newRevs||[]; c.seen=c.seen||{}; c.last=c.last||{}; c.chosen=c.chosen||{}; c.resist=c.resist||0; c.brut=c.brut||0; if (c.captiveSince==null) c.captiveSince=0; return c; }
function writeKey(k, v){ try{ localStorage.setItem(k, v); return true; }catch(e){ toast("La sauvegarde n'a pas pu être écrite (espace du navigateur plein ?). Exporte ta campagne depuis « Charger » pour ne rien perdre.", true); return false; } }
function backupSlot(n){ const s=localStorage.getItem(slotKey(n)); if (s) writeKey('wt_secours_'+n, s); }
saveC = function(){ if (!C) return; C.slot=SLOT; writeKey(slotKey(SLOT), JSON.stringify(C)); };
loadC = function(n){ n=n||SLOT; let s=null; try{ s=localStorage.getItem(slotKey(n)); }catch(e){}
  if (!s) return null; let c=null; try{ c=JSON.parse(s); }catch(e){}
  const why=checkSave(c);
  if (why){ const b=localStorage.getItem('wt_secours_'+n); let cb=null; try{ cb=b&&JSON.parse(b); }catch(e){}
    if (cb && !checkSave(cb)){ toast(`Emplacement ${n} abîmé (${why}) : la copie de secours a été chargée.`, true); C=upgradeSave(cb); SLOT=n; return C; }
    toast(`Emplacement ${n} illisible : ${why}.`, true); return null; }
  writeKey('wt_secours_'+n, s); C=upgradeSave(c); SLOT=n; return C; }; // une sauvegarde saine sert de copie de secours
// avant d'écraser un emplacement (nouvelle campagne ou import) : copie de secours
const _openSlots=openSlots;
openSlots = function(mode){ _openSlots(mode);
  [...$('slList').children].forEach((row,i)=>{ const n=i+1; const bs=[...row.querySelectorAll('button')];
    const ow=bs.find(b=>b.textContent==='Écraser'); if (ow){ const f=ow.onclick; ow.onclick=()=>{ backupSlot(n); f(); }; }
    const imp=bs.find(b=>b.textContent==='Importer'); if (imp) imp.onclick=()=>importSlot2(n); }); };
function importSlot2(n){ const inp=document.createElement('input'); inp.type='file'; inp.accept='.json,application/json';
  inp.onchange=()=>{ const f=inp.files[0]; if (!f) return; const r=new FileReader();
    r.onload=()=>{ let c=null; try{ c=JSON.parse(r.result); }catch(e){} const why=checkSave(c);
      if (why){ alert("Ce fichier n'est pas une sauvegarde valide de WORLDTHIEF : "+why+'.'); return; }
      backupSlot(n); if (writeKey(slotKey(n), JSON.stringify(upgradeSave(c)))){ toast('Sauvegarde importée dans l\'emplacement '+n+'.'); openSlots('charger'); } };
    r.readAsText(f); }; inp.click(); }
// la migration de l'ancienne sauvegarde unique garde aussi une copie
try{ const old=localStorage.getItem('wt_campagne'); if (old){ writeKey('wt_secours_ancienne', old); } }catch(e){}
