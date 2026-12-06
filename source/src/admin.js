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
  const on=(v,n)=>n+(v?' : activé ✓':'');
  const end=w=>{ hide('mcheat'); G.why=null; endGame(w,'wipe'); };
  const list=()=>[
    [G.fog?'Retirer le brouillard':'Brouillard retiré ✓',()=>{ G.fog=false; terrainDirty=true; }],
    ['+2 000 Noyaux',()=>{ G.funds.O+=2000; }],
    [on(G.cheatKill,'Tuer en un coup'),()=>{ G.cheatKill=!G.cheatKill; }],
    [on(G.cheatInv,'Unités invincibles'),()=>{ G.cheatInv=!G.cheatInv; }],
    ['Jauge de pouvoir pleine',()=>{ G.meter.O=G.gmax.O; }],
    ['Rejouer toutes mes unités',()=>{ for (const u of G.units) if (u.side==='O'){ u.done=false; u.mvUsed=0; u.atkN=0; u.panne=false; } }],
    [on(G.cheatSeeA,"Voir la jauge de l'ennemi"),()=>{ G.cheatSeeA=!G.cheatSeeA; }],
    [on(G.cheatPassive,'IA passive'),()=>{ G.cheatPassive=!G.cheatPassive; }],
    ['Poser une unité…',()=>placeMenu()],
    ['Changer la saison…',()=>seasonMenu()],
    ...(CAMP && C ? [['Régler la loyauté…',()=>loyMenu()],['Sauter à une mission…',()=>jumpMenu()]] : []),
    ...(C && (C.done||[]).some(k=>MIS[k]&&MAPS[mapFor(k)]) ? [['Rejouer une mission terminée…',()=>replayMenu()]] : []),
    ['Victoire immédiate',()=>end('O')],
    ['Défaite immédiate',()=>end('A')]];
  const fill=()=>{ const L=$('cheatL'); L.innerHTML=''; for (const [n,f] of list()){ const x=document.createElement('button'); x.textContent=n; x.onclick=()=>{ f(); sfx('clic'); if (G) refresh(); if ($('mcheat').classList.contains('on') && !$('cheatL').dataset.sub) fill(); }; L.appendChild(x); } };
  const sub=(html,ok)=>{ const L=$('cheatL'); L.dataset.sub=1; L.innerHTML=html+'<div style="display:flex;gap:6px;justify-content:flex-end"><button id="chBack">Retour</button><button id="chOk">Valider</button></div>';
    $('chBack').onclick=()=>{ delete L.dataset.sub; fill(); }; $('chOk').onclick=()=>{ ok(); delete L.dataset.sub; if (G) refresh(); fill(); }; };
  const sel=(id,opts)=>`<select id="${id}" style="width:100%">${opts.map(([v,n])=>`<option value="${v}">${n}</option>`).join('')}</select>`;
  function placeMenu(){ sub(sel('chSide',[['O','Ostral'],['A','Aldaria']])+sel('chUnit',Object.keys(UNITS).filter(k=>!UNITS[k].emeutier).map(k=>[k,UNITS[k].side+' — '+UNITS[k].n+' (palier '+UNITS[k].pal+')']))+'<p class="small" style="margin:4px 0">Puis clique sur une case libre de la carte.</p>',
    ()=>{ const k=$('chUnit').value, side=$('chSide').value; const key=side+k.slice(1); G.cheatPlace={key:UNITS[key]?key:k, side}; hide('mcheat'); }); }
  function seasonMenu(){ sub(sel('chSea',[['printemps','Printemps'],['ete','Été'],['automne','Automne'],['hiver','Hiver']]),()=>{ G.season=$('chSea').value; terrainDirty=true; }); setTimeout(()=>{ if ($('chSea')) $('chSea').value=G.season; }); }
  function loyMenu(){ sub(OGENS.filter(g=>C.loy[g]!=null).map(g=>`<label style="display:flex;justify-content:space-between;gap:8px">${NOMS[g]||g}<input type="number" min="0" max="100" id="chL_${g}" value="${C.loy[g]}" style="width:70px"></label>`).join(''),
    ()=>{ for (const g of OGENS) if ($('chL_'+g)) C.loy[g]=Math.max(0,Math.min(100,+$('chL_'+g).value||0)); saveC(); }); }
  function replayMenu(){ sub(sel('chRep',C.done.filter(k=>MIS[k]&&MAPS[mapFor(k)]).map(k=>[k,MIS[k][0]+' ('+k+')']))+'<p class="small" style="margin:4px 0">Hors campagne : la loyauté, les choix et la progression ne changent pas.</p>',
    ()=>{ const id=$('chRep').value; hide('mcheat'); if (G) G.over=true; if (C) C.cur=null; REPLAY=true; startMission(id); }); }
  function jumpMenu(){ sub(sel('chMis',Object.keys(MIS).filter(k=>MAPS[MIS[k][4]]).map(k=>[k,k+' — '+MIS[k][0]])),()=>{ const id=$('chMis').value; hide('mcheat'); G.over=true; CAMP=true; C.cur=null; startMission(id); }); }
  // pose d'unité : le prochain clic sur une case libre
  cv.addEventListener('click', e=>{ if (!G || !G.cheatPlace) return; e.stopImmediatePropagation(); const t=tileFromEvent(e);
    if (inMap(t.x,t.y) && !unitAt(t.x,t.y)){ const u=addUnit(G.cheatPlace.key, G.cheatPlace.side, t.x, t.y); if (u) u.done=G.cheatPlace.side==='O'?false:true; }
    G.cheatPlace=null; refresh(); }, true);
  // IA passive : l'ennemi passe son tour
  const _ait=aiTurn; aiTurn=async function(){ if (G && G.cheatPassive && G.turn==='A'){ st.busy=false; endTurn(); afterTurnStart(); return; } return _ait(); };
  // jauge ennemie visible
  setInterval(()=>{ const h=document.querySelector('#pA .hidden'); if (!h || !G) return;
    h.textContent = G.cheatSeeA ? `jauge ${Math.round(100*(G.power.A?1:G.meter.A/G.gmax.A))} %` : 'jauge ???'; }, 400);
  b.onclick=()=>{ if (!G || G.over) return; delete $('cheatL').dataset.sub; fill(); show('mcheat'); };
  setInterval(()=>{ b.style.display = OPT.admin && G && !G.over ? '' : 'none'; }, 500); })();
