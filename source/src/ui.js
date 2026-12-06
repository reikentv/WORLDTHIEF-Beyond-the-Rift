"use strict";
// ======================= INTERFACE =======================
const $ = id => document.getElementById(id);
const show = id => $(id).classList.add('on'), hide = id => $(id).classList.remove('on');
const fmt = n => n.toLocaleString('fr-FR');
const OPT = {anim:'toutes', speed:'normale'};
try { Object.assign(OPT, JSON.parse(localStorage.getItem('wt_opts')||'{}')); } catch(e){}
const saveOpt = () => { try { localStorage.setItem('wt_opts', JSON.stringify(OPT)); } catch(e){} };
const sleep = ms => new Promise(r=>setTimeout(r, OPT.speed==='rapide'? ms*.45 : ms));
const portrait = (g,e='neutre') => { const s=PORTRAITS[(GEN[g].img||g)+'_'+e] || PORTRAITS[(GEN[g].img||g)+'_neutre']; return s?'data:image/webp;base64,'+s:'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='; };
const ARMIES = {

  M1:{O:[['inf',3],['ecl',1],['choc',1]], A:[['inf',4],['ecl',1],['art',1]]},
  M15A:{O:[['inf',6],['infl',2],['art',2]], A:[['inf',6],['infl',2],['choc',1],['art',1]]},
  M3A:{O:[['inf',3],['ecl',2],['nav',1]], A:[['inf',4],['ecl',2],['art',1],['nav',1]]},
  M19B:{O:[['inf',5],['infl',1],['choc',1],['aa',1]], A:[['inf',6],['infl',1],['choc',1],['art',1],['aa',1],['air',2]]},
  M11A:{O:[['inf',3],['infl',1],['ecl',2],['art',1],['nav',2]], A:[['inf',3],['infl',1],['ecl',2],['air',1],['nav',2]]}};
const FUNDS = {1:[6000,3000], 2:[5000,4000], 3:[4000,6000]};

const cv=$('cv'), ctx=cv.getContext('2d'), buf=document.createElement('canvas');
const st = {sel:null, mode:'idle', R:null, hover:null, pending:null, anim:null, frame:0, marks:[], buf, pick:null, unload:null, busy:false};

// ---------- mise en page ----------
function layout(){
  buf.width=G.W*T; buf.height=G.H*T;
  const wrap=$('mapwrap'); const aw=wrap.clientWidth-8, ah=wrap.clientHeight-8;
  let s=Math.floor(Math.min(aw/(G.W*T), ah/(G.H*T))); if (s<2) s=2; VIEW.scale=s;
  cv.width=G.W*T*s; cv.height=G.H*T*s; cv.style.width=cv.width+'px'; cv.style.height=cv.height+'px';
}
// plein écran ou fenêtre redimensionnée : on recalcule, on force le redessin du terrain
const relayout = () => { if (G){ try{ layout(); terrainDirty=true; }catch(e){ console.error(e); } } };
window.addEventListener('resize', relayout); document.addEventListener('fullscreenchange', ()=>setTimeout(relayout,50));
// boucle d'affichage incassable : une erreur de dessin ne doit jamais figer l'écran
function loop(){ requestAnimationFrame(loop); st.frame++; if (G){ try{ computeMarks(); drawFrame(ctx, st); placeBubble(); }catch(e){ if (!loop.err){ loop.err=1; console.error(e); } terrainDirty=true; } } }
function computeMarks(){
  const m=[]; const u=st.sel;
  if (u && st.mode==='move' && st.R){
    for (const k in st.R){ const r=st.R[k]; if (r.end) m.push([k, r.load?'rgba(240,200,80,.5)':'rgba(90,160,255,.45)']); }
    const hit={};
    // unités à distance (anti-aérien compris) : portée depuis leur position actuelle seulement
    if (U(u).rng[1]>1){ const [a,b]=rngAt(u,u.x,u.y); for (let y=0;y<G.H;y++) for (let x=0;x<G.W;x++){ const d=dist(x,y,u.x,u.y); if (d>=a&&d<=b) hit[x+','+y]=1; } }
    else if (U(u).rng[1]>0) for (const k in st.R){ const r=st.R[k]; if (!r.end) continue; const [ra,rb]=rngAt(u,r.x,r.y); for (let y=r.y-rb; y<=r.y+rb; y++) for (let x=r.x-rb; x<=r.x+rb; x++){ const d=dist(x,y,r.x,r.y); if (inMap(x,y)&&!st.R[x+','+y]&&d>=ra&&d<=rb) hit[x+','+y]=1; } }
    for (const k in hit) m.push([k,'rgba(255,60,60,.28)']);
  }
  if (u && st.mode==='target'){ for (const e of targetsFrom(u,u.x,u.y)) m.push([e.x+','+e.y,'rgba(255,60,60,.5)']); }
  if (st.mode==='unload' && st.unload) for (const [x,y] of unloadSpots(st.unload.t, st.unload.c||st.unload.t.cargo[0])) m.push([x+','+y,'rgba(240,200,80,.55)']);
  if (st.mode==='pick' && st.pick){
    const P=st.pick.P;
    if (P.zone && st.hover) for (let y=0;y<G.H;y++) for (let x=0;x<G.W;x++) if (dist(x,y,st.hover.x,st.hover.y)<=P.zone) m.push([x+','+y,'rgba(240,200,80,.3)']);
    for (const id of st.pick.chosen){ const o=G.units.find(z=>z.id===id); if (o) m.push([o.x+','+o.y,'rgba(240,200,80,.6)']); } }
  st.marks=m;
}
// ---------- panneau du bas ----------
function refresh(){
  if (!G) return;
  $('day').textContent=`Jour ${G.day} · ${SEASONN[G.season]}${G.fog?' · Brouillard':''}`;
  $('objl').innerHTML = objText();
  $('who').innerHTML = G.turn==='O' ? '<span class="ost">Ton tour</span>' : (G.gen.A==='malvek'?'<span class="ald">Tour de l\'Archonte…</span>':'<span class="ald">Tour d\'Aldaria…</span>');
  for (const s of ['O','A']){ const g=GEN[G.gen[s]], p=$('p'+s);
    p.querySelector('.nm').textContent=g.n; p.querySelector('.nm').title=g.passif?'Passif : '+g.passif:''; p.querySelector('.funds').textContent=money(G.funds[s], s==='A'&&['emeutiers','personne','malvek'].includes(G.gen.A)?'O':s);
    p.querySelector('.pal').textContent='Palier '+G.pal[s]+(G.power[s]?' · '+powDef(G.gen[s],G.power[s],s).n+' actif':''); }
  $('pA').querySelector('.hidden').style.visibility = $('imgA').style.visibility = GEN[G.gen.A].none?'hidden':'visible';
  // jauge du joueur visible, jauge ennemie cachée
  const m=$('meterO'); m.querySelector('i').style.width=(G.power.O?100:100*G.meter.O/G.gmax.O)+'%'; m.classList.toggle('full', canPower('O','g'));
  $('bp').disabled = !(G.turn==='O'&&!st.busy&&!G.over&&canPower('O','p')); $('bg').disabled = !(G.turn==='O'&&!st.busy&&!G.over&&canPower('O','g'));
  const go=GEN[G.gen.O], gp=powDef(G.gen.O,'p','O'), gg=powDef(G.gen.O,'g','O'); $('bp').textContent='Petit : '+gp.n; $('bg').textContent='Grand : '+gg.n; $('bp').title=gp.d; $('bg').title=gg.d;
  $('bend').disabled = G.turn!=='O'||st.busy||G.over;
  if (!refresh.wasFull && canPower('O','p')) sayFull(canPower('O','g')?go.full:null);
  refresh.wasFull = canPower('O','p') && !G.power.O;
  updateInfo();
}
function objText(){ const o=G.obj; const s=[];
  if (o.hold) s.push(`Tenir jusqu'à la fin du jour ${o.hold}`);
  if (o.evac) s.push(`${G.day<o.evac?'évacuation à partir du jour '+o.evac+' · ':''}évacués (${G.faille.length?'par la Faille':'par le bord ouest'}) : ${G.evac}${o.minEvac?' / '+o.minEvac+' minimum':''} · bâtiments détruits : ${G.burned}`);
  if (o.minBurn) s.push(`bâtiments brûlés : ${G.burned} / ${o.minBurn} minimum`);
  if (o.minEvac && G.map.some(r=>r.includes('entrepot'))) s.push("Priorité : brûler l'entrepôt d'armes (à l'ouest du lac)");
  if (o.minEvac && G.entBurned) s.push("Entrepôt d'armes brûlé ✓");
  if (o.prison) s.push(`Prendre la prison (ville marquée)`);
  if (o.convoy) s.push(`Convoi : ${G.convoyKilled} détruit(s) sur 2 · sortis : ${G.convoyOut}/2`);
  if (o.escort) s.push(`Réfugiés à l'abri : ${G.escortIn}/2 · perdus : ${G.escortLost}`);
  if (o.machine) s.push('Détruire la machine au cœur de la Faille');
  if (o.conf) s.push('Protéger les deux villes de la conférence');
  if (o.gate) s.push("Empêcher l'ennemi d'atteindre la Faille");
  if (o.p1) s.push('Ici, nos unités retrouvent le palier 1');
  if (o.msg) s.push(G.msgKilled?'Messager abattu ✓':'Objectif secondaire : abattre le messager');
  return s.length?'🎯 '+s.join(' · '):''; }
function sayFull(txt){ tuto('jauge'); if (!txt) return; const b=$('fullsay'); b.textContent='« '+txt+' »'; b.classList.add('on'); clearTimeout(b._t); b._t=setTimeout(()=>b.classList.remove('on'),3500); }
function onLog(){ const l=$('log'); if (!l||!G) return; l.innerHTML=G.log.slice(0,40).map(e=>`<div><span class="${e.side==='O'?'ost':'ald'}">■</span> ${e.s}</div>`).join(''); }
// effet de la saison sur une case
function seasonFx(t){ const S=G&&G.season, k=x=>`<span class="ko">${x}</span>`;
  if (S==='hiver'){
    if (t==='plaine'||t==='foret') return '❄ Hiver : '+k('+1 PM pour les unités au sol')+' (neige).';
    if (t==='montagne') return '❄ Hiver : y passer la nuit rend '+k('Enneigé')+' (−1 PM).';
    if (t==='riviere') return '❄ Hiver : rivière gelée · <span class="ok">l\'infanterie la traverse pour 1 PM</span> · '+k('les navires ne passent plus')+'.'; }
  if (S==='printemps' && t==='riviere') return '🌧 Printemps : crue · '+k('+1 PM pour l\'infanterie')+'.';
  if (S==='automne' && ['plaine','foret','marais'].includes(t)) return '🍂 Automne : boue · '+k('+1 PM pour les véhicules à roues et à chenilles')+'.';
  return ''; }
// effets de chaque case, bonus et malus (barre du bas)
const TEFF = {
  plaine:'Terrain ouvert : aucune protection particulière.',
  foret:'<span class="ok">+ Cache les unités dans le brouillard</span> (vues seulement au contact).',
  montagne:'Unités à pied seulement. <span class="ok">+1 vision · +1 portée</span> · <span class="ko">−1 PM au tour suivant</span> (il faut redescendre).',
  riviere:'<span class="ko">Aucune défense</span> · à gué pour l\'infanterie (2 PM, 1 pour l\'infanterie lourde) et les glisseurs ; bloque les autres véhicules.',
  route:'<span class="ok">Déplacement au plus vite</span> · <span class="ko">aucune défense</span>.', pont:'<span class="ok">Passage au-dessus de l\'eau</span> · <span class="ko">aucune défense</span>.',
  plage:'Point de débarquement des navires de transport · <span class="ko">aucune défense</span>.',
  marais:'<span class="ko">Ralentit fortement</span> les unités au sol.', ruines:'Reste d\'un bâtiment détruit : ne rapporte plus rien.',
  mer:'Navires et unités aériennes seulement.', lac:'Infranchissable, sauf pour les unités aériennes.',
  faille:'La Faille : lieu de passage entre les mondes.',
  qg:'<span class="ok">Répare 2 PV par tour</span> (gratuit) · <span class="ok">rapporte le double</span> · le perdre fait perdre la mission.',
  ville:'<span class="ok">Répare 2 PV par tour</span> aux unités au sol (gratuit).', caserne:'Produit l\'infanterie · <span class="ok">répare 2 PV par tour</span>.',
  usine:'Produit les véhicules · <span class="ok">répare 2 PV par tour</span>.', base:'Produit et répare les unités aériennes.',
  port:'Produit et répare les navires.', entrepot:'Entrepôt d\'armes : renforce Aldaria tant qu\'il n\'est pas brûlé.' };
function updateInfo(){
  const el=$('info'), h=st.hover; if (!h||!inMap(h.x,h.y)){ el.innerHTML=st.mode==='pick'?`<b>${st.pick.msg}</b>`:'<span class="m">Survole une case pour voir ses informations.</span>'; return; }
  const V=visibleSet('O'); const t=G.map[h.y][h.x], ti=TINFO[t]; let s='';
  if (st.mode==='pick') s+=`<b>${st.pick.msg}</b><br>`;
  const u=unitAt(h.x,h.y);
  if (u && (u.side==='O'||V.has(h.x+','+h.y))){ const d=U(u);
    s+=`<div class="t ${u.side==='O'?'ost':'ald'}">${d.n} <span class="m">(${FAMN[d.fam]}, palier ${d.pal})</span></div>`;
    s+=`<div>PV ${disp(u.hp)}/10 · Dépl. ${mvOf(u)} · ${d.rng[1]?(()=>{ const r=rngAt(u,u.x,u.y); return 'Portée '+(r[0]===r[1]?r[0]:r.join('–')); })():'Ne combat pas'} · Vision ${d.vis}</div>`;
    if (enneigee(u)) s+=`<div class="m">❄ <span class="ko">Enneigée</span> : −1 déplacement.</div>`;
    const tags=[]; if (d.cap) tags.push('capture'); if (d.trans) tags.push('transporte '+d.trans); if (d.rep) tags.push('répare '+d.rep+' PV'); if (d.copie) tags.push('copie (pannes)'); if (u.panne) tags.push('<b>en panne ce tour</b>'); if (u.cargo.length) tags.push('à bord : '+u.cargo.map(c=>`${U(c).n} (${disp(c.hp)} PV)`).join(', '));
    if (tags.length) s+=`<div class="m">${tags.join(' · ')}</div>`; }
  const su=s; s='';
  const o=G.own[h.y][h.x]; const ow=ti.prop?(o==null?' (neutre)':o==='O'?' <span class="ost">(Ostral)</span>':' <span class="ald">(Aldaria)</span>'):'';
  s+=`<div class="t" style="margin-top:4px">${ti.n}${ow}</div><div>Défense <span class="stars">${'★'.repeat(ti.def)||'—'}</span>${G.fog&&!V.has(h.x+','+h.y)?' · <span class="m">dans le brouillard</span>':''}</div>`;
  { const fx=TEFF[t]; if (fx) s+=`<div class="m">${fx}</div>`; }
  { const se=seasonFx(t); if (se) s+=`<div class="m">${se}</div>`; }
  if (ti.prop){ const side=o||'O'; let inc=t==='qg'?2000:1000; if (o==='A') inc=Math.round(inc*(G.mods.incA||1)/100)*100;
    s+=`<div class="gold">Rapporte ${money(inc,side)} par tour${o==null?' à qui le capture':''}</div>`;
    if (BUILDS[t]) s+=`<div class="m">Produit : ${BUILDS[t].map(f=>FAMN[f]).join(', ')}</div>`; }
  const c=G.capt[h.x+','+h.y]; if (c) s+='<div class="m">Capture en cours : encore 1 tour.</div>';
  // unité et case côte à côte : tout reste lisible dans le bandeau
  el.innerHTML = su ? `<div class="ic">${su}</div><div class="ic">${s}</div>` : `<div class="ic">${s}</div>`;
  el.classList.toggle('two', !!su);
}
// ---------- bulle de prévision au-dessus de la cible ----------
function placeBubble(){
  const b=$('bubble'); const h=st.hover; const u=st.sel;
  if (!(u && st.mode==='target' && h)){ b.style.display='none'; return; }
  const e=unitAt(h.x,h.y); if (!e || !targetsFrom(u,u.x,u.y).includes(e)){ b.style.display='none'; return; }
  const f=forecast(u,e,u.x,u.y); const lo=Math.min(disp(e.hp),Math.floor(f.lo/10)), hi=Math.min(disp(e.hp),Math.ceil(f.hi/10));
  b.innerHTML=`<b>−${lo} à −${hi} PV</b>${f.chi?`<br><span class="m">riposte −${Math.floor(f.clo/10)} à −${Math.ceil(f.chi/10)}</span>`:'<br><span class="m">pas de riposte</span>'}`;
  const r=cv.getBoundingClientRect(), w=$('mapwrap').getBoundingClientRect();
  b.style.display='block'; b.style.left=(r.left-w.left+$('mapwrap').scrollLeft+(e.x+.5)*T*VIEW.scale - b.offsetWidth/2)+'px';
  b.style.top=(r.top-w.top+$('mapwrap').scrollTop+e.y*T*VIEW.scale - b.offsetHeight - 6)+'px';
}
// ---------- menus ----------
function hideMenu(){ $('menu').style.display='none'; }
function showMenu(items){
  const m=$('menu'); m.innerHTML='';
  for (const [label,fn,cls] of items){ const b=document.createElement('button'); b.textContent=label; if (cls==='dis') b.disabled=true; else if (cls) b.className=cls; b.onclick=e=>{ e.stopPropagation(); fn(); }; m.appendChild(b); }
  const r=cv.getBoundingClientRect(), w=$('mapwrap').getBoundingClientRect(), sc=$('mapwrap');
  let left=r.left-w.left+sc.scrollLeft+(st.sel.x+1)*T*VIEW.scale+6, top=r.top-w.top+sc.scrollTop+st.sel.y*T*VIEW.scale;
  m.style.display='flex';
  if (left+m.offsetWidth>sc.scrollLeft+w.width) left=left-m.offsetWidth-T*VIEW.scale-12;
  m.style.left=left+'px'; m.style.top=Math.max(0,top)+'px';
}
function cancel(){
  if (st.busy) return;
  if (st.mode==='pick'){ st.mode='idle'; st.pick=null; refresh(); return; }
  if (st.mode==='target'){ st.mode='action'; openActionMenu(); return; }
  if (st.mode==='unload'){ const t=st.unload.t; st.mode='action'; st.unload=null; if (t.unloaded) unloadMenu(t); else openActionMenu(); return; }
  if (st.mode==='action' && st.sel && st.sel.unloaded){ endAfterUnload(st.sel); return; }
  if (st.mode==='action' && st.sel && st.sel.atkN){ finishUnit(st.sel); return; } // après une 1re attaque (Feu à volonté) : on termine
  if (st.mode==='action' && st.pending){ st.sel.x=st.pending.x; st.sel.y=st.pending.y; st.sel.mvUsed=st.pending.mv; st.pending=null; }
  st.sel=null; st.mode='idle'; st.R=null; st.path=null; hideMenu(); refresh();
}
function waitUnit(){ hideMenu(); if (st.sel) st.sel.unloaded=false; st.pending=null; st.sel=null; st.mode='idle'; st.R=null; st.path=null; refresh(); }
function finishUnit(u){
  hideMenu(); u.unloaded=false;
  if (u.rejoue && !u.extra && G.units.includes(u)){ u.extra=true; u.rejoue=false; u.done=false; u.mvUsed=0; u.atkN=0; logMsg(`${U(u).n} rejoue (Rouleau compresseur) !`,'O'); }
  else u.done=true;
  st.sel=null; st.mode='idle'; st.R=null; st.pending=null; refresh(); checkWin();
}
function startUnload(u,c){ st.mode='unload'; st.unload={t:u,c}; hideMenu(); refresh(); }
// choix de l'unité à faire descendre ; après un premier débarquement, le transporteur ne revient plus en arrière
function unloadMenu(u){ st.sel=u; const items=u.cargo.map(c=>[`${U(c).n} (${disp(c.hp)} PV)`,()=>startUnload(u,c),unloadSpots(u,c).length?null:'dis']);
  items.push(u.unloaded?[mvOf(u)-(u.mvUsed||0)>0?'Attendre':'Terminer',()=>endAfterUnload(u)]:['Retour',()=>openActionMenu()]);
  st.mode='action'; showMenu(items); }
function endAfterUnload(u){ if (mvOf(u)-(u.mvUsed||0)>0) waitUnit(); else finishUnit(u); }
function openActionMenu(){
  const u=st.sel, items=[];
  const moved = (u.mvUsed||0)>0;
  const canFire = !(isIndirect(u) && moved);
  if (canFire && targetsFrom(u,u.x,u.y).length) items.push(['Attaquer',()=>{ st.mode='target'; hideMenu(); refresh(); },'red']);
  if (canCapture(u,u.x,u.y)) items.push(['Capturer',()=>{ sfx('capture'); capture(u); terrainDirty=true; finishUnit(u); },'gold']);
  if (u.cargo.some(c=>unloadSpots(u,c).length)) items.push(['Débarquer',()=>{ if (u.cargo.length===1) startUnload(u,u.cargo[0]); else unloadMenu(u); }]);
  if (G.obj.evac && G.day>=G.obj.evac && (G.map[u.y][u.x]==='faille' || (!G.faille.length && u.x===0))) items.push(['Évacuer',()=>{ G.units=G.units.filter(z=>z!==u); G.evac++; logMsg(`${U(u).n} évacue par la Faille.`,'O'); hideMenu(); st.sel=null; st.mode='idle'; st.R=null; st.pending=null; refresh(); checkWin(); },'gold']);
  const tt=G.map[u.y][u.x]; if ((G.obj.evac || G.obj.minBurn) && U(u).cap && TINFO[tt].prop && tt!=='qg' && G.own[u.y][u.x]==='O') items.push([tt==='entrepot'?"Brûler l'entrepôt d'armes":'Détruire le bâtiment',()=>{ if (G.map[u.y][u.x]==='entrepot') G.entBurned=true; G.map[u.y][u.x]='ruines'; G.own[u.y][u.x]=null; G.burned++; terrainDirty=true; logMsg('Terre brûlée : bâtiment détruit.','O'); finishUnit(u); },'red']);
  if (G.obj.march && G.map[u.y][u.x]==='faille') items.push([u.cargo.length?'Traverser la Faille (avec les passagers)':'Traverser la Faille',()=>crossFaille(u),'gold']);
  items.push(['Terminer',()=>finishUnit(u)]);
  // déplacée sans agir et encore des PM : « Attendre » garde le reste du déplacement pour plus tard
  if (moved && !u.atkN && mvOf(u)-(u.mvUsed||0)>0) items.push(['Attendre',()=>waitUnit()]);
  items.push(['Annuler',()=>cancel()]);
  st.mode='action'; showMenu(items);
}
function tileFromEvent(e){ const r=cv.getBoundingClientRect(); return {x:Math.floor((e.clientX-r.left)/(T*VIEW.scale)), y:Math.floor((e.clientY-r.top)/(T*VIEW.scale))}; }
cv.addEventListener('mousemove', e=>{ st.hover=tileFromEvent(e); updateInfo(); });
cv.addEventListener('mouseleave', ()=>{ st.hover=null; updateInfo(); });
cv.addEventListener('contextmenu', e=>{ e.preventDefault(); cancel(); });

cv.addEventListener('click', async e=>{
  if (!G || G.over || st.busy || G.turn!=='O') return;
  const {x,y}=tileFromEvent(e); if (!inMap(x,y)) return; st.hover={x,y};
  const u=unitAt(x,y), V=visibleSet('O');
  if (st.mode==='pick') return pickClick(x,y,u);
  if (st.mode==='idle'){
    if (u && u.side==='O' && !u.done){ sfx('select'); st.sel=u; st.R=reach(u); st.mode='move'; refresh(); return; }
    if (!u && BUILDS[G.map[y][x]] && G.own[y][x]==='O'){ openProd(x,y); return; }
    return; }
  if (st.mode==='move'){
    const r=st.R[x+','+y];
    if (st.justSel && st.sel && x===st.sel.x && y===st.sel.y){ st.justSel=false; return; } // clic qui vient de sélectionner : on passe en déplacement
    if (r && r.end){ await moveTo(x,y); return; }
    if (u && u.side==='O' && !u.done && u!==st.sel){ st.sel=u; st.R=reach(u); st.path=null; refresh(); return; }
    cancel(); return; }
  if (st.mode==='action'){
    // l'unité s'est déplacée sans agir : elle garde son déplacement restant et pourra être rejouée
    if (st.sel && !st.sel.atkN && st.pending){ const a=st.sel; hideMenu(); st.pending=null; st.sel=null; st.mode='idle'; st.R=null;
      if (u && u.side==='O' && !u.done){ sfx('select'); st.sel=u; st.R=reach(u); st.mode='move'; }
      refresh(); }
    return; }
  if (st.mode==='target'){
    if (u && u.side!=='O' && targetsFrom(st.sel,st.sel.x,st.sel.y).includes(u)) await doAttack(st.sel,u);
    return; }
  if (st.mode==='unload'){
    const t=st.unload.t, c=st.unload.c||t.cargo[0]; const spots=unloadSpots(t,c);
    if (spots.some(([a,b])=>a===x&&b===y)){ t.cargo.splice(t.cargo.indexOf(c),1); c.x=x; c.y=y; c.done=!!c.boardedNow; c.mvUsed=0; G.units.push(c); logMsg(`${U(c).n} débarque.`,'O');
      t.unloaded=true; st.pending=null; st.unload=null;
      if (t.cargo.some(o=>unloadSpots(t,o).length)){ unloadMenu(t); refresh(); return; } finishUnit(t); }
    return; }
});
// déplacement vers (x,y) le long du trait dessiné (ou du plus court chemin)
async function moveTo(x,y){
  const sel=st.sel, r=st.R[x+','+y]; if (!r) return;
  let path = st.path && st.path.length && st.path[st.path.length-1][0]===x && st.path[st.path.length-1][1]===y && st.path[0][0]===sel.x && st.path[0][1]===sel.y ? st.path : pathTo(st.R,x,y);
  const cost = path===st.path ? pathCost(sel,path) : r.c; st.path=null;
  st.pending={x:sel.x,y:sel.y,mv:sel.mvUsed||0}; sel.mvUsed=(sel.mvUsed||0)+cost; st.busy=true; await animMove(sel, path); st.busy=false;
  if (r.load){
    const tr=G.units.find(o=>o!==sel&&o.x===x&&o.y===y); if (tr){ G.units=G.units.filter(o=>o!==sel); sel.boardedNow=true; sel.done=true; tr.cargo.push(sel); logMsg(`${U(sel).n} embarque.`,'O'); st.sel=null; st.mode='idle'; st.R=null; st.pending=null; refresh(); return; } }
  openActionMenu(); refresh();
}
function pathCost(u,p){ let c=0; for (let i=1;i<p.length;i++){ const k=costFor(U(u),p[i][0],p[i][1]); c+=k==null?99:k; } return c; }
async function doAttack(a,u){
  st.busy=true; hideMenu(); const res=attack(a,u); a.atkN=(a.atkN||0)+1; await combatAnim(res,'O'); barkAfterAttack(res); st.busy=false; terrainDirty=true;
  if (!G.units.includes(a)){ st.sel=null; st.mode='idle'; st.R=null; st.pending=null; refresh(); return; }
  if (a.atk2 && a.atkN<2 && !G.over && targetsFrom(a,a.x,a.y).length){ // Feu à volonté : deuxième attaque
    st.pending=null; st.sel=a; st.R=null; st.mode='action';
    showMenu([['Attaquer encore',()=>{ st.mode='target'; hideMenu(); refresh(); },'red'],['Terminer',()=>finishUnit(a)]]); refresh(); return; }
  finishUnit(a);
}
// ---------- production ----------
function openProd(x,y){
  const p=$('prod'); p.innerHTML=''; $('prodh').textContent=TINFO[G.map[y][x]].n; $('prodt').textContent=money(G.funds.O);
  const list=buildList('O',x,y);
  if (!list.length) p.innerHTML='<p class="m">Rien à produire ici à ce palier.</p>';
  for (const o of list){ const d=o.def;
    const row=document.createElement('div'); row.className='row'+(o.ok?'':' no');
    const c=document.createElement('canvas'); c.width=16; c.height=16; c.getContext('2d').drawImage(spr(SPRITE_OF.O[d.fam],tintKey('O'),false,d.pal),0,0);
    const lab=document.createElement('div'); lab.style.flex='1'; lab.innerHTML=`<b>${d.n}</b><div class="small">${FAMN[d.fam]} · dépl. ${d.mv} · ${d.rng[1]?'portée '+(d.rng[0]===d.rng[1]?d.rng[0]:d.rng.join('–')):'transport/soutien'}${o.why?' · '+o.why:''}</div>`;
    const pr=document.createElement('b'); pr.textContent=money(o.cost); pr.style.color='var(--gold)';
    row.append(c,lab,pr); if (o.ok) row.onclick=()=>{ sfx('prod'); produce('O',d,x,y); hide('mprod'); refresh(); };
    p.appendChild(row); }
  show('mprod');
}
// ---------- pouvoirs du joueur ----------
function powerClick(lvl){
  if (!canPower('O',lvl) || st.busy) return;
  const g=G.gen.O, P=powDef(g,lvl,'O').pick;
  if (P){ st.mode='pick'; st.sel=null; hideMenu();
    st.pick={lvl,P,chosen:[],msg: P.zone?`Choisis le centre de la zone (rayon ${P.zone}).` : P.own?`Choisis ${P.n} de tes ${P.machine?'machines':'unités'} (${powDef(g,lvl,'O').n}).` : `Choisis ${P.n} unité${P.n>1?'s':''} ennemie${P.n>1?'s':''} visible${P.n>1?'s':''}.`};
    refresh(); return; }
  firePower('O',lvl,null);
}
function pickClick(x,y,u){
  const P=st.pick.P, V=visibleSet('O');
  if (P.zone){ firePower('O',st.pick.lvl,[[x,y]]); return; }
  if (!u) return;
  if (P.own && u.side!=='O') return; if (P.machine && !isMachine(u)) return; if (P.enemy && (u.side==='O'||!V.has(x+','+y))) return;
  if (st.pick.chosen.includes(u.id)) st.pick.chosen=st.pick.chosen.filter(i=>i!==u.id); else st.pick.chosen.push(u.id);
  const avail = G.units.filter(o=>P.own?(o.side==='O'&&(!P.machine||isMachine(o))):(o.side!=='O'&&V.has(o.x+','+o.y))).length;
  if (st.pick.chosen.length>=Math.min(P.n,avail)) firePower('O',st.pick.lvl,st.pick.chosen.slice());
}
async function firePower(side,lvl,picks){
  st.mode='idle'; st.pick=null; st.busy=true; refresh();
  usePower(side,lvl,picks); await powerAnim(side,lvl); st.busy=false; terrainDirty=true; refresh();
}
// ---------- animations ----------
function animMove(u, path){
  if (path.length>1) sfx('move');
  return new Promise(res=>{
    if (path.length<2){ res(); return; }
    const step=OPT.speed==='rapide'?35:70, t0=performance.now(); st.anim={u,px:u.x*T,py:u.y*T};
    const tick=now=>{ const k=Math.max(0,(now-t0)/step), i=Math.floor(k);
      if (i>=path.length-1){ u.x=path[path.length-1][0]; u.y=path[path.length-1][1]; st.anim=null; res(); return; }
      const f=k-i, [ax,ay]=path[i], [bx,by]=path[i+1]; if (bx!==ax) u.face = bx<ax?'L':'R'; st.anim.px=Math.round((ax+(bx-ax)*f)*T); st.anim.py=Math.round((ay+(by-ay)*f)*T); requestAnimationFrame(tick); };
    requestAnimationFrame(tick); });
}
let skipFx=null;
function waitSkippable(ms,fixed){ return new Promise(res=>{ const t=setTimeout(done, OPT.speed==='rapide'&&!fixed?ms*.6:ms); function done(){ clearTimeout(t); skipFx=null; res(); } skipFx=done; }); }
document.addEventListener('keydown', e=>{ if ((e.key===' '||e.key==='Enter') && skipFx) skipFx(); });
async function powerAnim(side,lvl){
  if (side==='O') stat('pouvoirs');
  sfx('pouvoir');
  const g=G.gen[side], P=powDef(g,lvl,side); const box=$('powerfx');
  box.className='fx on '+(side==='O'?'ost':'ald')+(lvl==='g'?' grand':' petit');
  box.querySelector('img').src=portrait(g, lvl==='g'?'determination':'joie');
  box.querySelector('.pn').textContent=P.n; box.querySelector('.pq').textContent='« '+P.q+' »'; box.querySelector('.pd').textContent=P.d;
  box.querySelector('.pl').textContent=(lvl==='g'?'GRAND POUVOIR':'PETIT POUVOIR')+' · '+GEN[g].n;
  await waitSkippable(4000,true); box.className='fx';
}
const cfx=$('combatfx'), cctx=$('ccv').getContext('2d');
function famBg(u){ const t=G.map[u.y][u.x]; return t==='mer'||t==='riviere'?'#2c5ec0':t==='foret'?'#3c8c48':t==='montagne'?'#9a8a70':['qg','ville','caserne','usine','base','port'].includes(t)?'#a89a80':pal().g[1]; }
async function combatAnim(res, actor){
  sfx('tir'); if (res.kill1||res.kill2) setTimeout(()=>sfx('boum'), OPT.anim==='aucune'?50:700);
  if (OPT.anim==='aucune' || (OPT.anim==='miennes' && actor!=='O')) { await sleep(200); return; }
  const {att,def}=res; const c=$('ccv'); c.width=320; c.height=150; cfx.classList.add('on');
  const L = att.side==='O' ? 'right' : 'left';
  const left = L==='left'?att:def, right = L==='left'?def:att;
  const hpL0 = left===att?res.hp0a:res.hp0d, hpR0 = right===att?res.hp0a:res.hp0d;
  const lostL = left===att?res.d2:res.d1, lostR = right===att?res.d2:res.d1;
  const firstRight = right===att; // l'attaquant frappe d'abord
  const t0=performance.now(), D=1150;
  let done=false; skipFx=()=>{ done=true; };
  await new Promise(resv=>{ const tick=now=>{
    let k=(now-t0)/D; if (OPT.speed==='rapide') k*=1.7; if (done) k=1;
    const ph1=Math.min(1,Math.max(0,(k-.2)/.25)), ph2=Math.min(1,Math.max(0,(k-.55)/.25));
    const hitR = firstRight ? 0 : ph1, hitL = firstRight ? ph1 : 0;
    const hL = hpL0 - lostL*(firstRight?ph1:ph2), hR = hpR0 - lostR*(firstRight?ph2:ph1);
    cctx.imageSmoothingEnabled=false;
    cctx.fillStyle=famBg(left); cctx.fillRect(0,0,160,150); cctx.fillStyle=famBg(right); cctx.fillRect(160,0,160,150);
    cctx.fillStyle=K; cctx.fillRect(158,0,4,150);
    const lunge=(u,base)=> (u===att && k>.15 && k<.45) ? Math.sin((k-.15)/.3*Math.PI)*14*(u===left?1:-1) : 0;
    const shake=(isHit)=> isHit>0&&isHit<1 ? (Math.random()-.5)*6 : 0;
    if (hL>0) cctx.drawImage(unitSprite(left,false),40+lunge(left)+shake(firstRight?ph1:ph2*(lostL?1:0)),35,80,80);
    if (hR>0) cctx.drawImage(unitSprite(right,false),200+lunge(right)+shake(firstRight?ph2*(lostR?1:0):ph1),35,80,80);
    for (const [u,hp,x0] of [[left,hL,8],[right,hR,168]]){
      cctx.fillStyle='rgba(0,0,0,.6)'; cctx.fillRect(x0,6,144,22);
      cctx.fillStyle='#fff'; cctx.font='bold 11px sans-serif'; cctx.fillText(U(u).n.slice(0,22),x0+4,18);
      for (let i=0;i<10;i++){ cctx.fillStyle = i < Math.ceil(Math.max(0,hp)/10) ? (u.side==='O'?'#b29cf6':'#f68070') : '#333'; cctx.fillRect(x0+4+i*14,22,12,4); }
      const s=stars(u); cctx.fillStyle='#f0c850'; cctx.fillText('★'.repeat(s), x0+4, 142); }
    if (!done && k<1) requestAnimationFrame(tick); else resv(); };
    requestAnimationFrame(tick); });
  skipFx=null; await sleep(120); cfx.classList.remove('on');
}
// ---------- tour de l'IA ----------
async function aiTurn(){
  if (G.over || G.turn!=='A') return; st.busy=true; refresh();
  await sleep(500);
  const ch=aiPowerChoice('A'); if (ch){ usePower('A',ch,aiPicks('A',ch)); await powerAnim('A',ch); await tuto('powEnnemi'); terrainDirty=true; refresh(); }
  if (aiProduce('A').length){ refresh(); await sleep(250); } // produire d'abord, tant que les usines sont libres
  let guard=0;
  while(!G.over && guard++<120){
    const list=G.units.filter(u=>u.side==='A'&&!u.done).sort((a,b)=>(isIndirect(b)-isIndirect(a))||(U(b).cost-U(a).cost));
    if (!list.length) break; const u=list[0];
    if (u.machine){ u.done=true; continue; }
    if (u.convoy||u.msg){ const m=runWest(u); if (m && (m.x!==u.x||m.y!==u.y)){ const V=visibleSet('O'); if (!G.fog||V.has(m.x+','+m.y)) await animMove(u,pathTo(m.R,m.x,m.y)); else { u.x=m.x; u.y=m.y; } } u.done=true; refresh(); continue; }
    const {best,R}=aiPlan(u); const [dx,dy]=best.dest;
    const V=visibleSet('O'); const showIt = !G.fog || V.has(u.x+','+u.y) || V.has(dx+','+dy);
    if (dx!==u.x||dy!==u.y){ if (showIt) await animMove(u,pathTo(R,dx,dy)); else { u.x=dx; u.y=dy; } }
    if (best.act==='attack' && best.tgt && G.units.includes(best.tgt)){ const res=attack(u,best.tgt); terrainDirty=true; if (showIt||best.tgt.side==='O') await combatAnim(res,'A'); else await sleep(80); barkAfterAttack(res);
      if (u.rejoue && !u.extra && G.units.includes(u)){ u.extra=true; u.rejoue=false; refresh(); continue; } }
    else if (best.act==='capture'){ capture(u); terrainDirty=true; await sleep(200); }
    u.done=true; refresh(); if (showIt) await sleep(90); }
  if (!G.over){ aiProduce('A'); refresh(); await sleep(300); }
  st.busy=false; if (!G.over) { endTurn(); afterTurnStart(); }
}
var ESC_ANIM=true;
async function playEscort(){ const Q=G.escQ; G.escQ=null; st.busy=true;
  for (const {u,path} of Q) if (G.units.includes(u)) await animMove(u,path);
  st.busy=false; refresh(); checkWin(); }
function afterTurnStart(){
  if (G && G.escQ && G.escQ.length) playEscort();
  if (typeof autoSaveTurn==='function') autoSaveTurn();
  if (G && !G.over){ const p=barkTurnStart(G.turn); if (p && p.then){ st.busy=true; p.then(()=>{ st.busy=false; refresh(); }); } }
  sfx('tour'); { const g=barkGen(G.turn); playMusic(G.obj&&(G.obj.hold||G.obj.escort)&&G.turn==='O'?'tension':(g&&TRACKS[g]?g:G.turn==='O'?'ostral':'aldaria')); }
  if (typeof CAMP!=='undefined' && CAMP && C.cur==='M11B' && G.turn==='O' && G.day===3 && !G.evtM11B){ G.evtM11B=true; st.busy=true; playScene('M11B','pendant').then(()=>{ st.busy=false; refresh(); }); } banner(G.turn==='O'?`Jour ${G.day} — Hégémonie d'Ostral`:(G.gen.A==='malvek'?"Garnison de l'Archonte":"Royaumes d'Aldaria"), G.turn); terrainDirty=true; refresh(); if (G.turn==='A') setTimeout(aiTurn, 700); }
function banner(txt,side){ const b=$('banner'); b.textContent=txt; b.className=side==='O'?'ost on':'ald on'; clearTimeout(b._t); b._t=setTimeout(()=>b.className=b.className.replace(' on',''),1300); }
function onGameEnd(){ refresh(); if (!CAMP && G.winner==='O') stat('escarmouches'); sfx(G.winner==='O'?'victoire':'defaite'); playMusic('menu'); if (CAMP) return campaignGameEnd(); setTimeout(async()=>{ await showResult(G.winner==='O', G.why==='abandon'?'Partie abandonnée':'Escarmouche'); $('endt').textContent=G.winner==='O'?'Victoire !':'Défaite…'; $('endt').className=G.winner==='O'?'ost':'ald';
  $('endp').textContent=(G.why==='evac'?'Pas assez d\'unités évacuées.':G.why==='burn'?'Pas assez de bâtiments brûlés.':G.why==='abandon'?'Tu as quitté la partie.':G.why==='qg'?(G.winner==='O'?'Le QG ennemi est capturé.':'Aldaria a pris ton QG.'):(G.winner==='O'?"L'armée ennemie est anéantie.":'Ton armée a été détruite.'))+` (jour ${G.day})`; { const L=VICDEF[G.gen.O==='corwinO'?'corwin':G.gen.O]; if (L) $('endp').textContent += ' — « '+L[G.winner==='O'?0:1][1]+' »'; }
  $('endimg').src=portrait(G.gen[G.winner], G.winner==='O'?'joie':'joie'); show('mend'); }, 700); }
// ---------- boutons ----------
$('bend').onclick=()=>{ if (st.busy||G.turn!=='O') return; st.sel=null; st.mode='idle'; hideMenu(); endTurn(); afterTurnStart(); };
$('bp').onclick=()=>powerClick('p'); $('bg').onclick=()=>powerClick('g');
$('bopt').onclick=()=>{ $('oanim').value=OPT.anim; $('ospeed').value=OPT.speed; $('otuto').checked=OPT.tuto!==false; $('ovm').value=OPT.vm; $('ovs').value=OPT.vs; show('mopt'); };
$('ovm').oninput=()=>{ OPT.vm=+$('ovm').value; auVol(); }; $('ovs').oninput=()=>{ OPT.vs=+$('ovs').value; auVol(); sfx('clic'); };
$('ookay').onclick=()=>{ OPT.anim=$('oanim').value; OPT.speed=$('ospeed').value; OPT.tuto=$('otuto').checked; saveOpt(); hide('mopt'); };
$('bhelp').onclick=()=>show('mhelp'); $('bhelpx').onclick=()=>hide('mhelp'); $('bprodx').onclick=()=>hide('mprod');
$('bskip').onclick=$('bskip2').onclick=()=>{ if (skipFx) skipFx(); };
$('brestart').onclick=()=>{ hide('mend'); openTitle(); };
$('bquit').onclick=()=>{ if (st.busy) return; G.over=true; if (CAMP){ CAMP=false; C.cur=null; saveC(); openHQ(); } else openTitle(); };
// encadrés du bas : Ostral à droite par défaut, sinon du côté de son QG
// Ostral à droite sauf si son QG est nettement à gauche de celui d'Aldaria
let ORIGHT=true;
const oRightOf=(ho,ha)=>!(ho&&ha&&Math.abs(ho[0]-ha[0])>=Math.abs(ho[1]-ha[1])&&ho[0]<ha[0]);
function oRightForMap(key){ const m=MAPS[key]; if (!m) return true; let ho=null, ha=null;
  m.grid.forEach((r,y)=>[...r].forEach((c,x)=>{ if (c==='H'){ const o=m.own[x+','+y]; if (o==='O') ho=[x,y]; else if (o==='A') ha=[x,y]; } })); return oRightOf(ho,ha); }
function sidePanels(){
  const ho=hqOf('O'), ha=hqOf('A'); const oRight = oRightOf(ho,ha); ORIGHT=oRight;
  $('pO').style.order=oRight?3:1; $('pA').style.order=oRight?1:3; $('mid').style.order=2;
  $('pO').classList.toggle('r',oRight); $('pA').classList.toggle('r',!oRight);
  for (const sd of ['O','A']){ const c=tintOf(sd); $('p'+sd).style.borderColor=c[0]; $('p'+sd).querySelector('.nm').style.color=c[2]; }
  const f=$('fullsay'); f.style.left=oRight?'auto':'12px'; f.style.right=oRight?'12px':'auto';
}
// ---------- écran de réglage (test du lot 1) ----------
function openSetup(){
  const sel=(id,opts)=>{ $(id).innerHTML=opts.map(([v,t])=>`<option value="${v}">${t}</option>`).join(''); };
  sel('smap', Object.keys(MAPS).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true})).map(k=>[k,k+' — '+MAPS[k].name]));
  sel('sgo', ['varenko','kessler','serena','veyne','pip','pipE','corwinO'].map(k=>[k,GEN[k].n]));
  sel('sga', ['brune','corwin','odran','tobias','gaspard'].map(k=>[k,GEN[k].n]));
  sel('spo', [[1,'Palier 1'],[2,'Palier 2'],[3,'Palier 3']]); sel('spa', [[1,'Palier 1'],[2,'Palier 2'],[3,'Palier 3']]);
  sel('sseason', SEASONS.map(s=>[s,SEASONN[s]]));
  const upd=()=>{ $('igo').src=portrait($('sgo').value); $('iga').src=portrait($('sga').value);
    const go=GEN[$('sgo').value], ga=GEN[$('sga').value];
    $('dgo').innerHTML=`<b>${go.p.n}</b> : ${go.p.d}<br><b>${go.g.n}</b> : ${go.g.d}${go.passif?'<br><i>'+go.passif+'</i>':''}`;
    $('dga').innerHTML=`<b>${ga.p.n}</b> : ${ga.p.d}<br><b>${ga.g.n}</b> : ${ga.g.d}${ga.passif?'<br><i>'+ga.passif+'</i>':''}`; };
  ['sgo','sga'].forEach(id=>$(id).onchange=upd); upd();
  show('msetup');
}
$('bstart').onclick=()=>{
  const map=$('smap').value, palO=+$('spo').value, palA=+$('spa').value;
  newGame({map, season:$('sseason').value, fog:$('sfog').checked, genO:$('sgo').value, genA:$('sga').value, palO, palA,
    fundsO:FUNDS[palO][0], fundsA:FUNDS[palA][1], armyO:(FORCES[map]||ARMIES[map]||FORCES.M1).O, armyA:(FORCES[map]||ARMIES[map]||FORCES.M1).A});
  hide('msetup'); sidePanels(); terrainDirty=true; layout(); st.sel=null; st.mode='idle'; $('log').innerHTML='';
  $('imgO').src=portrait(G.gen.O); $('imgA').src=portrait(G.gen.A);
  startTurn('O'); afterTurnStart();
};
$('ver').textContent=VERSION;
setTimeout(()=>openTitle()); requestAnimationFrame(loop);
window.__G=()=>G; window.__st=st;
