// ======================= INTRODUCTION : le narrateur, au-dessus d'Ostral, avant les menus =======================
// la première fois, impossible de passer : chaque message reste au moins 4 secondes ; ensuite, « Passer » est proposé
const INTRO = [
  "Ostral. Un empire de fer et de vapeur, bâti sur une terre qui n'a jamais été généreuse. Depuis des siècles, ses forges ne s'éteignent jamais et ses armées ne connaissent pas la défaite.",
  "À sa tête, l'Archonte Malvek. Personne ne se souvient d'un temps où il ne régnait pas. Des générations sont nées, ont servi et sont mortes sous son regard, et lui n'a jamais changé.",
  "Mais les greniers se vident. Les puits tarissent, les champs ne donnent plus rien, et la foule gronde aux portes des villes. Ostral court à sa perte, et ceux qui le savent n'osent pas le dire.",
  "Tu commanderas ses armées. Chaque ordre aura un prix : une vie épargnée, un village brûlé, une parole tenue ou trahie. Ostral se souviendra de chacun de tes choix. Ceux qui te suivent aussi."];
const INTRO_HOLD = 4000;
// trajets de la caméra (en cases de la carte d'Ostral), un par message
const INTRO_CAM = [[[45,30,1.7],[70,38,1.55]],[[80,45,1.6],[100,50,1.75]],[[110,38,1.6],[120,55,1.5]],[[95,48,1.35],[80,45,1.05]]];
(()=>{
  const d=document.createElement('div'); d.id='intro';
  d.style.cssText='position:fixed;inset:0;z-index:200;background:#07060b;display:none;cursor:pointer';
  d.innerHTML=`<canvas id="inC" style="position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated"></canvas>
    <div style="position:absolute;inset:0;background:radial-gradient(ellipse at center,transparent 35%,#07060bdd 100%);pointer-events:none"></div>
    <div style="position:absolute;top:7%;left:0;right:0;text-align:center;font-weight:800;letter-spacing:.35em;color:#d8c8ff;font-size:30px;text-shadow:0 0 18px #8a5aff;opacity:.9">OSTRAL</div>
    <div id="inBox" style="position:absolute;left:50%;bottom:9%;transform:translateX(-50%);width:min(860px,90vw);background:#120e1cee;border:2px solid #6a4ad0;border-radius:14px;padding:20px 26px 30px;box-shadow:0 10px 40px #000">
      <div id="inTxt" style="font-size:19px;line-height:1.55;color:#eee8ff;transition:opacity .6s"></div>
      <div id="inHint" class="small" style="position:absolute;right:16px;bottom:8px;color:#a898c8;opacity:0;transition:opacity .4s">clic ou Espace ▸</div>
      <div id="inDots" style="position:absolute;left:18px;bottom:10px;display:flex;gap:6px"></div></div>
    <button id="inSkip" style="position:absolute;top:18px;right:18px;display:none">Passer l'introduction</button>`;
  document.body.appendChild(d);
})();
function playIntro(){
  return new Promise(res=>{
    wmEnsure(); const W0=WM.O, cv=$('inC'), x=cv.getContext('2d'), box=$('intro');
    const first=!OPT.introSeen; let i=-1, t0=0, ready=false, raf=0, ended=false;
    $('inSkip').style.display = first ? 'none' : 'block';
    $('inDots').innerHTML=INTRO.map(()=>'<i style="width:8px;height:8px;border-radius:50%;background:#3a3050;display:block"></i>').join('');
    const draw=now=>{ if (ended) return; raf=requestAnimationFrame(draw);
      const dpr=devicePixelRatio||1, w=cv.width=Math.round(innerWidth*dpr), h=cv.height=Math.round(innerHeight*dpr);
      const cam=INTRO_CAM[Math.max(0,i)]||INTRO_CAM[0], k=Math.min(1,(now-t0)/9000), e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
      const [a,b]=cam, cx=(a[0]+(b[0]-a[0])*e)*WS, cy=(a[1]+(b[1]-a[1])*e)*WS, z=(a[2]+(b[2]-a[2])*e)*Math.max(w/(WMO.W*WS),h/(WMO.H*WS));
      x.imageSmoothingEnabled=false; x.fillStyle='#14121a'; x.fillRect(0,0,w,h);
      x.save(); x.translate(w/2,h/2); x.scale(z,z); x.translate(-cx,-cy); x.drawImage(W0.c,0,0); x.restore();
      // fumée des forges : un voile qui dérive
      x.fillStyle=`rgba(20,14,30,${.18+.08*Math.sin(now/1400)})`; x.fillRect(0,0,w,h); };
    const show=()=>{ i++; if (i>=INTRO.length) return end();
      t0=performance.now(); ready=!first; const tx=$('inTxt'); tx.style.opacity=0;
      setTimeout(()=>{ tx.textContent=INTRO[i]; tx.style.opacity=1; },250);
      [...$('inDots').children].forEach((el,j)=>el.style.background=j<=i?'#9a7af0':'#3a3050');
      $('inHint').style.opacity=ready?1:0;
      if (first) setTimeout(()=>{ if (INTRO[i]!=null){ ready=true; $('inHint').style.opacity=1; } }, INTRO_HOLD); };
    const next=e=>{ if (e){ e.preventDefault&&e.preventDefault(); e.stopPropagation&&e.stopPropagation(); } if (ready) show(); };
    const kd=e=>{ if (e.key===' '||e.key==='Enter'){ next(e); } else if (e.key==='Escape' && !first) end(); };
    const pad=setInterval(()=>{ const gp=typeof padNow==='function'?padNow():null; if (!gp) return; const a=gp.buttons[0]&&gp.buttons[0].pressed; if (a && !pad.prev) next(); pad.prev=a; },50);
    function end(){ if (ended) return; ended=true; cancelAnimationFrame(raf); clearInterval(pad); document.removeEventListener('keydown',kd,true);
      box.onclick=null; OPT.introSeen=true; saveOpt(); box.style.transition='opacity .8s'; box.style.opacity=0; setTimeout(()=>{ box.style.display='none'; box.style.opacity=1; res(); },800); }
    $('inSkip').onclick=e=>{ e.stopPropagation(); end(); };
    box.onclick=next; document.addEventListener('keydown',kd,true);
    box.style.display='block'; raf=requestAnimationFrame(draw); show();
  });
}
// au lancement : l'introduction passe avant le premier écran titre
openTitle = (old => { let done=false; return function(){ if (done || navigator.webdriver) return old.apply(this, arguments); done=true;
  try{ playMusic('menu'); }catch(e){}
  playIntro().then(()=>old()); }; })(openTitle);
