"use strict";
// ======================= SOURIS : trait de déplacement, glisser-déposer, attaque glissée, portées au survol =======================
st.path=null; st.drag=null; st.dragAtk=null;
const lineCol = () => tintOf('O')[2];
// --- trait qui suit la souris ---
function updatePath(t){
  const u=st.sel; if (!u || st.mode!=='move' || !st.R) return;
  const k=t.x+','+t.y, R=st.R; if (!st.path || !st.path.length || st.path[0][0]!==u.x || st.path[0][1]!==u.y) st.path=[[u.x,u.y]];
  if (!R[k]) return;
  const i=st.path.findIndex(([a,b])=>a===t.x&&b===t.y);
  if (i>=0){ st.path=st.path.slice(0,i+1); return; }
  const last=st.path[st.path.length-1], left=Math.max(0,mvOf(u)-(u.mvUsed||0));
  const c=costFor(U(u),t.x,t.y);
  if (dist(last[0],last[1],t.x,t.y)===1 && c!=null && pathCost(u,st.path)+c<=left) st.path.push([t.x,t.y]);
  else st.path=pathTo(R,t.x,t.y);
}
// meilleure case pour attaquer e : la fin du trait si elle convient, sinon la case la plus protectrice
function attackSpotFor(u,e){
  if (isIndirect(u)) return targetsFrom(u,u.x,u.y).includes(e) ? [u.x,u.y] : null;
  const ok=r=>r && r.end && !r.load && targetsFrom(u,r.x,r.y,(r.x!==u.x||r.y!==u.y)||(u.mvUsed||0)>0).includes(e);
  const last=st.path&&st.path.length?st.path[st.path.length-1]:null;
  if (last && ok(st.R[last[0]+','+last[1]])) return last;
  let best=null;
  for (const k in st.R){ const r=st.R[k]; if (!ok(r)) continue; const sc=stars({...u,x:r.x,y:r.y})*10 - r.c;
    if (!best || sc>best[2]) best=[r.x,r.y,sc]; }
  return best?[best[0],best[1]]:null;
}
// --- dessin du trait par-dessus la carte ---
const _drawFrame = drawFrame;
drawFrame = function(c, s){ _drawFrame(c, s);
  if (s.mode!=='move' || !s.path || s.path.length<2 || !G || G.turn!=='O') return;
  const sc=T*VIEW.scale; c.save(); c.lineCap='round'; c.lineJoin='round';
  const pts=s.path.map(([x,y])=>[(x+.5)*sc,(y+.5)*sc]);
  for (const [w,col] of [[sc*.32,'#000a'],[sc*.2,lineCol()]]){ c.strokeStyle=col; c.lineWidth=w; c.beginPath(); pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y)); c.stroke(); }
  const [ex,ey]=pts[pts.length-1]; c.fillStyle=lineCol(); c.strokeStyle='#000a'; c.lineWidth=sc*.06; c.beginPath(); c.arc(ex,ey,sc*.2,0,7); c.fill(); c.stroke();
  if (s.dragAtk && s.dragAtk.spot){ const [ax,ay]=s.dragAtk.spot, e=s.dragAtk.e; c.strokeStyle='#ff5050'; c.lineWidth=sc*.08; c.setLineDash([sc*.15,sc*.1]);
    c.beginPath(); c.moveTo((ax+.5)*sc,(ay+.5)*sc); c.lineTo((e.x+.5)*sc,(e.y+.5)*sc); c.stroke(); c.setLineDash([]); }
  c.restore();
};
// --- portées au survol d'une unité (la sienne ou une ennemie visible) ---
let rangeCache={key:null,m:[]};
const _computeMarks = computeMarks;
computeMarks = function(){ _computeMarks();
  if (st.mode!=='idle' || !st.hover || !G || G.over || st.busy) return;
  const u=unitAt(st.hover.x,st.hover.y); if (!u) return;
  if (u.side!=='O' && !visibleSet('O').has(u.x+','+u.y)) return;
  const key=u.id+':'+u.x+','+u.y+':'+G.day+G.turn+':'+(u.mvUsed||0)+':'+G.units.length;
  if (rangeCache.key!==key){ const R=reach(u), m=[], hit={}; const mine=u.side==='O';
    for (const k in R) if (R[k].end) m.push([k, mine?'rgba(90,160,255,.28)':'rgba(255,170,90,.26)']);
    const ranged=U(u).rng[1]>1; const [a,b]=ranged?rngAt(u,u.x,u.y):U(u).rng;
    if (b>0){ const from = ranged ? [[u.x,u.y]] : Object.values(R).filter(r=>r.end).map(r=>[r.x,r.y]);
      for (const [fx,fy] of from) for (let y=fy-b;y<=fy+b;y++) for (let x=fx-b;x<=fx+b;x++){ const d=dist(x,y,fx,fy); if (inMap(x,y) && d>=a && d<=b && !(R[x+','+y]&&R[x+','+y].end)) hit[x+','+y]=1; } }
    for (const k in hit) m.push([k,'rgba(255,60,60,.22)']);
    rangeCache={key,m}; }
  st.marks=st.marks.concat(rangeCache.m);
};
// --- prévision pendant l'attaque glissée ---
const _placeBubble = placeBubble;
placeBubble = function(){
  if (!st.dragAtk || !st.dragAtk.spot) return _placeBubble();
  const b=$('bubble'), u=st.sel, e=st.dragAtk.e, [sx,sy]=st.dragAtk.spot;
  const f=forecast(u,e,sx,sy); const lo=Math.min(disp(e.hp),Math.floor(f.lo/10)), hi=Math.min(disp(e.hp),Math.ceil(f.hi/10));
  b.innerHTML=`<b>−${lo} à −${hi} PV</b>${f.chi?`<br><span class="m">riposte −${Math.floor(f.clo/10)} à −${Math.ceil(f.chi/10)}</span>`:'<br><span class="m">pas de riposte</span>'}`;
  const r=cv.getBoundingClientRect(), w=$('mapwrap').getBoundingClientRect();
  b.style.display='block'; b.style.left=(r.left-w.left+$('mapwrap').scrollLeft+(e.x+.5)*T*VIEW.scale - b.offsetWidth/2)+'px';
  b.style.top=(r.top-w.top+$('mapwrap').scrollTop+e.y*T*VIEW.scale - b.offsetHeight - 6)+'px';
};
// --- glisser-déposer ---
const canAct = () => G && !G.over && !st.busy && G.turn==='O' && !anyModal();
cv.addEventListener('mousedown', e=>{
  if (e.button!==0 || !canAct()) return;
  const t=tileFromEvent(e); if (!inMap(t.x,t.y)) return; const u=unitAt(t.x,t.y);
  if (!(st.mode==='idle'||st.mode==='move')) return;
  if (st.sel && st.mode==='move' && st.R && (st.R[t.x+','+t.y]||{}).load) return; // clic sur un transport : on embarque, on ne le sélectionne pas
  if (u && u.side==='O' && !u.done){ if (st.sel!==u){ st.sel=u; st.R=reach(u); st.mode='move'; sfx('select'); st.justSel=true; } else st.justSel=false;
    st.path=[[u.x,u.y]]; st.drag={u,x0:t.x,y0:t.y,moved:false}; refresh(); }
});
cv.addEventListener('mousemove', e=>{
  if (!G || st.mode!=='move' || !st.sel) return;
  const t=tileFromEvent(e); if (!inMap(t.x,t.y)) return;
  if (st.drag && (t.x!==st.drag.x0 || t.y!==st.drag.y0)) st.drag.moved=true;
  const o=unitAt(t.x,t.y);
  if (st.drag && o && o.side!=='O' && visibleSet('O').has(o.x+','+o.y) && canHit(st.sel,o)){
    const spot=attackSpotFor(st.sel,o); st.dragAtk={e:o,spot};
    if (spot && (spot[0]!==st.sel.x||spot[1]!==st.sel.y)){ const last=st.path&&st.path[st.path.length-1]; if (!last||last[0]!==spot[0]||last[1]!==spot[1]) st.path=pathTo(st.R,spot[0],spot[1]); }
    return; }
  st.dragAtk=null;
  // en glisser-déposer, hors de la zone : le trait va vers la case accessible la plus proche de la souris
  if (st.drag && st.R && !(st.R[t.x+','+t.y]||{}).end){ let b=null;
    for (const k in st.R){ const r=st.R[k]; if (!r.end || (unitAt(r.x,r.y) && unitAt(r.x,r.y)!==st.sel)) continue; const d=Math.hypot(r.x-t.x,r.y-t.y); if (!b||d<b.d) b={r,d}; }
    if (b){ st.path=pathTo(st.R,b.r.x,b.r.y); st.dragNear=[b.r.x,b.r.y]; return; } }
  st.dragNear=null; updatePath(t);
});
let suppressClick=false;
window.addEventListener('mouseup', async e=>{
  const d=st.drag; if (!d || e.button!==0) return; st.drag=null;
  if (!d.moved) return; // simple clic : géré par le clic normal
  suppressClick=true; setTimeout(()=>suppressClick=false, 50);
  if (!canAct() || st.mode!=='move' || st.sel!==d.u){ st.dragAtk=null; return; }
  const t=tileFromEvent(e), u=d.u, A=st.dragAtk; st.dragAtk=null;
  if (A && A.spot && unitAt(t.x,t.y)===A.e){ // attaque glissée : on se place, puis on confirme
    const [sx,sy]=A.spot; if (sx!==u.x||sy!==u.y){ st.path = st.path && st.path.length && st.path[st.path.length-1][0]===sx && st.path[st.path.length-1][1]===sy ? st.path : pathTo(st.R,sx,sy);
      const cost=pathCost(u,st.path); st.pending={x:u.x,y:u.y,mv:u.mvUsed||0}; u.mvUsed=(u.mvUsed||0)+cost; st.busy=true; await animMove(u,st.path); st.busy=false; }
    else st.pending={x:u.x,y:u.y,mv:u.mvUsed||0};
    st.path=null; st.mode='action'; st.R=null;
    const f=forecast(u,A.e,u.x,u.y); const lo=Math.min(disp(A.e.hp),Math.floor(f.lo/10)), hi=Math.min(disp(A.e.hp),Math.ceil(f.hi/10));
    showMenu([[`Attaquer (−${lo} à −${hi} PV)`,()=>doAttack(u,A.e),'red'],['Annuler',()=>cancel()]]); refresh(); return; }
  st.justSel=false;
  if (typeof guideTileOK==='function' && !guideTileOK(t.x,t.y)){ st.dragNear=null; cancel(); return; } // tutoriel : seule la case demandée
  let r=st.R && st.R[t.x+','+t.y];
  if (r && r.end){ await moveTo(t.x,t.y); return; }
  // relâché hors de la zone : l'unité va à la case accessible la plus proche de la souris
  if (st.dragNear){ const [nx,ny]=st.dragNear; st.dragNear=null; st.path=pathTo(st.R,nx,ny); await moveTo(nx,ny); return; }
  if (st.path && st.R) for (let i=st.path.length-1;i>0;i--){ const [px,py]=st.path[i], q=st.R[px+','+py]; if (q && q.end && !unitAt(px,py)){ st.path=st.path.slice(0,i+1); await moveTo(px,py); return; } }
  cancel();
});
cv.addEventListener('click', e=>{ if (suppressClick){ suppressClick=false; e.stopImmediatePropagation(); } }, true);
// le simple survol en mode déplacement dessine aussi le trait

// clic en dehors d'un menu : il se ferme
document.addEventListener('mousedown', e=>{
  const m=$('menu'); if (m.style.display==='flex' && !m.contains(e.target) && e.target!==cv && G && st.mode==='action'){
    if (st.sel && !st.sel.atkN && st.pending) waitUnit(); else if (st.sel && !st.pending && !st.sel.atkN) cancel(); }
  const md=e.target.classList && e.target.classList.contains('modal') ? e.target : null;
  if (md && ['mprod','mopt','mhelp','mtab','mkeys','mrevs'].includes(md.id)) hide(md.id);
}, true);
