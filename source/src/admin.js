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
