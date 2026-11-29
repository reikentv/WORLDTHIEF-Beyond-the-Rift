"use strict";
// ======================= ÉCRANS VICTOIRE / DÉFAITE, QUITTER, LIBÉRATIONS (2 essais) =======================
function showResult(win, sub){
  return new Promise(res=>{
    const b=$('mres'); b.className='on '+(win?'win':'lose');
    b.querySelector('.ttl').textContent = win?'VICTOIRE':'DÉFAITE';
    const g=G&&G.gen?G.gen.O:'varenko'; b.querySelector('.emb img').src=portrait(g, win?'joie':'tristesse');
    b.querySelector('.sub').textContent=sub||'';
    b.querySelectorAll('.ember').forEach(e=>e.remove());
    for (let i=0;i<26;i++){ const e=document.createElement('i'); e.className='ember'; e.style.left=(Math.random()*100)+'%'; e.style.top=(50+Math.random()*45)+'%'; e.style.animationDelay=(Math.random()*3)+'s'; b.appendChild(e); }
    let ok=false; const t0=Date.now();
    const done=e=>{ if (Date.now()-t0<700) return; if (ok) return; ok=true; b.className=''; document.removeEventListener('keydown',kd); b.onclick=null; res(); };
    const kd=e=>{ if (e.key===' '||e.key==='Enter'||e.key==='Escape'){ e.preventDefault(); done(); } };
    b.onclick=done; document.addEventListener('keydown',kd);
  });
}
// --- libérations : 2 essais ---
const isLib = id => /^M(10|20)$/.test(id) && C && C.captive && C.st[C.captive]==='captif';
const libLeft = id => 2 - ((C.f.libTries||{})[id]||0);
async function libIntro(id){
  if (!isLib(id)) return;
  const g=C.captive, n=libLeft(id);
  await playLines([narr(`Mission de libération : ${n===2?'tu as 2 essais':'c\'est ton dernier essai'}.`),
    narr(`Si cette mission est perdue ${n===2?'deux fois':'encore une fois'}, ${NOMS[g]} se sentira abandonné${['serena','varenko'].includes(g)?'e':''} et passera à l'ennemi.`),
    narr('Attention : quitter la mission compte comme une défaite.')]);
}
// renvoie true si le captif vient de trahir (plus d'essai)
async function libDefeat(id){
  if (!isLib(id)) return false;
  C.f.libTries=C.f.libTries||{}; C.f.libTries[id]=(C.f.libTries[id]||0)+1; saveC();
  if (libLeft(id)>0){ await playLines([narr(`Il te reste un essai pour libérer ${NOMS[C.captive]}.`)]); return false; }
  const g=C.captive; C.st[g]='traitre'; C.captive=null; saveC();
  await playLines([say(g==='pip'?'pip':g,'Personne n\'est venu. Personne.','colere'), narr(`${NOMS[g]} passe à l'ennemi.`)]);
  return true;
}
// --- quitter = défaite, après confirmation ---
$('bquit').onclick=()=>{ if (!G || G.over || st.busy) return;
  let t='Si tu quittes, la partie est perdue.';
  if (CAMP && C && isLib(C.cur)){ const n=libLeft(C.cur)-1; t+= n>0 ? ` Il te restera un essai pour libérer ${NOMS[C.captive]}.` : ` C'est ton dernier essai : ${NOMS[C.captive]} passera à l'ennemi.`; }
  $('mqX').textContent=t; show('mquit'); };
$('mqNo').onclick=()=>hide('mquit');
$('mqYes').onclick=()=>{ hide('mquit'); st.sel=null; st.mode='idle'; hideMenu(); st.busy=false; endGame('A','abandon'); };
// naufrage : on le montre clairement
function onWreck(t, saved, lost){ if (lost.length && U(t).naval) banner(`Le navire coule : ${lost.length} unité${lost.length>1?'s':''} perdue${lost.length>1?'s':''}`, t.side); }
