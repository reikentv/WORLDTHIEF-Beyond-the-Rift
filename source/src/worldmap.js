"use strict";
// ======================= ÉCRAN UNIQUE : état-major + carte de campagne évolutive =======================
// arc 0 : Ostral seul ; arc 1 : Aldaria et la Faille ; arcs 2 et 3 : dézoom, de nouvelles régions sortent du brouillard
const WS=5;                                   // pixels par case de la carte du monde
const WMA={W:236,H:124}, WMO={W:160,H:90};    // Aldaria, Ostral
// lieux (cases) : les missions rejouées reprennent le lieu d'origine
const PLACE = {
 P1:[132,40],P2:[104,58],P3:[72,38],P4:[34,46],
 M0:[200,52],M1:[190,62],M2A:[186,40],M2B:[182,80],M3A:[176,100],M3B:[172,26],M4A:[164,14],M4B:[166,62],M5A:[156,74],M5B:[162,92],M6:[154,50],M7A:[150,22],M7B:[150,106],M8:[196,74],
 M9A:[138,34],M9B:[132,84],M10:[126,58],M10bis:[120,98],M11A:[108,110],M11B:[112,40],M12A:[116,20],M12B:[100,90],M13:[190,62],M14A:[98,64],M14B:[90,104],M15A:[90,24],M15B:[104,48],M16A:[80,44],M16B:[84,72],M16C:[74,16],M17A:[176,100],M17B:[88,86],M18:[156,74],
 M19A:[182,80],M19B:[50,98],M20:[58,60],M20bis:[62,82],M21A:[154,50],M21B:[38,40],M22A:[24,74],M22B:[198,30],M22C:[206,44],M23:[210,58],
 F1:[18,50],F2:[34,58],F3:[22,36],F4:[212,48],F5:[206,52],
 LAB:[168,36],ATL:[140,68],STE:[30,110],SUJ:[44,20]};
const PLACEN = {M2B:'Moulins de Ferrand',M19A:'Ruines de Ferrand',M5A:'Hautbrune',M18:'Hautbrune',M1:'Tête de pont',M13:'Tête de pont',M3A:'Port de Valmoor',M17A:'Port de Valmoor',M6:'Forges de Grell',M21A:'Forges de Grell'};
const REG = [{n:"LES RIVES DE L'AUBE",x0:146,x1:236},{n:'LES VALLÉES DE HAUTEVAL',x0:66,x1:150},{n:'LE DOMAINE ROYAL',x0:0,x1:70}]; // arcs 1, 2, 3
const FAILLE_A=[214,46], FAILLE_O=[12,46];
// ---------- génération (bruit déterministe) ----------
function rng(seed){ return ()=>{ seed|=0; seed=seed+0x6D2B79F5|0; let t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
function vnoise(W,H,sc,seed){ const r=rng(seed), gw=Math.ceil(W/sc)+3, gh=Math.ceil(H/sc)+3, g=[]; for (let i=0;i<gw*gh;i++) g.push(r());
  const out=new Float32Array(W*H); const sm=f=>f*f*(3-2*f);
  for (let y=0;y<H;y++){ const fy=y/sc, y0=fy|0, ty=sm(fy-y0); for (let x=0;x<W;x++){ const fx=x/sc, x0=fx|0, tx=sm(fx-x0);
    const a=g[y0*gw+x0]*(1-tx)+g[y0*gw+x0+1]*tx, b=g[(y0+1)*gw+x0]*(1-tx)+g[(y0+1)*gw+x0+1]*tx; out[y*W+x]=a*(1-ty)+b*ty; } }
  return out; }
function genWorld(kind){
  const D = kind==='A'?WMA:WMO, W=D.W, H=D.H, seed=kind==='A'?11:29;
  const n1=vnoise(W,H,22,seed), n2=vnoise(W,H,8,seed+1), n3=vnoise(W,H,3,seed+2), hg=vnoise(W,H,11,seed+3), fo=vnoise(W,H,6,seed+4), lk=vnoise(W,H,3,seed+5);
  const land=new Uint8Array(W*H);
  for (let y=0;y<H;y++) for (let x=0;x<W;x++){ const i=y*W+x, n=n1[i]*.6+n2[i]*.3+n3[i]*.1;
    const e = kind==='A' ? 1-((x-120)/118)**2-((y-62)/70)**2 : 1-((x-80)/84)**2-((y-45)/50)**2; land[i] = n*.55+e*.75>.62 ? 1:0; }
  // les lieux sont toujours sur la terre
  const P = kind==='A' ? Object.entries(PLACE).filter(([k])=>k[0]!=='P') : Object.entries(PLACE).filter(([k])=>k[0]==='P');
  for (const [,[px,py]] of P) for (let dy=-6;dy<=6;dy++) for (let dx=-6;dx<=6;dx++){ const x=px+dx, y=py+dy; if (x>=0&&y>=0&&x<W&&y<H&&dx*dx+dy*dy<=30) land[y*W+x]=1; }
  const F=kind==='A'?FAILLE_A:FAILLE_O; for (let dy=-14;dy<=14;dy++) for (let dx=-12;dx<=12;dx++){ const x=F[0]+dx, y=F[1]+dy; if (x>=0&&y>=0&&x<W&&y<H && (dx/11)**2+(dy/13)**2+n3[y*W+x]*.3<1.1) land[y*W+x]=1; }
  const lakes = kind==='A' ? [[130,48,6,4],[96,36,4,3],[60,86,5,3],[176,40,4,3],[150,92,5,3],[30,54,3,2],[118,96,3,2],[72,30,4,3],[44,96,3,2],[104,82,4,2],[140,24,3,2],[164,62,3,2],[186,86,4,3],[80,60,3,3],[52,36,3,2],[126,72,3,2]] : [[90,30,3,2],[54,62,3,2]];
  const lake=new Uint8Array(W*H);
  for (const [lx,ly,rx,ry] of lakes) for (let y=ly-ry-2;y<=ly+ry+2;y++) for (let x=lx-rx-2;x<=lx+rx+2;x++){ if (x<0||y<0||x>=W||y>=H) continue; const i=y*W+x;
    if (((x-lx)/rx)**2+((y-ly)/ry)**2+lk[i]*.5<1.2 && land[i] && !P.some(([,[px,py]])=>Math.abs(px-x)<4&&Math.abs(py-y)<4)) lake[i]=1; }
  const c=document.createElement('canvas'); c.width=W*WS; c.height=H*WS; const x=c.getContext('2d'); const im=x.createImageData(W*WS,H*WS), d=im.data;
  const col=(i,cx,cy)=>{ const k=(cx*5+cy*3)%3;
    if (!land[i]){ if (kind==='O') return [[40,44,56],[46,50,62],[52,56,68]][k]; let near=false; for (let dy=-2;dy<=2&&!near;dy++) for (let dx=-2;dx<=2;dx++){ const xx=cx+dx, yy=cy+dy; if (xx>=0&&yy>=0&&xx<W&&yy<H&&land[yy*W+xx]){ near=true; break; } }
      return near?[34,74,160]:((cx*3+cy*7)%11?[28,62,140]:[50,96,190]); }
    if (lake[i]){ let inner=true; for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ const xx=cx+dx, yy=cy+dy; if (!(xx>=0&&yy>=0&&xx<W&&yy<H&&lake[yy*W+xx])) inner=false; } return inner?[60,110,210]:[90,150,236]; }
    let edge=false; for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ const xx=cx+dx, yy=cy+dy; if (!(xx>=0&&yy>=0&&xx<W&&yy<H&&land[yy*W+xx])) edge=true; }
    if (kind==='O') return edge?[120,112,96]:[[118,110,96],[128,120,104],[108,100,88]][k];
    if (edge) return [222,206,150];
    if (cy<16) return (cx+cy)%3?[220,232,236]:[200,214,222];
    if (cx>=150) return [[92,160,62],[104,176,70],[84,148,56]][k];
    if (cx>=70) return [[120,150,60],[132,162,66],[110,140,54]][k];
    return [[150,128,64],[162,140,70],[140,118,58]][k]; };
  for (let cy=0;cy<H;cy++) for (let cx=0;cx<W;cx++){ const v=col(cy*W+cx,cx,cy);
    for (let j=0;j<WS;j++) for (let i=0;i<WS;i++){ const p=((cy*WS+j)*W*WS+cx*WS+i)*4; d[p]=v[0]; d[p+1]=v[1]; d[p+2]=v[2]; d[p+3]=255; } }
  x.putImageData(im,0,0);
  const K='#1a1424';
  // rivière
  const riv = kind==='A' ? [[214,80],[200,74],[170,82],[140,70],[110,76],[80,68],[50,74],[20,66]] : [[150,60],[120,66],[96,58],[70,64],[40,58]];
  for (let s=0;s<riv.length-1;s++){ const [ax,ay]=riv[s], [bx,by]=riv[s+1]; for (let t=0;t<30;t++){ const px=ax+(bx-ax)*t/30, py=ay+(by-ay)*t/30, qx=ax+(bx-ax)*(t+1)/30, qy=ay+(by-ay)*(t+1)/30;
    if (land[(py|0)*W+(px|0)] && land[(qy|0)*W+(qx|0)]){ x.strokeStyle=kind==='O'?'#5c5446':'#3c6ed2'; x.lineWidth=7; x.beginPath(); x.moveTo(px*WS,py*WS); x.lineTo(qx*WS,qy*WS); x.stroke();
      if (kind==='A'){ x.strokeStyle='#5a96ec'; x.lineWidth=3; x.beginPath(); x.moveTo(px*WS,py*WS); x.lineTo(qx*WS,qy*WS); x.stroke(); } } } }
  // reliefs et forêts
  for (let cy=2;cy<H-3;cy+=3) for (let cx=2;cx<W-3;cx+=3){ const i=cy*W+cx; if (!land[i] || !land[(cy+1)*W+cx+2]) continue; let wet=false;
    for (let dy=-2;dy<=3;dy++) for (let dx=-1;dx<=4;dx++){ const xx=cx+dx, yy=cy+dy; if (xx>=0&&yy>=0&&xx<W&&yy<H&&lake[yy*W+xx]) wet=true; } if (wet) continue;
    if (P.some(([,[px,py]])=>Math.abs(px-cx)<3&&Math.abs(py-cy)<3)) continue;
    const X=cx*WS, Y=cy*WS;
    if (hg[i]>.76){ x.fillStyle=K; x.beginPath(); x.moveTo(X-1,Y+11); x.lineTo(X+7,Y-3); x.lineTo(X+15,Y+11); x.fill(); x.fillStyle=kind==='O'?'#7a7264':'#968470'; x.beginPath(); x.moveTo(X,Y+10); x.lineTo(X+7,Y-2); x.lineTo(X+14,Y+10); x.fill();
      x.fillStyle=kind==='O'?'#a8a090':'#f4f2ee'; x.beginPath(); x.moveTo(X+4,Y+2); x.lineTo(X+7,Y-2); x.lineTo(X+10,Y+2); x.fill(); }
    else if (fo[i]>.72){ x.fillStyle=K; x.beginPath(); x.arc(X+4,Y+4,5,0,7); x.fill(); x.fillStyle=kind==='O'?'#4a3e30':cx<70?'#82502a':'#2e7038'; x.beginPath(); x.arc(X+4,Y+4,4,0,7); x.fill(); } }
  return {c,W,H,land};
}
// ---------- état ----------
const WM={A:null,O:null, view:{cx:0,cy:0,z:1}, anim:null, fogA:{}, hover:null, drag:null, raf:false, final:null};
function wmArc(){ if (inPrologue()) return 0; const iA2=ROUTE.indexOf('#ARC2'), iA3=ROUTE.indexOf('#ARC3'); return C.step<iA2?1:C.step<iA3?2:3; }
const placeOf = id => PLACE[id] || PLACE[realMission(id)] || null;
const nameOf = id => (MIS[id]?MIS[id][0]:id);
function regionRect(arc){ // rectangle découvert (pixels du monde)
  if (arc<=0) return {x0:0,y0:0,x1:WMO.W*WS,y1:WMO.H*WS};
  const x0=REG[Math.min(arc,3)-1].x0; return {x0:x0*WS, y0:0, x1:WMA.W*WS, y1:WMA.H*WS}; }
function curRect(arc){ if (arc<=0) return regionRect(0); const r=REG[arc-1]; return {x0:r.x0*WS,y0:0,x1:r.x1*WS,y1:WMA.H*WS}; }
function canvasSize(){ const c=$('wm'); const r=c.getBoundingClientRect(); const dpr=window.devicePixelRatio||1; const w=Math.max(10,Math.round(r.width*dpr)), h=Math.max(10,Math.round(r.height*dpr)); if (c.width!==w||c.height!==h){ c.width=w; c.height=h; } return {w,h}; }
function fitView(rect){ const {w,h}=canvasSize(); const z=Math.min(w/(rect.x1-rect.x0), h/(rect.y1-rect.y0)); return {cx:(rect.x0+rect.x1)/2, cy:(rect.y0+rect.y1)/2, z}; }
function clampView(v, arc){ const R=WM.final?regionRect(3):regionRect(arc), {w,h}=canvasSize(); const zmin=Math.min(w/(R.x1-R.x0), h/(R.y1-R.y0));
  v.z=Math.max(zmin, Math.min(4, v.z)); const hw=w/2/v.z, hh=h/2/v.z;
  v.cx = (R.x1-R.x0)<=hw*2 ? (R.x0+R.x1)/2 : Math.max(R.x0+hw, Math.min(R.x1-hw, v.cx));
  v.cy = (R.y1-R.y0)<=hh*2 ? (R.y0+R.y1)/2 : Math.max(R.y0+hh, Math.min(R.y1-hh, v.cy)); return v; }
// lieux joués dans l'ordre (sans le prologue pour la carte d'Aldaria)
function wmPath(kind){ const done=C.done.filter(id=>(kind==='O')===/^P/.test(id) && placeOf(id)); return done; }
function arcOfMission(id){ const m=MIS[id]; return m?Math.min(3,Math.max(0,m[1]===4?3:m[1])):1; }
// options affichées comme « choix » sur la carte
function wmChoices(){ const s=nodeNow(); if (!s) return []; if (s==='#FIN') return C.ending?[C.ending.F]:[]; if (Array.isArray(s)) return nodeOptions(s); if (s[0]==='#') return []; return [realMission(s)]; }
// ---------- dessin ----------
function wmDraw(){
  if (!$('mhq').classList.contains('on')){ WM.raf=false; return; }
  requestAnimationFrame(wmDraw);
  const cvs=$('wm'), x=cvs.getContext('2d'), {w,h}=canvasSize(); const t=performance.now();
  let arc=wmArc(); let kind=arc===0?'O':'A'; let fogNew=null, fade=1;
  if (WM.anim){ const a=WM.anim, k=Math.min(1,(t-a.t0)/a.dur), e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
    if (a.type==='traverse'){ // Ostral aspiré par la Faille, puis Aldaria
      if (k<.5){ kind='O'; const q=k/.5; WM.view={cx:a.o.cx+(FAILLE_O[0]*WS-a.o.cx)*q, cy:a.o.cy+(FAILLE_O[1]*WS-a.o.cy)*q, z:a.o.z*(1+q*q*6)}; fade=1-q; }
      else { kind='A'; const q=(k-.5)/.5; const s={cx:FAILLE_A[0]*WS,cy:FAILLE_A[1]*WS,z:a.to.z*5}; WM.view={cx:s.cx+(a.to.cx-s.cx)*q, cy:s.cy+(a.to.cy-s.cy)*q, z:s.z+(a.to.z-s.z)*q}; fade=q; } }
    else { WM.view={cx:a.from.cx+(a.to.cx-a.from.cx)*e, cy:a.from.cy+(a.to.cy-a.from.cy)*e, z:a.from.z+(a.to.z-a.from.z)*e}; fogNew=a.fog; fade=1; WM.fogK=1-e; }
    if (k>=1){ const done=a.done; WM.anim=null; WM.fogK=0; $('wmSkip').style.display='none'; if (done) done(); } }
  const v=WM.view; const W0=kind==='O'?WM.O:WM.A; x.imageSmoothingEnabled=false; x.fillStyle=kind==='O'?'#14121a':'#0a1430'; x.fillRect(0,0,w,h);
  x.save(); x.globalAlpha=fade; x.translate(w/2,h/2); x.scale(v.z,v.z); x.translate(-v.cx,-v.cy);
  x.drawImage(W0.c,0,0);
  const S=WS, sz=1/v.z;
  // zone conquise
  const done=wmPath(kind); const conq=wmConquest(kind,done); if (conq) x.drawImage(conq,0,0);
  // la Faille : elle grandit d'un arc à l'autre (refermée en fin F4)
  { const F=kind==='O'?FAILLE_O:FAILLE_A, fx=F[0]*S, fy=F[1]*S; const closed=WM.final&&WM.final==='F4'; const r=(kind==='O'?5:(WM.final?11:[0,6,8,10][Math.max(1,arc)]))*S*(closed?.35:1);
    for (let i=6;i>0;i--){ x.fillStyle=closed?`rgb(${60+i*12},${50+i*8},${70+i*10})`:`rgb(${60+i*20},${20+i*8},${140+i*16})`; x.beginPath(); x.ellipse(fx,fy,r*i/6,r*1.4*i/6,0,0,7); x.fill(); }
    if (!closed){ const sp=t/900; x.strokeStyle='#d8b4ff'; x.lineWidth=2*sz+1; for (let a=0;a<6;a++){ const an=sp+a*Math.PI/3; x.beginPath(); x.arc(fx,fy,r*.6,an,an+.9); x.stroke(); } x.fillStyle='#f4e4ff'; x.beginPath(); x.ellipse(fx,fy,r*.22,r*.32,0,0,7); x.fill(); } }
  // brouillard des régions pas encore atteintes
  if (kind==='A' && !WM.final){ const R=regionRect(arc); if (R.x0>0){ x.fillStyle='rgba(12,10,20,.975)'; x.fillRect(-50,-50,R.x0+50,WMA.H*S+100); wmFogEdge(x,R.x0); }
    if (fogNew!=null && WM.fogK>0){ const Rn=regionRect(fogNew), Ro=regionRect(fogNew-1); x.fillStyle=`rgba(12,10,20,${.975*WM.fogK})`; x.fillRect(Rn.x0,-50,Ro.x0-Rn.x0,WMA.H*S+100); } }
  // repères
  const ch=wmChoices().filter(id=>((kind==='O')===/^P/.test(id))); const pulse=(Math.sin(t/300)+1)/2;
  const lbl=(px,py,txt,colr,bg)=>{ x.font=`bold ${Math.round(12*sz+2)}px sans-serif`; const tw=x.measureText(txt).width, pad=5*sz;
    x.fillStyle=bg; x.strokeStyle=colr; x.lineWidth=1.5*sz; x.beginPath(); x.roundRect(px-tw/2-pad,py,tw+pad*2,16*sz+2,4*sz); x.fill(); x.stroke(); x.fillStyle=colr; x.textAlign='center'; x.fillText(txt,px,py+12*sz+1); x.textAlign='left'; };
  const sq=(px,py,c,r)=>{ x.fillStyle='#1a1424'; x.fillRect(px-r-1.5*sz,py-r-1.5*sz,2*r+3*sz,2*r+3*sz); x.fillStyle=c; x.fillRect(px-r,py-r,2*r,2*r); };
  const R=regionRect(arc); const all=Object.keys(PLACE).filter(id=>(kind==='O')===/^P/.test(id) && MIS[id] && !/^F/.test(id));
  WM.marks=[];
  const ALLM=OPT.admin&&OPT.allMis;
  const taken=new Map(); for (const id of [...done,...ch]){ const p=placeOf(id); if (p) taken.set(p[0]+','+p[1],1); }
  for (const id of all){ const p=PLACE[id]; let px=p[0]*S; const py=p[1]*S; if (kind==='A' && !WM.final && px<R.x0 && !ALLM) continue;
    const isDone=done.includes(id); if (isDone || ch.includes(id)) continue;
    // missions des arcs suivants : cachées
    if (kind==='A' && !WM.final && arcOfMission(id)>arc && !ALLM) continue;
    if (!ALLM && C.done.some(d=>d!==id && PLACE[d] && PLACE[d][0]===p[0]&&PLACE[d][1]===p[1])) continue;
    if (ALLM){ const k=p[0]+','+p[1], n=taken.get(k)||0; px+=n*12*sz; taken.set(k,n+1); } // triche : missions au même endroit, légèrement décalées
    // embranchement : la mission qu'on n'a pas prise devient une croix rouge (Aldaria)
    if (wmSkipped(id)){ const cr=(w,c)=>{ x.strokeStyle=c; x.lineWidth=w; x.lineCap='round'; x.beginPath(); const r=4.5*sz+2; x.moveTo(px-r,py-r); x.lineTo(px+r,py+r); x.moveTo(px+r,py-r); x.lineTo(px-r,py+r); x.stroke(); };
      cr(5*sz+2,'#1a1424'); cr(2.6*sz+1,'#e0463a'); x.lineCap='butt';
      if (v.z>=1.6) lbl(px,py+7*sz+3,PLACEN[id]||nameOf(id),'#e08070','rgba(30,10,14,.75)'); WM.marks.push({id,px,py,kind:'rate'}); continue; }
    sq(px,py,'#7a7684',4*sz+2); if (v.z>=1.6) lbl(px,py+7*sz+3,PLACEN[id]||nameOf(id),'#b8b4c4','rgba(20,14,30,.75)'); WM.marks.push({id,px,py,kind:'futur'}); }
  for (const id of done){ const p=placeOf(id), px=p[0]*S, py=p[1]*S; sq(px,py,'#7a5ad8',4*sz+2);
    { const ck=(w,c)=>{ x.strokeStyle=c; x.lineWidth=w; x.lineCap='round'; x.lineJoin='round'; x.beginPath(); x.moveTo(px-3.5*sz,py); x.lineTo(px-1*sz,py+3*sz); x.lineTo(px+4.5*sz,py-4*sz); x.stroke(); };
      ck(4.5*sz,'#1a1424'); ck(2.2*sz,'#f4f0ff'); x.lineCap='butt'; }
    if (v.z>=1.6) lbl(px,py+7*sz+3,PLACEN[id]||nameOf(id),'#c8b8ff','rgba(20,14,30,.8)'); WM.marks.push({id,px,py,kind:'fait'}); }
  for (const id of ch){ const p=placeOf(id); if (!p) continue; const px=p[0]*S, py=p[1]*S;
    for (const [r,a] of [[14,1],[19,.55],[24,.25]]){ x.strokeStyle=`rgba(240,200,80,${a*(.6+.4*pulse)})`; x.lineWidth=3*sz+1; x.beginPath(); x.arc(px,py,(r+pulse*3)*sz+r*.4,0,7); x.stroke(); }
    sq(px,py,'#d84a3a',5*sz+2); lbl(px,py+14*sz+8,nameOf(id),'#ffde78','rgba(40,26,10,.92)'); WM.marks.push({id,px,py,kind:'choix'}); }
  // noms de régions (vue d'ensemble)
  if (kind==='A' && v.z<1.6){ const fs=Math.round(20*sz+4); x.font=`bold ${fs}px sans-serif`; x.textAlign='center';
    REG.forEach((g,i)=>{ if (!WM.final && i+1>arc) return; const w=g.n.split(' '), h=Math.ceil(w.length/2); const lines=[w.slice(0,h).join(' '), w.slice(h).join(' ')];
      // fixe, sur la mer au sud de la région : sous la côte la plus basse de la bande
      // fixe, sur la mer : la plus grande étendue d'eau de la région, au plus près de son centre
      if (g.sy==null){ const L=WM.A.land, Wc=WM.A.W, Hc=WM.A.H, c0=(g.x0+g.x1)/2; let best=null;
        for (const [bw,bh] of [[44,12],[36,11],[30,10]]){ if (best) break;
          const wet=(X,Y)=>{ for (let yy=Y; yy<Y+bh; yy++) for (let xx=X; xx<X+bw; xx++) if (xx<0||yy<0||xx>=Wc||yy>=Hc||L[yy*Wc+xx]) return false; return true; };
          for (let Y=0; Y+bh<=Hc; Y++) for (let X=Math.max(0,g.x0-8); X+bw<=Math.min(Wc,g.x1+8); X+=2) if (wet(X,Y)){ const d=Math.abs(X+bw/2-c0)+Math.abs(Y+bh/2-Hc/2)*.3; if (!best||d<best.d) best={d,x:X+bw/2,y:Y+bh/2-1}; } }
        g.sx=best?best.x:c0; g.sy=best?best.y:5; }
      const cx=g.sx*S;
      lines.forEach((ln,j)=>{ const y=g.sy*S+(j-.5)*fs*1.1+fs*.35; x.fillStyle='rgba(20,14,30,.7)'; x.fillText(ln,cx+2*sz,y+2*sz); x.fillStyle='rgba(255,255,255,.62)'; x.fillText(ln,cx,y); }); });
    x.textAlign='left'; }
  if (kind==='O' && v.z<2){ x.font=`bold ${Math.round(24*sz+4)}px sans-serif`; x.textAlign='center'; x.fillStyle='rgba(255,255,255,.5)'; x.fillText("OSTRAL",80*S,10*S); x.textAlign='left'; }
  x.restore();
  $('wmZ').textContent = WM.final ? 'Toute Aldaria' : kind==='O' ? 'Ostral' : `Vue ${v.z<1.2?"d'ensemble":'rapprochée'} · zoom ×${v.z.toFixed(1)}`;
}
function wmFogEdge(x,x0){ for (let y=0;y<WMA.H*WS;y+=WS*2){ const k=Math.sin(y*.05)*6+Math.sin(y*.013)*10; x.fillStyle='rgba(12,10,20,.6)'; x.fillRect(x0,y,WS*(3+((k+16)/6|0)),WS*2); } }
const WMC={key:null,c:null};
function wmConquest(kind,done){ const key=kind+done.join(','); if (WMC.key===key) return WMC.c; const W0=kind==='O'?WM.O:WM.A; if (!W0) return null;
  const c=document.createElement('canvas'); c.width=W0.W*WS; c.height=W0.H*WS; const x=c.getContext('2d'); const m=new Uint8Array(W0.W*W0.H);
  for (const id of done){ const [px,py]=placeOf(id); for (let dy=-15;dy<=15;dy++) for (let dx=-15;dx<=15;dx++){ const X=px+dx, Y=py+dy; if (X<0||Y<0||X>=W0.W||Y>=W0.H||dx*dx+dy*dy>225||!W0.land[Y*W0.W+X]) continue; m[Y*W0.W+X]=1; } }
  x.fillStyle='rgba(150,70,255,.5)'; for (let y=0;y<W0.H;y++) for (let X=0;X<W0.W;X++){ if (m[y*W0.W+X]) x.fillRect(X*WS,y*WS,WS,WS); }
  WMC.key=key; WMC.c=c; return c; }
// ---------- interactions ----------
function wmPick(ev){ const c=$('wm'), r=c.getBoundingClientRect(), dpr=window.devicePixelRatio||1, v=WM.view, {w,h}=canvasSize();
  const mx=(ev.clientX-r.left)*dpr, my=(ev.clientY-r.top)*dpr; const wx=(mx-w/2)/v.z+v.cx, wy=(my-h/2)/v.z+v.cy;
  let best=null; for (const m of WM.marks||[]){ const d=Math.hypot(m.px-wx,m.py-wy)*v.z; if (d<22*dpr && (!best||(m.kind==='choix')>(best.kind==='choix')||((m.kind==='choix')===(best.kind==='choix')&&d<best.d))) best={...m,d}; } return {best,mx,my,wx,wy}; }
function wmTip(ev){ const {best}=wmPick(ev); const tip=$('wmTip'); if (!best || WM.anim){ tip.style.display='none'; $('wm').style.cursor=''; return; }
  const id=best.id, m=MIS[id]; const og=best.kind==='choix'?oGenFor(id):null, ag=best.kind==='choix'?aGenFor(id):null;
  tip.innerHTML = `<div class="small">${best.kind==='choix'?'PROCHAIN LIEU':best.kind==='fait'?'MISSION ACCOMPLIE':best.kind==='rate'?'NON CHOISIE':'PLUS TARD'}${OPT.admin&&OPT.allMis&&best.kind!=='choix'?' · <span style="color:var(--gold)">Triche : clic pour la jouer</span>':''} · ${SEASONN[m[5]]||''}</div><b>${nameOf(id)}</b>${og?`<div style="color:#c8b8ff">${GEN[og].n} contre ${NOMS[ag]||ag}</div><div style="color:var(--gold)">Clic pour lancer la mission</div>`:''}`;
  const wr=$('wmWrap').getBoundingClientRect(); tip.style.display='block'; tip.style.left=Math.min(wr.width-tip.offsetWidth-6, ev.clientX-wr.left+16)+'px'; tip.style.top=Math.max(6, ev.clientY-wr.top-tip.offsetHeight-8)+'px';
  $('wm').style.cursor = best.kind==='choix'?'pointer':''; }
function wmLaunch(id){ if (WM.final || !id) return; const s=nodeNow(); if (Array.isArray(s)) C.chosen[C.step]=id; hide('mhq'); startMission(id); }
(()=>{ const c=$('wm');
  c.addEventListener('wheel', e=>{ if (WM.anim) return; e.preventDefault(); const {mx,my,wx,wy}=wmPick(e), {w,h}=canvasSize(); const v=WM.view; const nz=v.z*(e.deltaY<0?1.15:1/1.15);
    v.z=nz; v.cx=wx-(mx-w/2)/v.z; v.cy=wy-(my-h/2)/v.z; clampView(v,wmArc()); }, {passive:false});
  c.addEventListener('mousedown', e=>{ if (WM.anim){ wmSkipAnim(); return; } WM.drag={x:e.clientX,y:e.clientY,cx:WM.view.cx,cy:WM.view.cy,moved:false}; c.classList.add('drag'); });
  window.addEventListener('mousemove', e=>{ if (WM.drag){ const dpr=window.devicePixelRatio||1; const dx=(e.clientX-WM.drag.x)*dpr/WM.view.z, dy=(e.clientY-WM.drag.y)*dpr/WM.view.z; if (Math.abs(dx)+Math.abs(dy)>2) WM.drag.moved=true;
      WM.view.cx=WM.drag.cx-dx; WM.view.cy=WM.drag.cy-dy; clampView(WM.view,wmArc()); } else if ($('mhq').classList.contains('on')) wmTip(e); });
  window.addEventListener('mouseup', e=>{ const d=WM.drag; WM.drag=null; c.classList.remove('drag'); if (!d || d.moved || !$('mhq').classList.contains('on')) return;
    const {best}=wmPick(e); if (best && best.kind==='choix' && !WM.final) wmLaunch(best.id);
    else if (best && OPT.admin && OPT.allMis && !WM.final){ hide('mhq'); REPLAY=true; startMission(best.id); } });
  c.addEventListener('dblclick', ()=>wmRecenter());
  // tactile : glisser pour déplacer, pincer pour zoomer
  let pin=null; c.addEventListener('touchstart', e=>{ if (e.touches.length===2){ const [a,b]=e.touches; pin={d:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY), z:WM.view.z}; } }, {passive:true});
  c.addEventListener('touchmove', e=>{ if (pin && e.touches.length===2){ const [a,b]=e.touches; WM.view.z=pin.z*Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)/pin.d; clampView(WM.view,wmArc()); e.preventDefault(); } }, {passive:false});
  c.addEventListener('touchend', ()=>{ pin=null; });
  $('wmIn').onclick=()=>{ WM.view.z*=1.3; clampView(WM.view,wmArc()); }; $('wmOut').onclick=()=>{ WM.view.z/=1.3; clampView(WM.view,wmArc()); };
  $('wmCenter').onclick=()=>wmRecenter(); $('wmSkip').onclick=()=>wmSkipAnim();
})();
function wmRecenter(){ const arc=wmArc(); WM.view=clampView(fitView(curRect(arc)),arc); }
function wmSkipAnim(){ if (!WM.anim) return; WM.anim.t0=-1e9; }
function wmEnsure(){ if (!WM.A){ WM.A=genWorld('A'); WM.O=genWorld('O'); } }
// ---------- ouverture de l'écran ----------
openHQ = function(){
  playMusic('menu'); ORIGHT=true; hide('mtitle'); hide('mroute'); hide('mend');
  wmEnsure(); const s=nodeNow(), arc=wmArc();
  $('hqArc').textContent = s==='#FIN' ? ARC_NOM[4] : ARC_NOM[arc];
  // généraux
  const box=$('hqGens'); box.innerHTML='';
  for (const g of [...OGENS, ...(C.st.corwin==='allie'?['corwin']:[])]){
    const v=C.loy[g], d=C.last[g]||0, stt=C.st[g], ok=stt==='ok'||stt==='allie';
    const lab = ok ? etat(v) : {captif:'Captif',mort:'Mort',traitre:'Passé à l\'ennemi',renvoye:'Renvoyé',deserte:'Déserteur',abandonne:'Abandonné'}[stt]||stt;
    box.insertAdjacentHTML('beforeend',`<div class="hg${ok?'':' off'}"><img src="${pimg(g,ok?'neutre':'tristesse')}"><div class="c"><b>${NOMS[g]}${g==='pip'&&C.f.pipEmancipe?' (émancipé)':''}</b><span>${lab} ${d>0?'<i class="upa">▲</i>':d<0?'<i class="dna">▼</i>':''}</span><div class="bar"><i style="width:${ok?v:0}%"></i></div></div></div>`); }
  $('hqRes').textContent = arc===0 ? 'Ostral s\'éteint. La foule a faim, et Moll cherche une issue.' : C.resist>=6?'La résistance s\'organise partout.':C.resist>=3?'La résistance s\'organise.':C.resist<=-3?'Les villages hésitent à se battre.':'Aldaria tient bon.';
  $('hqRev').textContent = `Révélations (${C.revs.length})`; $('hqRev').style.display = arc===0?'none':'';
  $('hqDiff').textContent = 'Difficulté : '+DIFF[C.diff].n;
  $('hqReplay').style.display = (archivesReal().fins||[]).length ? '' : 'none';
  // fiches de la colonne de droite
  const ch=wmChoices(), cards=$('hqCards'); cards.innerHTML='';
  $('hqNext').textContent = ch.length>1 ? 'CHOISIS LE PROCHAIN LIEU' : s==='#FIN' ? 'MISSION FINALE' : 'PROCHAINE MISSION';
  for (const id of ch){ const m=MIS[id]; const og=oGenFor(id), ag=aGenFor(id);
    const card=document.createElement('div'); card.tabIndex=0; card.className='rc'+(id.endsWith('C')||/^M(10|20)$/.test(id)?' secret':'');
    const tag = /^P/.test(id)?'Prologue · mission '+id[1] : /^M(10|20)$/.test(id)?'⛓ Libération':id.endsWith('C')?'★ Mission secrète':SIDE_TAG[id]?SIDE_TAG[id]:/^F/.test(id)?'Mission finale':ch.length>1?'Lieu '+id.slice(-1):'Mission';
    card.innerHTML=`<div class="rt">${tag}</div><b>${m[0]}</b><div class="rg"><img src="${portrait(og)}"><span>contre</span>${GEN[ag]&&GEN[ag].none?`<span class="m">${NOMS[ag]||GEN[ag].n}</span>`:`<img src="${pimg(ag)}">`}</div>
      <div class="small">${GEN[og].n} contre ${NOMS[ag]||ag}<br>${SEASONN[m[5]]}${m[6]?' · Brouillard':''} · ${MAPS[mapFor(id)].grid[0].length} × ${MAPS[mapFor(id)].grid.length}</div>`;
    const mini=document.createElement('canvas'); drawMini(mini, mapFor(id), m[5]); card.appendChild(mini);
    if (ch.length===1){ const b=document.createElement('button'); b.className='go'; b.textContent='Lancer la mission ▸'; card.appendChild(b); }
    card.onclick=()=>wmLaunch(id); card.onmouseenter=()=>{ const p=placeOf(id); if (p && !WM.anim){ const a=wmArc(); WM.view.cx=p[0]*WS; WM.view.cy=p[1]*WS; clampView(WM.view,a); } };
    cards.appendChild(card); }
  show('mhq'); saveC();
  // vue : animation au changement d'arc, sinon cadrage sur l'arc en cours
  requestAnimationFrame(()=>{ canvasSize(); const seen=C.f.wmArc==null?arc:C.f.wmArc; const to=clampView(fitView(curRect(arc)),arc);
    if (arc>seen && arc===1){ WM.view=fitView(regionRect(0)); WM.anim={type:'traverse',t0:performance.now(),dur:3600,o:{...WM.view},to}; $('wmSkip').style.display='block'; }
    else if (arc>seen){ const from=fitView(curRect(arc-1)); WM.view=from; const all=clampView(fitView(regionRect(arc)),arc);
      WM.anim={type:'dezoom',t0:performance.now(),dur:2600,from,to:all,fog:arc,done:()=>{ WM.anim={type:'zoom',t0:performance.now(),dur:1400,from:{...WM.view},to}; }}; $('wmSkip').style.display='block'; }
    else WM.view=to;
    C.f.wmArc=arc; saveC();
    if (!WM.raf){ WM.raf=true; requestAnimationFrame(wmDraw); } });
  if (arc>=1 && ch.length>1) tuto('route');
};
// l'ancien écran « carte de campagne » n'existe plus : tout passe par l'écran unique
openRoute = async function(){ openHQ(); };
hqGo = function(){ const ch=wmChoices(); if (ch.length) wmLaunch(ch[0]); };
$('hqGo').onclick=()=>hqGo();
// ---------- fin de campagne : dernier dézoom sur toute Aldaria ----------
const _showEnding2 = showEnding;
showEnding = async function(){
  const e=C.ending||computeEnding(); C.ending=e; wmEnsure(); WM.final=e.F;
  openHQ(); $('hqCards').innerHTML='<p class="m">La guerre est finie.</p><p class="small">Clique sur la carte pour lire l\'épilogue.</p>'; $('hqNext').textContent='ÉPILOGUE';
  $('hqArc').textContent = FIN_NOM[e.F]; $('hqRes').textContent='Toute Aldaria, et la trace d\'Ostral sur elle.';
  await new Promise(res=>requestAnimationFrame(()=>{ const all=fitView(regionRect(3)); const from={...WM.view}; WM.anim={type:'zoom',t0:performance.now(),dur:4000,from,to:all}; res(); }));
  await new Promise(res=>{ const go=()=>{ $('wm').removeEventListener('click',go); res(); }; setTimeout(()=>$('wm').addEventListener('click',go),800); setTimeout(go,9000); });
  hide('mhq'); WM.final=null; return _showEnding2();
};

// mission d'un embranchement laissée de côté : une autre mission du même choix a été jouée
function wmSkipped(id){
  if (!C || C.done.includes(id)) return false;
  const bis=id.replace(/bis$/,''), sib=[];
  for (const s of ROUTE) if (Array.isArray(s) && s.includes(id)) sib.push(...s.filter(o=>o!==id));
  if (id!==bis) sib.push(bis); else if (MIS[id+'bis']) sib.push(id+'bis');
  return sib.some(o=>C.done.includes(o));
}
