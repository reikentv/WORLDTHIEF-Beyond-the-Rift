"use strict";
// ======================= FOND ANIMÉ DES MENUS : une partie IA contre IA, lente et muette =======================
// règles : cartes déjà rencontrées (arc 1 au premier lancement), aucun pouvoir ni dialogue, changement de carte toutes les 8 à 10 journées
const DEMO={G:null, tc:null, timer:null, days:9, canvas:null, ctx:null, buf:null, scale:2, frame:0};
const DEMO_SCREENS=['mtitle','mslots','mdiff','march','msetup','mreplay','mending','mopt'];
const ARC1=['M1','M2A','M2B','M3A','M3B','M4A','M4B','M5A','M5B','M6','M7A','M7B'];
function demoMaps(){ const seen=(archivesReal().cartes||[]).filter(k=>MAPS[k] && !['M22C','F5','M20bis'].includes(k)); return seen.length>=3?seen:ARC1; }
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
  try{ newGame({map:id, season:['printemps','ete','automne','hiver'][Math.floor(Math.random()*4)], fog:false, genO:gos[Math.floor(Math.random()*5)], genA:gas[Math.floor(Math.random()*5)],
    palO:pal, palA:pal, fundsO:F.f[0], fundsA:F.f[1], armyO:army('O'), armyA:army('A'), mods:{}}); DEMO.G=G; } finally { G=keep; }
  DEMO.tc=null; DEMO.days=8+Math.floor(Math.random()*3);
  withDemo(()=>startTurn('O'));
}
// une action à la fois, pour que ça se regarde
function demoStep(){
  if (!DEMO.G || DEMO.G.over || DEMO.G.day>DEMO.days) demoNew();
  withDemo(()=>{
    const side=G.turn; const list=G.units.filter(u=>u.side===side&&!u.done).sort((a,b)=>(isIndirect(b)-isIndirect(a))||(U(b).cost-U(a).cost));
    if (!list.length){ aiProduce(side); endTurn(); return; }
    const u=list[0]; const {best}=aiPlan(u); const [dx,dy]=best.dest;
    if (dx!==u.x) u.face = dx<u.x?'L':'R'; u.x=dx; u.y=dy;
    if (best.act==='attack' && best.tgt && G.units.includes(best.tgt)) attack(u,best.tgt);
    else if (best.act==='capture') capture(u);
    u.done=true;
  });
}
function demoDraw(){
  if (!DEMO.G || !DEMO.canvas.classList.contains('on')) return;
  DEMO.frame++;
  withDemo(()=>{
    const W=window.innerWidth, H=window.innerHeight, need=Math.max(W/(G.W*T), H/(G.H*T)); const s=Math.max(1,Math.ceil(need));
    if (DEMO.buf.width!==G.W*T || DEMO.buf.height!==G.H*T){ DEMO.buf.width=G.W*T; DEMO.buf.height=G.H*T; }
    if (DEMO.canvas.width!==G.W*T*s){ DEMO.canvas.width=G.W*T*s; DEMO.canvas.height=G.H*T*s; }
    VIEW.scale=s; const sd={buf:DEMO.buf, marks:[], frame:DEMO.frame, hover:null, sel:null, anim:null};
    const og=ORIGHT; ORIGHT=true; _drawFrameRaw(DEMO.ctx, sd); ORIGHT=og; });
}
const _drawFrameRaw = drawFrame;
(()=>{ const c=document.createElement('canvas'); c.id='bgdemo'; document.body.insertBefore(c, document.body.firstChild);
  DEMO.canvas=c; DEMO.ctx=c.getContext('2d'); DEMO.buf=document.createElement('canvas'); })();
function demoActive(){ if (OPT.demo===false || $('mhq').classList.contains('on')) return false;
  const on=DEMO_SCREENS.filter(id=>$(id).classList.contains('on')); if (!on.length) return false;
  if (on.length===1 && on[0]==='mopt' && G && !G.over) return false; // options ouvertes en pleine partie
  return true; }
setInterval(()=>{ const on=demoActive(); DEMO.canvas.classList.toggle('on',on); document.body.classList.toggle('demo',on);
  if (on && !DEMO.timer){ DEMO.timer=setInterval(demoStep, 650); if (!DEMO.G) demoNew(); }
  if (!on && DEMO.timer){ clearInterval(DEMO.timer); DEMO.timer=null; } }, 300);
(function dl(){ demoDraw(); requestAnimationFrame(dl); })();
// option pour le couper
(()=>{ const l=document.createElement('label'); l.style.cssText='display:block;margin-top:10px';
  l.innerHTML='<input type="checkbox" id="odemo"> Partie animée derrière les menus';
  const t=$('otuto').parentElement; t.parentElement.insertBefore(l, t.nextSibling); })();
{ const _b=$('bopt').onclick; $('bopt').onclick=()=>{ _b(); $('odemo').checked=OPT.demo!==false; };
  $('tOpt').onclick=()=>$('bopt').onclick();
  const _o=$('ookay').onclick; $('ookay').onclick=()=>{ OPT.demo=$('odemo').checked; _o(); }; }
