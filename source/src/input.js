"use strict";
// ======================= CLAVIER ET MANETTE : actions réglables (onglet Touches des Options) =======================
const ACTIONS = [
  ['confirmer','Confirmer / sélectionner','Enter',0], ['annuler','Annuler / retour','Escape',1], ['finTour','Fin du tour',' ',9],
  ['petit','Petit pouvoir','x',4], ['grand','Grand pouvoir','c',5], ['suivante','Unité suivante','Tab',2],
  ['haut','Curseur haut','ArrowUp',12], ['bas','Curseur bas','ArrowDown',13], ['gauche','Curseur gauche','ArrowLeft',14], ['droite','Curseur droite','ArrowRight',15],
  ['options','Options','o',8]];
OPT.keys = Object.assign(Object.fromEntries(ACTIONS.map(a=>[a[0],a[2]])), OPT.keys||{});
if (OPT.keys.petit==='q' && OPT.keys.grand==='e' && !OPT.keysV2){ OPT.keys.petit='x'; OPT.keys.grand='c'; } OPT.keysV2=1;
OPT.pad  = Object.assign(Object.fromEntries(ACTIONS.map(a=>[a[0],a[3]])), OPT.pad||{});
const keyName = k => ({' ':'Espace','Enter':'Entrée','Escape':'Échap','Tab':'Tab','ArrowUp':'↑','ArrowDown':'↓','ArrowLeft':'←','ArrowRight':'→'}[k] || (k.length===1?k.toUpperCase():k));
const PADN = ['A','B','X','Y','LB','RB','LT','RT','Select','Start','Stick G','Stick D','Croix ↑','Croix ↓','Croix ←','Croix →'];
const actOfKey = k => { for (const a in OPT.keys) if ((OPT.keys[a]||'').toLowerCase()===k.toLowerCase()) return a; return null; };
// --- ce qui est au premier plan ---
const topLayer = () => {
  for (const id of ['mkeys','mquit','mcheat','mtab','mchoice','mrev','mrevs','mopt','mhelp','mprod','mend','mslots','mdiff','march','mreplay','msetup','mending','mroute','mbrief','mhq','mtitle']) if ($(id) && $(id).classList.contains('on') && !(id==='mtitle' && document.body.classList.contains('mini'))) return $(id);
  if ($('menu').style.display==='flex') return $('menu');
  // toute autre fenêtre ouverte
  const any=[...document.querySelectorAll('.modal.on')].filter(m=>m.id!=='mtitle'||!document.body.classList.contains('mini')).sort((a,b)=>(+getComputedStyle(b).zIndex||0)-(+getComputedStyle(a).zIndex||0))[0];
  return any||null; };
const inGame = () => G && !G.over && G.turn==='O' && !st.busy && !topLayer() && !$('scene').classList.contains('on') && !$('mres').classList.contains('on') && !$('powerfx').classList.contains('on');
function focusables(layer){ return [...layer.querySelectorAll('button, select, input, .rc')].filter(b=>!b.disabled && b.offsetParent!==null); }
function moveFocus(layer, d){ const L=focusables(layer); if (!L.length) return; let i=L.indexOf(document.activeElement); i = i<0 ? 0 : (i+d+L.length)%L.length; L[i].focus(); L[i].classList.add('kfocus'); }
document.addEventListener('focusin', e=>{ document.querySelectorAll('.kfocus').forEach(x=>{ if (x!==e.target) x.classList.remove('kfocus'); }); });
function clickTile(x,y){ const r=cv.getBoundingClientRect(), s=T*VIEW.scale; const ev={clientX:r.left+(x+.5)*s, clientY:r.top+(y+.5)*s, bubbles:true};
  cv.dispatchEvent(new MouseEvent('mousemove',ev)); cv.dispatchEvent(new MouseEvent('click',ev)); }
function cursorMove(dx,dy){ if (!G) return; const h=st.hover||{x:Math.floor(G.W/2),y:Math.floor(G.H/2)};
  const x=Math.max(0,Math.min(G.W-1,h.x+dx)), y=Math.max(0,Math.min(G.H-1,h.y+dy)); st.hover={x,y};
  if (typeof updatePath==='function' && st.mode==='move') updatePath(st.hover); updateInfo(); }
function nextUnit(){ const L=G.units.filter(u=>u.side==='O'&&!u.done&&!u.panne); if (!L.length) return; NU.i=(NU.i+1)%L.length; const u=L[NU.i]; st.hover={x:u.x,y:u.y}; updateInfo(); }
const NU={i:-1};
// une action, d'où qu'elle vienne (clavier ou manette)
function doAction(a){
  const layer=topLayer();
  if ($('mres').classList.contains('on')){ if (a==='confirmer'||a==='annuler') $('mres').click(); return true; }
  if ($('scene').classList.contains('on')){ if (a==='confirmer') $('scene').click(); return true; }
  if ($('powerfx').classList.contains('on')){ if (a==='confirmer' && skipFx) skipFx(); return true; }
  // menu réduit : n'importe quel bouton le fait revenir
  if (document.body.classList.contains('mini')){ document.body.classList.remove('mini'); return true; }
  if (layer){
    if (!layer.contains(document.activeElement) && ['haut','bas','gauche','droite','confirmer'].includes(a)){ moveFocus(layer,0); return true; }
    if (a==='haut'||a==='gauche'){ moveFocus(layer,-1); return true; }
    if (a==='bas'||a==='droite'){ moveFocus(layer,1); return true; }
    if (a==='confirmer'){ const f=document.activeElement; if (f && layer.contains(f) && f.click){ f.click(); return true; } moveFocus(layer,0); return true; }
    if (a==='annuler'){ if (layer.id==='menu'){ cancel(); return true; } for (const id of ['mkeys','mtab','mopt','mhelp','mprod','mquit','mcheat','march','mslots','mdiff','mreplay','msetup']) if (layer.id===id){ const back=[...layer.querySelectorAll('button')].find(b=>/^(Retour|Fermer|Annuler)/.test(b.textContent.trim())); if (back) back.click(); else hide(id); if (['march','mslots','mdiff','mreplay','msetup'].includes(id) && !topLayer() && typeof openTitle==='function') openTitle(); return true; } return false; }
    return false; }
  if (!inGame()) return false;
  if (a==='haut') cursorMove(0,-1); else if (a==='bas') cursorMove(0,1); else if (a==='gauche') cursorMove(-1,0); else if (a==='droite') cursorMove(1,0);
  else if (a==='confirmer'){ const h=st.hover||{x:0,y:0}; clickTile(h.x,h.y); }
  else if (a==='annuler') cancel();
  else if (a==='finTour'){ if (st.mode==='idle' && Date.now()-LASTBUSY>=(st.warnT&&Date.now()-st.warnT<1500?1000:300)) requestEndTurn(); }
  else if (a==='petit') powerClick('p'); else if (a==='grand') powerClick('g');
  else if (a==='suivante') nextUnit();
  else if (a==='options') $('bopt').onclick();
  else return false;
  return true;
}
// clavier
document.addEventListener('keydown', e=>{
  if (REBIND.on) return;
  if (['INPUT','SELECT'].includes((document.activeElement||{}).tagName) && !e.key.startsWith('Arrow') && e.key!=='Escape') return;
  const a=actOfKey(e.key); if (!a) return;
  if (a==='finTour' && !inGame()) return; // Espace sert aussi à faire défiler les dialogues
  if (a==='confirmer' && ($('scene').classList.contains('on'))) return; // la scène gère déjà Entrée
  if (doAction(a)){ e.preventDefault(); e.stopPropagation(); }
}, true);
// manette : on lit les boutons à chaque image
const PAD={prev:[], t:0, rep:{}, idx:null};
// lecture d'une manette : disposition standard, ou XInput « brute » (croix sur les axes / hat)
function padState(gp){
  const pressed=gp.buttons.map(b=>!!(b && (b.pressed || b.value>.5)));
  while (pressed.length<16) pressed.push(false);
  const ax=gp.axes[0]||0, ay=gp.axes[1]||0;
  if (ay<-.6) pressed[12]=true; if (ay>.6) pressed[13]=true; if (ax<-.6) pressed[14]=true; if (ax>.6) pressed[15]=true;
  if (gp.mapping!=='standard'){
    // croix rapportée comme un « hat » sur un axe (valeurs -1 … 1 par huitièmes) : axes 9 ou 6/7 selon les pilotes
    const hat=gp.axes[9]; if (hat!=null && hat>=-1.01 && hat<=1.01 && Math.abs(hat)<1.5 && Math.abs(hat-3.28)>.1){
      const v=Math.round((hat+1)*3.5); // 0 = haut, 2 = droite, 4 = bas, 6 = gauche
      if (hat<=1 && hat>=-1){ if ([7,0,1].includes(v)) pressed[12]=true; if ([3,4,5].includes(v)) pressed[13]=true; if ([5,6,7].includes(v)) pressed[14]=true; if ([1,2,3].includes(v)) pressed[15]=true; } }
    const dx=gp.axes[6], dy=gp.axes[7]; if (dx!=null&&dy!=null&&gp.axes.length<=8){ if (dy<-.5) pressed[12]=true; if (dy>.5) pressed[13]=true; if (dx<-.5) pressed[14]=true; if (dx>.5) pressed[15]=true; } }
  return pressed; }
const padNow = () => { const gps=navigator.getGamepads?[...navigator.getGamepads()].filter(Boolean):[]; return gps.find(g=>g.index===PAD.idx) || gps.find(g=>g.connected) || gps[0] || null; };
// boucle incassable : la suivante est programmée avant tout, une erreur ne l'arrête jamais
(function padLoop(){ requestAnimationFrame(padLoop);
  try{ const gp=padNow();
  if (gp){ const now=performance.now(); const pressed=padState(gp); PAD.last={gp,pressed};
    if (REBIND.on && REBIND.pad){ const i=pressed.findIndex((p,k)=>p&&!PAD.prev[k]); if (i>=0) rebindDone(i); }
    else pressed.forEach((p,i)=>{ const a=Object.keys(OPT.pad).find(k=>+OPT.pad[k]===i); if (!a) return;
      const first=p && !PAD.prev[i], held=p && PAD.prev[i] && ['haut','bas','gauche','droite'].includes(a) && now-(PAD.rep[i]||0)>140;
      try{ if (first){ PAD.rep[i]=now+180; doAction(a); } else if (held){ PAD.rep[i]=now; doAction(a); } }catch(e){ console.error(e); } });
    // écran de carte : gâchettes pour le zoom, stick droit pour déplacer la carte
    if (typeof WM!=='undefined' && $('mhq').classList.contains('on') && !WM.anim){ const lt=gp.buttons[6]&&gp.buttons[6].value, rt=gp.buttons[7]&&gp.buttons[7].value;
      if (lt>.3) WM.view.z/=1+.03*lt; if (rt>.3) WM.view.z*=1+.03*rt;
      const rx=gp.axes[2]||0, ry=gp.axes[3]||0; if (Math.abs(rx)>.2) WM.view.cx+=rx*12/WM.view.z; if (Math.abs(ry)>.2) WM.view.cy+=ry*12/WM.view.z;
      if (lt>.3||rt>.3||Math.abs(rx)>.2||Math.abs(ry)>.2) clampView(WM.view,wmArc()); }
    PAD.prev=pressed; }
  }catch(e){ if (!padLoop.err){ padLoop.err=1; console.error(e); } } })();
window.addEventListener('gamepadconnected', e=>{ PAD.idx=e.gamepad.index; if (typeof toast==='function') toast('Manette connectée : '+(e.gamepad.id||'').split('(')[0]); });
// ---------- onglet Touches ----------
const REBIND={on:false,act:null,pad:false};
function openKeys(){ const b=$('mkeysL'); b.innerHTML='';
  for (const [k,label] of ACTIONS){ const r=document.createElement('div'); r.className='krow';
    r.innerHTML=`<span>${label}</span><button data-a="${k}" data-t="k">${keyName(OPT.keys[k])}</button><button data-a="${k}" data-t="p">${PADN[OPT.pad[k]]||'—'}</button>`; b.appendChild(r); }
  b.querySelectorAll('button').forEach(x=>x.onclick=()=>{ REBIND.on=true; REBIND.act=x.dataset.a; REBIND.pad=x.dataset.t==='p'; x.textContent=REBIND.pad?'Appuie sur un bouton…':'Appuie sur une touche…'; });
  show('mkeys'); }
function rebindDone(v){ const a=REBIND.act; if (REBIND.pad){ for (const k in OPT.pad) if (OPT.pad[k]===v) OPT.pad[k]=OPT.pad[a]; OPT.pad[a]=v; }
  else { for (const k in OPT.keys) if (OPT.keys[k]===v) OPT.keys[k]=OPT.keys[a]; OPT.keys[a]=v; }
  REBIND.on=false; saveOpt(); openKeys(); }
document.addEventListener('keydown', e=>{ if (!REBIND.on || REBIND.pad) return; e.preventDefault(); e.stopPropagation(); if (e.key==='Escape' && false) return; rebindDone(e.key); }, true);
(()=>{ const m=document.createElement('div'); m.className='modal'; m.id='mkeys'; m.style.zIndex=27;
  m.innerHTML='<div class="box" style="width:560px"><h2>Touches</h2><div id="padTest" class="small" style="background:#0006;border-radius:6px;padding:6px 8px;margin-bottom:8px;font-family:monospace">Manette : aucune</div><div class="krow small"><span>Action</span><span>Clavier</span><span>Manette</span></div><div id="mkeysL"></div><p style="display:flex;justify-content:space-between;margin:12px 0 0"><button id="mkeysR">Rétablir par défaut</button><button id="mkeysOk">OK</button></p></div>';
  document.body.appendChild(m);
  $('mkeysOk').onclick=()=>{ REBIND.on=false; hide('mkeys'); };
  $('mkeysR').onclick=()=>{ OPT.keys=Object.fromEntries(ACTIONS.map(a=>[a[0],a[2]])); OPT.pad=Object.fromEntries(ACTIONS.map(a=>[a[0],a[3]])); saveOpt(); openKeys(); };
  const b=document.createElement('button'); b.textContent='Touches'; b.onclick=openKeys; $('ofull').parentElement.insertBefore(b,$('ofull')); })();

// testeur de manette en direct (Options > Touches)
setInterval(()=>{ const el=$('padTest'); if (!el || !$('mkeys').classList.contains('on')) return; const gp=padNow();
  if (!gp){ el.textContent='Manette : aucune détectée (appuie sur un bouton de la manette)'; return; }
  const p=padState(gp); const on=p.map((v,i)=>v?(PADN[i]||('#'+i)):null).filter(Boolean);
  el.innerHTML=`Manette : ${gp.id.split('(')[0]} · disposition ${gp.mapping||'non standard'} · ${gp.buttons.length} boutons, ${gp.axes.length} axes<br>Boutons : ${on.join(', ')||'—'}<br>Sticks : ${gp.axes.map(a=>a.toFixed(1)).join(' ')}`; }, 100);
