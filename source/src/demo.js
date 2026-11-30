"use strict";
// ======================= FOND ANIMÉ DES MENUS : une partie IA contre IA, lente et muette =======================
// règles : cartes déjà rencontrées (arc 1 au premier lancement), aucun pouvoir ni dialogue, changement de carte toutes les 8 à 10 journées
const DEMO={G:null, tc:null, timer:null, days:9, canvas:null, ctx:null, buf:null, scale:2, frame:0, mv:null, fx:[], fade:{}};
const DEMO_SCREENS=['mtitle','mslots','mdiff','march','msetup','mreplay','mending','mopt'];
const ARC1=['M1','M2A','M2B','M3A','M3B','M4A','M4B','M5A','M5B','M6','M7A','M7B'];
function demoMaps(){ return ['D1','D2','D3','D4']; } // 4 cartes exclusives au fond des menus, une par saison
// on prête le monde du fond au moteur le temps d'une action, sans rien toucher à la vraie partie
const HOOKS=['stat','onLog','onGameEnd','barkCapture','onCapture','barkPanne','barkPower','onWreck','fxPush','archiveAdd'];
function withDemo(fn){
  const keep={G, tc:terrainCanvas, td:terrainDirty, sc:VIEW.scale}, saved={};
  for (const h of HOOKS){ saved[h]=window[h]; window[h]=()=>{}; }
  G=DEMO.G; terrainCanvas=DEMO.tc; terrainDirty=!DEMO.tc;
  try{ return fn(); } catch(e){ DEMO.G=null; } finally{ DEMO.tc=terrainCanvas; G=keep.G; terrainCanvas=keep.tc; terrainDirty=keep.td; VIEW.scale=keep.sc; for (const h of HOOKS) window[h]=saved[h]; }
}
function demoNew(){
  const maps=demoMaps(), id=maps[Math.floor(Math.random()*maps.length)], F=FORCES[id]||FORCES.M1;
  const gos=['varenko','kessler','serena','veyne','pip'], gas=['brune','odran','tobias','gaspard','corwin'], pal=1+Math.floor(Math.random()*3);
  const army=(side)=>F[side].filter(([f])=>UNITS[`${side}-${f}-${pal}`]);
  const keep=G;
  try{ newGame({map:id, season:(MAPS[id]&&MAPS[id].demo)||'printemps', fog:false, genO:gos[Math.floor(Math.random()*5)], genA:gas[Math.floor(Math.random()*5)],
    palO:pal, palA:pal, fundsO:F.f[0], fundsA:F.f[1], armyO:army('O'), armyA:army('A'), mods:{}}); DEMO.G=G; } finally { G=keep; }
  DEMO.tc=null; DEMO.days=8+Math.floor(Math.random()*3); DEMO.mv=null; DEMO.fx=[]; DEMO.fade={};
  withDemo(()=>startTurn('O'));
}
// une action à la fois, pour que ça se regarde : l'unité roule case par case, puis agit
const DSTEP=150; // ms par case
function demoStep(){
  if (DEMO.mv) return; // déplacement en cours
  if (!DEMO.G || DEMO.G.over || DEMO.G.day>DEMO.days) demoNew();
  withDemo(()=>{
    const side=G.turn; const list=G.units.filter(u=>u.side===side&&!u.done).sort((a,b)=>(isIndirect(b)-isIndirect(a))||(U(b).cost-U(a).cost));
    if (!list.length){ const before=new Set(G.units.map(u=>u.id)); aiProduce(side);
      for (const u of G.units) if (!before.has(u.id)) DEMO.fade[u.id]=performance.now();
      endTurn(); return; }
    const u=list[0]; const {best}=aiPlan(u); const [dx,dy]=best.dest;
    let path=[[u.x,u.y]]; if (dx!==u.x||dy!==u.y){ const R=reach(u); path=R[dx+','+dy]?pathTo(R,dx,dy):[[u.x,u.y],[dx,dy]]; }
    DEMO.mv={u, path, t0:performance.now(), best};
  });
}
// fin du trajet : l'unité arrive et agit (attaque, capture)
function demoArrive(){
  const {u,path,best}=DEMO.mv; DEMO.mv=null;
  if (!G.units.includes(u)) return;
  const [dx,dy]=path[path.length-1]; u.x=dx; u.y=dy;
  if (best.act==='attack' && best.tgt && G.units.includes(best.tgt)){ const t=best.tgt, now=performance.now();
    DEMO.fx.push({x:t.x,y:t.y,t0:now,k:'hit'}); attack(u,t);
    if (!G.units.includes(t)) DEMO.fx.push({x:t.x,y:t.y,t0:now+120,k:'boom'});
    if (!G.units.includes(u)) DEMO.fx.push({x:u.x,y:u.y,t0:now+260,k:'boom'}); }
  else if (best.act==='capture') capture(u);
  u.done=true;
}
function demoDraw(){
  if (!DEMO.G || !DEMO.canvas.classList.contains('on')) return;
  DEMO.frame++;
  withDemo(()=>{
    const W=window.innerWidth, H=window.innerHeight, need=Math.max(W/(G.W*T), H/(G.H*T)); const s=Math.max(1,Math.ceil(need));
    if (DEMO.buf.width!==G.W*T || DEMO.buf.height!==G.H*T){ DEMO.buf.width=G.W*T; DEMO.buf.height=G.H*T; }
    if (DEMO.canvas.width!==G.W*T*s){ DEMO.canvas.width=G.W*T*s; DEMO.canvas.height=G.H*T*s; }
    VIEW.scale=s; const now=performance.now();
    // unité en mouvement : position interpolée le long du chemin
    let anim=null; if (DEMO.mv){ const {u,path,t0}=DEMO.mv, k=(now-t0)/DSTEP, i=Math.floor(k);
      if (i>=path.length-1 || !G.units.includes(u)) demoArrive();
      else { const f=k-i, [ax,ay]=path[i], [bx,by]=path[i+1]; if (bx!==ax) u.face=bx<ax?'L':'R'; anim={u,px:Math.round((ax+(bx-ax)*f)*T),py:Math.round((ay+(by-ay)*f)*T)}; } }
    // unités qui viennent d'être produites : apparition en fondu
    const fading=G.units.filter(u=>DEMO.fade[u.id] && now-DEMO.fade[u.id]<600); const keep=G.units; G.units=G.units.filter(u=>!fading.includes(u));
    const sd={buf:DEMO.buf, marks:[], frame:DEMO.frame, hover:null, sel:null, anim};
    const og=ORIGHT; ORIGHT=true; try{ _drawFrameRaw(DEMO.ctx, sd); } finally { ORIGHT=og; G.units=keep; }
    const c=DEMO.ctx, Z=T*s; c.imageSmoothingEnabled=false;
    for (const u of fading){ c.globalAlpha=Math.min(1,(now-DEMO.fade[u.id])/600); c.drawImage(unitSprite(u,false),u.x*Z,u.y*Z,Z,Z); }
    c.globalAlpha=1;
    // éclairs d'impact et explosions
    DEMO.fx=DEMO.fx.filter(e=>now-e.t0<700);
    for (const e of DEMO.fx){ const k=(now-e.t0)/(e.k==='boom'?700:300); if (k<0||k>1) continue; const cx=(e.x+.5)*Z, cy=(e.y+.5)*Z;
      if (e.k==='hit'){ c.fillStyle=`rgba(255,250,220,${.8*(1-k)})`; c.fillRect(e.x*Z,e.y*Z,Z,Z); }
      else { for (const [r,col] of [[1,'255,200,80'],[.65,'255,120,40'],[.35,'255,255,210']]){ c.fillStyle=`rgba(${col},${(1-k)*.9})`; c.beginPath(); c.arc(cx,cy,Z*.75*r*(.4+k),0,7); c.fill(); }
        for (let i=0;i<8;i++){ const an=i*Math.PI/4+e.x, d=Z*(.3+k*.9); c.fillStyle=`rgba(80,60,50,${1-k})`; c.fillRect(cx+Math.cos(an)*d-Z*.06, cy+Math.sin(an)*d-Z*.06, Z*.12, Z*.12); } } }
  });
}
const _drawFrameRaw = drawFrame;
(()=>{ const c=document.createElement('canvas'); c.id='bgdemo'; document.body.insertBefore(c, document.body.firstChild);
  DEMO.canvas=c; DEMO.ctx=c.getContext('2d'); DEMO.buf=document.createElement('canvas'); })();
function demoActive(){ if (OPT.demo===false || $('mhq').classList.contains('on')) return false;
  const on=DEMO_SCREENS.filter(id=>$(id).classList.contains('on')); if (!on.length) return false;
  if (on.length===1 && on[0]==='mopt' && G && !G.over) return false; // options ouvertes en pleine partie
  return true; }
setInterval(()=>{ const on=demoActive(); DEMO.canvas.classList.toggle('on',on); document.body.classList.toggle('demo',on);
  if (on && !DEMO.timer){ DEMO.timer=setInterval(demoStep, 300); if (!DEMO.G) demoNew(); }
  if (!on && DEMO.timer){ clearInterval(DEMO.timer); DEMO.timer=null; } }, 300);
(function dl(){ demoDraw(); requestAnimationFrame(dl); })();
// option pour le couper
(()=>{ const l=document.createElement('label'); l.style.cssText='display:block;margin-top:10px';
  l.innerHTML='<input type="checkbox" id="odemo"> Partie animée derrière les menus';
  const t=$('otuto').parentElement; t.parentElement.insertBefore(l, t.nextSibling); })();
{ const _b=$('bopt').onclick; $('bopt').onclick=()=>{ _b(); $('odemo').checked=OPT.demo!==false; };
  $('tOpt').onclick=()=>$('bopt').onclick();
  const _o=$('ookay').onclick; $('ookay').onclick=()=>{ OPT.demo=$('odemo').checked; _o(); }; }

// réduire le menu titre pour regarder la bataille du fond (sans assombrissement) ; un clic le fait revenir
(()=>{ const b=document.createElement('button'); b.id='bmini'; b.textContent='▾ Regarder la bataille'; document.body.appendChild(b);
  const upd=()=>{ b.textContent=document.body.classList.contains('mini')?'▴ Revenir au menu':'▾ Regarder la bataille'; b.style.display=$('mtitle').classList.contains('on')&&DEMO.canvas.classList.contains('on')?'block':'none'; };
  b.onclick=e=>{ e.stopPropagation(); document.body.classList.toggle('mini'); upd(); };
  $('mtitle').addEventListener('click', e=>{ if (document.body.classList.contains('mini')){ document.body.classList.remove('mini'); upd(); } });
  setInterval(()=>{ if (!$('mtitle').classList.contains('on')) document.body.classList.remove('mini'); upd(); }, 300); })();
