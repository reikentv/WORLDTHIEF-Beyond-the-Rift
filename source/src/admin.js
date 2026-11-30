"use strict";
// ======================= MODE ADMIN (bêta) : tout est débloqué tant que l'option est cochée =======================
// rien n'est écrit dans les archives : décocher l'option remet le jeu dans son état réel
archives = function(){ const a=archivesReal(); if (!OPT.admin) return a;
  const all=Object.assign({}, a);
  all.revs=Object.keys(REV); all.persos=Object.keys(PERSOS); all.unites=Object.keys(UNITS); all.cartes=Object.keys(MAPS);
  all.musique=Object.keys(TRACKS); all.fins=[]; for (const F in ALL_VARIANTS) for (const v of ALL_VARIANTS[F]) all.fins.push(F+'|'+v);
  return all; };
// case à cocher dans les Options
(()=>{ const l=document.createElement('label'); l.style.cssText='display:block;margin-top:10px';
  l.innerHTML='<input type="checkbox" id="oadmin"> Mode Admin <span class="small">(bêta : débloque escarmouche, cartes et archives)</span>';
  const t=$('otuto').parentElement; t.parentElement.insertBefore(l, t.nextSibling); })();
const _bopt=$('bopt').onclick; $('bopt').onclick=()=>{ _bopt(); $('oadmin').checked=!!OPT.admin; };
$('tOpt').onclick=()=>$('bopt').onclick();
const _ookay=$('ookay').onclick; $('ookay').onclick=()=>{ OPT.admin=$('oadmin').checked; _ookay(); if ($('mtitle').classList.contains('on')) openTitle(); };

// --- codes de triche (mode Admin, en partie) ---
(()=>{ const b=document.createElement('button'); b.id='bcheat'; b.textContent='Triche'; b.style.display='none';
  $('bopt').parentElement.insertBefore(b,$('bopt'));
  const m=document.createElement('div'); m.className='modal'; m.id='mcheat'; m.style.zIndex=26;
  m.innerHTML='<div class="box" style="width:340px"><h2>Codes de triche</h2><div id="cheatL" style="display:flex;flex-direction:column;gap:6px"></div><p style="text-align:right;margin:10px 0 0"><button id="cheatX">Fermer</button></p></div>';
  document.body.appendChild(m); $('cheatX').onclick=()=>hide('mcheat');
  const list=()=>[
    [G.fog?'Retirer le brouillard':'Brouillard retiré ✓',()=>{ G.fog=false; terrainDirty=true; }],
    ['+2 000 Noyaux',()=>{ G.funds.O+=2000; }],
    [G.cheatKill?'Tuer en un coup : activé ✓':'Tuer en un coup',()=>{ G.cheatKill=!G.cheatKill; }]];
  const fill=()=>{ const L=$('cheatL'); L.innerHTML=''; for (const [n,f] of list()){ const x=document.createElement('button'); x.textContent=n; x.onclick=()=>{ f(); sfx('clic'); refresh(); fill(); }; L.appendChild(x); } };
  b.onclick=()=>{ if (!G || G.over) return; fill(); show('mcheat'); };
  setInterval(()=>{ b.style.display = OPT.admin && G && !G.over ? '' : 'none'; }, 500); })();
