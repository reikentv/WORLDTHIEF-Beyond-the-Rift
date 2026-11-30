"use strict";
// ======================= MUSIQUES : noms, thèmes de fin, playlist du menu =======================
Object.assign(TRACKS, {
 prologue:{bpm:58, lead:[76,0,72,0,71,0,69,0, 76,0,72,0,71,0,0,0, 76,0,72,0,0,0,0,0, 76,0,0,0,0,0,0,0], bass:[45,45,41,41,43,43,40,40], wave:'triangle', drum:0},
 fin_F1:{bpm:92, lead:[60,0,64,0,67,0,72,0, 71,0,67,0,64,0,67,0, 69,0,72,0,76,0,74,72, 71,0,67,0,72,0,0,0], bass:[36,36,40,40,43,43,36,36], wave:'square', drum:1},
 fin_F2:{bpm:72, lead:[64,0,0,67,0,0,69,0, 67,0,64,0,62,0,0,0, 60,0,0,64,0,0,67,0, 65,0,64,0,62,0,60,0], bass:[36,36,41,41,43,43,36,36], wave:'triangle', drum:0},
 fin_F3:{bpm:96, lead:[62,0,62,0,65,0,0,64, 62,0,0,0,58,0,0,0, 62,0,62,0,67,0,0,65, 64,0,62,0,61,0,0,0], bass:[38,38,34,34,36,36,33,33], wave:'sawtooth', drum:1},
 fin_F4:{bpm:64, lead:[69,0,0,0,68,0,0,0, 64,0,0,0,0,0,0,0, 65,0,0,0,64,0,0,0, 60,0,0,0,0,0,0,0], bass:[45,45,44,44,41,41,40,40], wave:'sine', drum:0},
 fin_F5:{bpm:84, lead:[67,0,71,0,74,0,79,0, 78,0,74,0,71,0,74,0, 76,0,79,0,83,0,81,79, 78,0,74,0,79,0,0,0], bass:[43,43,47,47,50,50,43,43], wave:'triangle', drum:0},
});
const MNAME = {menu:'Avant la bataille', ostral:"Hégémonie d'Ostral", aldaria:"Royaumes d'Aldaria", tension:'Dernier rempart', malvek:'Sous l\'écran',
  varenko:'Ordre de fer', kessler:"Rouleau d'acier", serena:'Engrenages', veyne:'Ce que l\'on tait', corwin:'Au plus offrant', pip:'Le nom de mon père', pipE:'Mon propre nom',
  brune:'La tournée du soir', odran:'Les fils de lumière', tobias:"L'enclume", gaspard:'Panache',
  prologue:'Le monde qui s\'éteint', fin_F1:'Le drapeau sur Aldaria', fin_F2:'La table sans fenêtres', fin_F3:'Le câble coupé', fin_F4:'De l\'autre côté', fin_F5:'La Sève partagée'};
const GEN_THEMES=['varenko','kessler','serena','veyne','pip','pipE','corwin','brune','odran','tobias','gaspard'];
// --- popup du titre ---
function musicPopup(k){ let p=$('mpop'); if (!p){ p=document.createElement('div'); p.id='mpop'; document.body.appendChild(p); }
  p.innerHTML=`<span>♪ En écoute</span><b>${MNAME[k]||k}</b>`; p.className='on'; clearTimeout(p._t); p._t=setTimeout(()=>p.className='',2500); }
// --- playlist : thèmes déjà débloqués, aléatoire sans répétition, ~1 min 30 par morceau avec fondu ---
const PL={on:false, queue:[], cur:null, timer:null, first:null};
function playlistPool(){ const A=archivesReal(); const heard=A.musique||[]; const fins=(A.fins||[]).map(f=>'fin_'+f.split('|')[0]);
  const pool=['menu','ostral','aldaria', ...['prologue',...GEN_THEMES].filter(k=>heard.includes(k)), ...[...new Set(fins)]];
  if (OPT.admin) return Object.keys(TRACKS).filter(k=>k!=='tension'&&k!=='malvek'||heard.includes(k));
  return [...new Set(pool)]; }
function plNext(){
  if (!PL.queue.length){ const p=playlistPool().filter(k=>k!==PL.cur); for (let i=p.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [p[i],p[j]]=[p[j],p[i]]; } PL.queue=p; }
  let k = PL.first || PL.queue.shift(); if (PL.first){ PL.queue=PL.queue.filter(x=>x!==PL.first); PL.first=null; }
  PL.cur=k; fadeTo(k);
  clearTimeout(PL.timer); PL.timer=setTimeout(()=>{ if (PL.on) plNext(); }, 90000);
}
function fadeTo(k){
  const go=()=>{ _playMusicRaw(k,true); musicPopup(k); if (AU.ctx){ const g=AU.music.gain, t=AU.ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(0,t); g.linearRampToValueAtTime(OPT.vm*.35,t+1.5); } };
  if (AU.ctx && AU.cur){ const g=AU.music.gain, t=AU.ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value,t); g.linearRampToValueAtTime(0,t+1.5); setTimeout(go,1500); }
  else go();
}
const _playMusicRaw = playMusic; // version qui archive le morceau (lot 7)
playMusic = function(name, force){
  if (name==='menu'){ if (PL.on && !force) return; PL.on=true; plNext(); return; }
  PL.on=false; clearTimeout(PL.timer);
  if (AU.ctx){ const g=AU.music.gain, t=AU.ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(OPT.vm*.35,t); }
  _playMusicRaw(name, force);
};
// thème de fin pendant l'épilogue, puis premier morceau joué au retour au menu
const _showEnding = showEnding;
showEnding = async function(){ const e=C.ending||computeEnding(); playMusic('fin_'+e.F, true); PL.first='fin_'+e.F; return _showEnding(); };
