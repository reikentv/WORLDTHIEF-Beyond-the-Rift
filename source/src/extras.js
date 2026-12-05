"use strict";
// ======================= LOT 7 : escarmouche, archives, tactile, options =======================
const TEST_BUILD = /test/.test(VERSION);
function stat(k,n=1){ const a=archivesReal(); a.stats=a.stats||{}; a.stats[k]=(a.stats[k]||0)+n; try{ localStorage.setItem('wt_archives',JSON.stringify(a)); }catch(e){} }
const skirmishOpen = () => TEST_BUILD || OPT.admin || (archives().fins||[]).length>0;

// ---------- écran titre ----------
const _openTitle = openTitle;
openTitle = function(){ _openTitle();
  $('tSkirm').disabled = !skirmishOpen();
  $('tLock').textContent = skirmishOpen() ? (TEST_BUILD?'Build de test : escarmouche débloquée d\'office.':'') : "L'escarmouche se débloque en terminant la campagne.";
};
$('tSkirm').onclick=()=>{ if (!skirmishOpen()) return; hide('mtitle'); CAMP=false; openSetup(); };
$('tArch').onclick=()=>{ openArchives('revs'); };
$('arClose').onclick=()=>hide('march');
$('ofull').onclick=()=>{ try{ if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); }catch(e){} };

// ---------- escarmouche : réglages validés ----------
const _openSetup = openSetup;
openSetup = function(){ _openSetup();
  const played = archives().cartes||[];
  const maps = Object.keys(MAPS).filter(k=>TEST_BUILD||OPT.admin||played.includes(k)).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));
  $('smap').innerHTML = maps.map(k=>`<option value="${k}">${k} — ${MAPS[k].name}</option>`).join('');
  $('sgo').innerHTML = ['varenko','kessler','serena','veyne','pip','pipE','corwinO'].map(k=>`<option value="${k}">${GEN[k].n}</option>`).join('');
  $('sga').innerHTML = ['brune','corwin','odran','tobias','gaspard'].map(k=>`<option value="${k}">${GEN[k].n}</option>`).join('');
  const f=[1000,2000,3000,4000,5000,6000,8000,10000].map(v=>`<option value="${v}">${fmt(v)}</option>`).join('');
  $('sfo').innerHTML=f; $('sfa').innerHTML=f; $('sfo').value=6000; $('sfa').value=3000;
  const pal=()=>{ $('sfo').value=FUNDS[$('spo').value][0]; $('sfa').value=FUNDS[$('spa').value][1]; };
  $('spo').onchange=pal; $('spa').onchange=pal;
  $('sgo').onchange();
};
$('bstart').onclick=()=>{
  const map=$('smap').value, palO=+$('spo').value, palA=+$('spa').value, d=DIFF[$('sdiff').value], F=FORCES[map]||FORCES.M1;
  const army = (side,pal)=>F[side].filter(([f])=>UNITS[`${side}-${f}-${pal}`]);
  newGame({map, season:$('sseason').value, fog:$('sfog').checked, genO:$('sgo').value, genA:$('sga').value, palO, palA,
    fundsO:+$('sfo').value, fundsA:+$('sfa').value, armyO:army('O',palO), armyA:army('A',palA), mods:{ai:$('sdiff').value, dmgO:d.dmg, incA:d.inc, gaugeA:d.g}});
  hide('msetup'); sidePanels(); terrainDirty=true; layout(); st.sel=null; st.mode='idle'; $('log').innerHTML='';
  $('imgO').src=portrait(G.gen.O); $('imgA').src=portrait(G.gen.A); refresh.wasFull=false;
  startTurn('O'); afterTurnStart();
};

// ---------- archives ----------
const AR_TABS = [['revs','Révélations'],['fins','Fins'],['epis','Épilogues'],['perso','Personnages'],['uO',"Unités d'Ostral"],['uA',"Unités d'Aldaria"],['uE','Émeutiers'],['musique','Musiques'],['stats','Statistiques']];
const ALL_VARIANTS = {F1:['Victoire au goût de cendre','Le monde des loups','Triomphe glacé'],F2:['Paix sincère','Paix armée','La paix des vieux'],F3:['Une nouvelle tyrannie','La main tendue','Le conseil des généraux'],F4:['Exil','Le silence','Les derniers fidèles'],F5:["L'aube commune",'Le prix',"L'équilibre"]};
const EMOS = ['neutre','colere','joie','moqueur','doute','surprise','tristesse','determination','peur'];
const PERSOS = {varenko:'Maréchale d\'Ostral. Commande l\'invasion.',kessler:'Général des blindés. Charge d\'abord, réfléchit ensuite.',serena:'Ingénieure en chef. Ses relevés ne mentent pas.',veyne:'Chef du renseignement. Il voit ce que les autres ratent.',pip:'Fils d\'un riche patron d\'Ostral. Veut prouver qu\'il vaut quelque chose.',corwin:'Mercenaire. Se bat pour qui paie.',brune:'Aubergiste et cheffe de village. Défend les siens.',odran:'Moine aveugle. Lit le ciel au toucher.',tobias:'Forgeron de génie. Copie et améliore.',gaspard:'Chevalier de Montclair. Le panache avant tout.',ilmara:'Reine-Mère d\'Aldaria.',malvek:'Archonte d\'Ostral. Ne montre jamais rien.'};
function openArchives(tab){
  const A=archives(); $('arTabs').innerHTML='';
  for (const [k,n] of AR_TABS){ const b=document.createElement('button'); b.textContent=n; if (k===tab) b.className='on'; b.onclick=()=>openArchives(k); $('arTabs').appendChild(b); }
  let h='';
  if (tab==='revs') for (const r of Object.keys(REV)){ const got=(A.revs||[]).includes(r); h+= got?`<div class="card"><b>${REV[r][0]}</b> <span class="small">· ${REV[r][1]}</span><p style="margin:4px 0;font-style:italic">${REV[r][2]}</p></div>`:`<div class="card sil"><b>???</b></div>`; }
  if (tab==='fins') for (const F in ALL_VARIANTS){ const anyF=ALL_VARIANTS[F].some(v=>(A.fins||[]).includes(F+'|'+v)); h+=`<h3>${anyF?FIN_NOM[F]:'???'}</h3><div style="display:flex;gap:8px;flex-wrap:wrap">`; for (const v of ALL_VARIANTS[F]){ const got=(A.fins||[]).includes(F+'|'+v); h+=`<div class="card${got?'':' sil'}" style="flex:1">${got?'<b>'+v+'</b><div class="small">'+(EPI_VAR[v]||'')+'</div>':'<b>???</b>'}</div>`; } h+='</div>'; }
  if (tab==='epis'){ const E=A.epis||{}; if (!Object.keys(E).length) h='<p class="m">Aucun épilogue vu.</p>'; for (const k in E) h+=`<div class="card"><b>${k.replace('|',' — ')}</b>${E[k].map(t=>'<p style="margin:4px 0">'+t+'</p>').join('')}</div>`; }
  if (tab==='perso') for (const k in PERSOS){ const got=(A.persos||[]).includes(k);
    if (!got){ h+=`<div class="card sil" style="display:flex;gap:14px;align-items:center"><div style="width:110px;height:110px;border-radius:10px;background:#000"></div><b>???</b></div>`; continue; }
    const g=GEN[k], side=AGENS.includes(k)||k==='ilmara'||k==='alderic'||k==='cendrecuve'?'ald':'ost';
    h+=`<div class="card" style="display:flex;gap:14px;align-items:flex-start"><img src="${pimg(k)}" style="width:110px;height:110px;object-fit:cover;object-position:top;border-radius:10px">
      <div><h3 style="margin:0 0 2px">${GEN[k]?GEN[k].n:(k==='ilmara'?'Reine-Mère Ilmara':k==='alderic'?'Messire Aldéric Vauclair':k==='cendrecuve'?'Maître Ambroise Cendrecuve':'Archonte Malvek')}</h3><div class="${side}" style="margin-bottom:6px">${side==='ost'?'Ostral':'Aldaria'} · ${ROLES[k]} (${AGES[k]?AGES[k]+' ans':'âge inconnu'})</div>
      <p style="margin:0 0 6px">${PERSOS[k]}</p>${g&&g.passif?'<p style="margin:0 0 4px"><b>Passif :</b> '+g.passif+'</p>':''}${g&&g.p&&!g.none?'<p style="margin:0 0 4px"><b>Petit pouvoir — '+g.p.n+' :</b> '+g.p.d+'</p><p style="margin:0"><b>Grand pouvoir — '+g.g.n+' :</b> '+g.g.d+'</p>':''}</div></div>`; }
  if (/^u[OAE]$/.test(tab)){ const fac=tab[1]; h='<div class="ag" style="grid-template-columns:repeat(auto-fill,minmax(220px,1fr))">'; for (const k in UNITS){ const d=UNITS[k]; if (fac==='E' ? !d.emeutier : (d.emeutier || d.side!==fac)) continue; if (!(A.unites||[]).includes(k)){ h+=`<div class="card sil" style="display:flex;gap:8px;align-items:center"><div style="width:48px;height:48px;background:#000"></div><b>???</b></div>`; continue; } const c=spr(d.emeutier?SPRITE_OF.O[d.fam]:SPRITE_OF[d.side][d.fam],d.emeutier?'GRIS':d.side,false,d.pal); h+=`<div class="card" style="display:flex;gap:8px;align-items:center"><img src="${c.toDataURL()}" style="width:48px;image-rendering:pixelated;background:#5a9a3e"><div><b class="${d.emeutier?'':d.side==='O'?'ost':'ald'}">${d.n}${d.emeutier?' <span class="small">(émeutiers)</span>':''}</b><div class="small">${FAMN[d.fam]} · palier ${d.pal} · ${money(d.cost,d.side)} · dépl. ${d.mv} · vision ${d.vis}${d.rng[1]?' · portée '+(d.rng[0]===d.rng[1]?d.rng[0]:d.rng.join('–')):''}</div></div></div>`; } h+='</div>'; }
  if (tab==='musique'){ const heard=A.musique||[]; const finsG=(A.fins||[]).map(f=>'fin_'+f.split('|')[0]); for (const k in TRACKS){ const got=heard.includes(k)||finsG.includes(k)||OPT.admin; h+=`<div class="card${got?'':' sil'}">${got?`<button onclick="playMusic('${k}',true)">▶</button> <b>${MNAME[k]||k}</b>`:'<b>???</b>'}</div>`; } h+=`<button onclick="playMusic('menu',true)">Revenir à la playlist du menu</button>`; }
  if (tab==='stats'){ const S=A.stats||{}; const L={missions:'Missions gagnées',defaites:'Missions perdues',campagnes:'Campagnes terminées',detruites:'Unités ennemies détruites',perdues:'Unités perdues',pouvoirs:'Pouvoirs utilisés',escarmouches:'Escarmouches gagnées'}; for (const k in L) h+=`<div class="card">${L[k]} : <b>${S[k]||0}</b></div>`; h+=`<div class="card">${(A.revs||[]).length?'Révélations':'???'} découvertes : <b>${(A.revs||[]).length} / ${Object.keys(REV).length}</b></div><div class="card">Fins vues : <b>${(A.fins||[]).length} / 15</b></div>`; }
  $('arBody').innerHTML=h; show('march');
}
// pistes entendues
const _playMusic = playMusic;
playMusic = function(name, force){ if (name) archiveAdd('musique', name); _playMusic(name, force); };

// ---------- tactile ----------
let TOUCH=false, lpTimer=null, lastTap=null;
cv.addEventListener('pointerdown', e=>{ if (e.pointerType!=='touch') return;
  if (!TOUCH){ TOUCH=true; document.body.classList.add('touch'); }
  const t=tileFromEvent(e); clearTimeout(lpTimer);
  lpTimer=setTimeout(()=>{ st.hover=t; updateInfo(); lastTap={long:true}; }, 550); });
cv.addEventListener('pointerup', ()=>clearTimeout(lpTimer));
cv.addEventListener('pointermove', e=>{ if (e.pointerType==='touch') clearTimeout(lpTimer); });
// en tactile : 1er toucher = aperçu (déplacement ou prévision), 2e toucher sur la même case = confirmation
cv.addEventListener('click', e=>{
  if (!TOUCH) return; if (lastTap && lastTap.long){ lastTap=null; e.stopImmediatePropagation(); return; }
  const t=tileFromEvent(e), key=t.x+','+t.y;
  const needs2 = (st.mode==='move' && st.R && st.R[key] && st.R[key].end && !(st.sel&&st.sel.x===t.x&&st.sel.y===t.y)) || (st.mode==='target' && unitAt(t.x,t.y) && unitAt(t.x,t.y).side!=='O');
  if (needs2 && (!lastTap || lastTap.key!==key)){ lastTap={key}; st.hover=t; updateInfo(); e.stopImmediatePropagation(); return; }
  lastTap=null;
}, true);
setInterval(()=>{ $('bcancel').classList.toggle('on', TOUCH && !!G && (st.mode!=='idle')); }, 200);
$('bcancel').onclick=()=>cancel();
// fin du tour avec confirmation en tactile
const _bend=$('bend').onclick;
$('bend').onclick=()=>{ if (TOUCH && !$('bend').dataset.sure){ $('bend').dataset.sure=1; $('bend').textContent='Confirmer la fin du tour ?'; setTimeout(()=>{ delete $('bend').dataset.sure; $('bend').textContent='Fin du tour (Espace)'; },2500); return; }
  delete $('bend').dataset.sure; $('bend').textContent='Fin du tour (Espace)'; requestEndTurn(); };
// zoom (molette / pincer) et déplacement de la vue (clic molette / deux doigts)
const wrap=$('mapwrap'); let pinch=null, panS=null;
function zoom(d){ if (!G) return; VIEW.scale=Math.max(1,Math.min(8,VIEW.scale+d)); cv.width=G.W*T*VIEW.scale; cv.height=G.H*T*VIEW.scale; cv.style.width=cv.width+'px'; cv.style.height=cv.height+'px'; wrap.style.justifyContent=cv.width>wrap.clientWidth?'flex-start':'center'; wrap.style.alignItems=cv.height>wrap.clientHeight?'flex-start':'center'; }
wrap.addEventListener('wheel', e=>{ e.preventDefault(); zoom(e.deltaY<0?1:-1); }, {passive:false});
wrap.addEventListener('mousedown', e=>{ if (e.button===1){ e.preventDefault(); panS={x:e.clientX,y:e.clientY,sl:wrap.scrollLeft,st:wrap.scrollTop}; } });
window.addEventListener('mousemove', e=>{ if (panS){ wrap.scrollLeft=panS.sl-(e.clientX-panS.x); wrap.scrollTop=panS.st-(e.clientY-panS.y); } });
window.addEventListener('mouseup', ()=>panS=null);
wrap.addEventListener('touchstart', e=>{ if (e.touches.length===2){ const [a,b]=e.touches; pinch={d:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY),x:(a.clientX+b.clientX)/2,y:(a.clientY+b.clientY)/2,sl:wrap.scrollLeft,st:wrap.scrollTop}; } }, {passive:true});
wrap.addEventListener('touchmove', e=>{ if (pinch && e.touches.length===2){ e.preventDefault(); const [a,b]=e.touches; const d=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
  if (d/pinch.d>1.25){ zoom(1); pinch.d=d; } else if (d/pinch.d<.8){ zoom(-1); pinch.d=d; }
  wrap.scrollLeft=pinch.sl-((a.clientX+b.clientX)/2-pinch.x); wrap.scrollTop=pinch.st-((a.clientY+b.clientY)/2-pinch.y); } }, {passive:false});
wrap.addEventListener('touchend', e=>{ if (e.touches.length<2) pinch=null; });
// défilement par les bords de l'écran (souris)
let edge={x:0,y:0}; wrap.addEventListener('mousemove', e=>{ const r=wrap.getBoundingClientRect(), m=24; edge.x=e.clientX<r.left+m?-1:e.clientX>r.right-m?1:0; edge.y=e.clientY<r.top+m?-1:e.clientY>r.bottom-m?1:0; });
wrap.addEventListener('mouseleave', ()=>edge={x:0,y:0});
setInterval(()=>{ if (edge.x||edge.y){ wrap.scrollLeft+=edge.x*12; wrap.scrollTop+=edge.y*12; } }, 30);
$('bark').onclick=()=>{ $('bark').className=''; };

// ---------- déblocage des archives à la rencontre ----------
function seePerso(k){ if (!k) return; k={pipE:'pip',pipT:'pip',corwinO:'corwin',varenkoT:'varenko',kesslerT:'kessler',serenaT:'serena',veyneT:'veyne'}[k]||k; if (PERSOS[k]) archiveAdd('persos',k); }
const _playLines = playLines;
playLines = function(L){ (L||[]).forEach(l=>seePerso(l.w)); return _playLines(L); };
setInterval(()=>{ if (!G || G.over) return; seePerso(G.gen.O); seePerso(G.gen.A);
  const V=visibleSet('O'); const a=archivesReal(); const have=new Set(a.unites||[]); let ch=false;
  for (const u of G.units) if ((u.side==='O'||V.has(u.x+','+u.y)) && !have.has(U(u).key)){ have.add(U(u).key); ch=true; }
  if (ch){ a.unites=[...have]; try{ localStorage.setItem('wt_archives',JSON.stringify(a)); }catch(e){} } }, 1500);

{ const _nc=newCampaign; newCampaign=function(d){ resetTutos(); return _nc(d); }; }
(()=>{ const b=document.createElement('button'); b.textContent='Revoir les tutoriels'; b.style.cssText='margin-left:10px;font-size:12px;padding:2px 8px';
  b.onclick=e=>{ e.preventDefault(); resetTutos(); $('otuto').checked=true; b.textContent='Tutoriels remis à zéro ✓'; setTimeout(()=>b.textContent='Revoir les tutoriels',1800); };
  $('otuto').parentElement.appendChild(b); })();
