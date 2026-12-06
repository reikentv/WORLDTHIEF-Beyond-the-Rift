"use strict";
// ======================= RENDU (style validé de M1) =======================
function hh(x,y,s=0){ let v=(x*374761393+y*668265263+s*2246822519)>>>0; v=Math.imul(v^(v>>>13),1274126177)>>>0; return ((v^(v>>>16))>>>0)/4294967296; }
const TEAMC = {O:['#7a5ad8','#46309a','#b29cf6'], A:['#d83838','#8a1e1e','#f68070'], N:['#b0b0bc','#74747e','#dcdce4']};
// teintes par général : chaque armée garde la famille de couleur de son camp (violets / rouges)
const GTINT = {
  'O:varenko':['#5a2ab8','#2e1270','#9a70e8'], 'O:kessler':['#6a48ff','#3418b8','#b0a0ff'], 'O:serena':['#a68ae4','#6650aa','#dccaf8'],
  'O:veyne':['#7c6c9c','#463a5e','#b4a8c8'], 'O:pip':['#a830d0','#5e1478','#dc86f4'], 'O:pipE':['#a830d0','#5e1478','#dc86f4'], 'O:corwinO':['#4e3478','#26143c','#8066a8'],
  'A:brune':['#b44c30','#6a2414','#e48464'], 'A:corwin':['#8e1e3e','#4e0c20','#cc5c7c'], 'A:odran':['#d23c6e','#821c40','#f28cac'],
  'GRIS':['#8c8a94','#55535c','#c4c2cc'], 'A:emeutiers':['#8c8a94','#55535c','#c4c2cc'], 'A:personne':['#8c8a94','#55535c','#c4c2cc'],
  'A:tobias':['#bc6a2a','#6e3810','#eca474'], 'A:gaspard':['#ec2a1e','#940e08','#ff7c62'] };
function tintKey(side){ if (!side || side==='N') return 'N'; const g=G&&G.gen?G.gen[side]:null; const k=side+':'+g; return GTINT[k]?k:side; }
const tintOf = side => TEAMC[side]||GTINT[tintKey(side)]||TEAMC[tintKey(side)]||TEAMC.N;
const K = '#1a1424';
function pal(){
  const s=G.season;
  if (s==='cendre') return {g:['#8a8270','#968e7a','#a89e88','#746c5c'], tree:['#4a3e30','#5c4c3a','#76644c']}; // Ostral qui meurt : terre grise, arbres morts
  if (s==='hiver') return {g:['#dfe8ee','#eef4f8','#ffffff','#c4d0da'], tree:['#3e6e58','#4f8468','#7aa890'], snow:true};
  if (s==='automne') return {g:['#9aa850','#aab45a','#c0c06a','#808a40'], tree:['#8a5a2a','#b8782e','#e0a040']};
  if (s==='ete') return {g:['#6cb04a','#7cc050','#94d060','#5a9a3e'], tree:['#2e7038','#3c8c48','#62b058']};
  return {g:['#60a840','#70b848','#80c854','#509438'], tree:['#286030','#38804a','#60b054'], flowers:true};
}
// --- sprites ---
const sprCache={};
const SPAL={k:'#1a1424',w:'#f6f2ea',g:'#a8acb4',G:'#62666e',y:'#f0c850',Y:'#a87c20',s:'#f4c494',S:'#c08858',n:'#9a6234',N:'#5c3a1e',c:'#4ef0f0',o:'#ff8a28',O:'#d84818',b:'#5a80c0',d:'#2f7a3a',D:'#58b048',e:'#e8e8f0',v:'#a050f0'};
function spr(name, team, flip, palier){
  if (palier>1 && SPR[name+'_'+palier]){ name=name+'_'+palier; palier=0; }
  const key=name+'|'+team+'|'+(flip?1:0)+'|'+(palier||0);
  if (sprCache[key]) return sprCache[key];
  const rows=SPR[name]||SPR.legion, h=rows.length, w=Math.max(...rows.map(r=>r.length));
  const c=document.createElement('canvas'); c.width=w; c.height=h; const x=c.getContext('2d');
  const tc=TEAMC[team]||GTINT[team]||TEAMC.N; const tp={r:tc[0],R:tc[1],l:tc[2]};
  for (let j=0;j<h;j++) for (let i=0;i<w;i++){ const ch=rows[j][i]||'.'; if (ch==='.') continue;
    x.fillStyle=tp[ch]||SPAL[ch]||'#f0f'; x.fillRect(flip?w-1-i:i,j,1,1); }
  if (palier>1){ // marque de palier (sprites définitifs au lot 3)
    x.fillStyle=K; x.fillRect(flip?11:0,0,palier===2?4:6,4); x.fillStyle='#f0c850';
    for (let p=0;p<palier;p++) x.fillRect((flip?12:1)+p*2,1,1,2); }
  return sprCache[key]=c;
}
// orientation : chaque unité regarde vers l'ennemi, puis dans le sens de son dernier déplacement
function faceLeft(u){ if (u.face) return u.face==='L'; const oR=(typeof ORIGHT==='undefined')?true:ORIGHT; return u.side==='O' ? oR : !oR; }
function unitSprite(u, grey){
  const d=U(u), base=u.machine?'machine':(u.convoy||u.escort)?'convoi':(u.msg&&!U(u).naval)?'messager':SPRITE_OF[d.side][d.fam];
  const tk=G.gen[u.side]==='emeutiers'?'GRIS':tintKey(u.side), left=faceLeft(u);
  const base2 = G.gen[u.side]==='emeutiers' ? (SPRITE_OF.O[d.fam]||base) : base;
  const c=spr(base2, tk, left, (u.machine||u.convoy||u.escort||u.msg)?0:d.pal);
  if (!grey) return c;
  const k='g'+c.width+base2+tk+d.pal+(left?'L':'R'); if (sprCache[k]) return sprCache[k];
  const g=document.createElement('canvas'); g.width=c.width; g.height=c.height; const x=g.getContext('2d'); x.drawImage(c,0,0);
  const im=x.getImageData(0,0,g.width,g.height); for (let i=0;i<im.data.length;i+=4){ const v=(im.data[i]*.3+im.data[i+1]*.59+im.data[i+2]*.11)*.62; im.data[i]=im.data[i+1]=im.data[i+2]=v; }
  x.putImageData(im,0,0); return sprCache[k]=g;
}
// --- terrain ---
let terrainCanvas=null, terrainDirty=true;
const isWaterT = t => ['riviere','mer','pont','port','lac'].includes(t);
function tAt(x,y){ return inMap(x,y)?G.map[y][x]:null; }
function drawTerrain(){
  const W=G.W, H=G.H; const c=terrainCanvas||document.createElement('canvas'); c.width=W*T; c.height=H*T; terrainCanvas=c;
  const x=c.getContext('2d'); const P=pal(); const im=x.createImageData(W*T,H*T); const d=im.data;
  const put=(px,py,col)=>{ if (px<0||py<0||px>=W*T||py>=H*T) return; const i=(py*W*T+px)*4; d[i]=parseInt(col.slice(1,3),16); d[i+1]=parseInt(col.slice(3,5),16); d[i+2]=parseInt(col.slice(5,7),16); d[i+3]=255; };
  const frozen=G.season==='hiver';
  const WAT=frozen?['#c4e4f6','#e2f2fc','#a8d0ea']:['#3878d8','#5ca0f0','#2a64c0'], SEA=['#2c5ec0','#4a7ad8','#224ea8'];
  for (let py=0;py<H*T;py++) for (let px=0;px<W*T;px++){
    const tx=Math.floor(px/T), ty=Math.floor(py/T), t=G.map[ty][tx];
    let col;
    if (t==='riviere'||t==='pont'||t==='port'){ col=WAT[0]; if ((py+(px>>2))%6===0&&hh(px,py,7)<.6) col=WAT[1]; if (hh(px,py,8)<.05) col=WAT[2]; }
    else if (t==='mer'||t==='lac'){ col=SEA[0]; if ((py+(px>>2))%7===0&&hh(px,py,7)<.5) col=SEA[1]; if (hh(px,py,8)<.05) col=SEA[2]; }
    else if (t==='vide'){ col=hh(px,py,3)<.01?'#d0c8ff':'#0a0614'; }
    else if (t==='faille'){ col='#1c0834'; }
    else if (t==='plage'){ col=hh(px,py,5)<.15?'#d8c288':'#e6d49c'; }
    else if (t==='marais'){ col=hh(px,py,5)<.3?(frozen?'#b8c8c4':'#5c7a48'):(frozen?'#ccd8d6':'#6a8a52'); }
    else { const r=hh(px,py); col=P.g[1]; if (r<.18) col=P.g[0]; else if (r>.86) col=P.g[2]; if (hh(px/6|0,py/6|0,3)<.25&&r<.5) col=P.g[0]; }
    put(px,py,col);
  }
  // berges
  for (let ty=0;ty<H;ty++) for (let tx=0;tx<W;tx++){ const t=G.map[ty][tx]; if (!['riviere','mer','pont','port','lac'].includes(t)) continue;
    for (const [dx,dy] of DIRS){ const n=tAt(tx+dx,ty+dy); if (n==null||isWaterT(n)||n==='mer'||n==='riviere') continue;
      for (let i=0;i<T;i++) for (let k=0;k<2;k++){
        const px= dx===1?tx*T+T-1-k : dx===-1?tx*T+k : tx*T+i; const py= dy===1?ty*T+T-1-k : dy===-1?ty*T+k : ty*T+i;
        put(px,py,k===0?(frozen?'#ffffff':'#d2eeff'):(frozen?'#e2f2fc':'#6aa8f0'));
        const qx= dx===1?(tx+1)*T+k : dx===-1?tx*T-1-k : tx*T+i; const qy= dy===1?(ty+1)*T+k : dy===-1?ty*T-1-k : ty*T+i;
        if (!['plage'].includes(n)) put(qx,qy,k===0?'#967448':'#be9e64'); } } }
  // touffes et fleurs
  for (let ty=0;ty<H;ty++) for (let tx=0;tx<W;tx++){ if (G.map[ty][tx]!=='plaine') continue;
    for (let k=0;k<3;k++) if (hh(tx,ty,10+k)<.5){ const cx=tx*T+(hh(tx,ty,20+k)*12|0)+2, cy=ty*T+(hh(tx,ty,30+k)*12|0)+2; put(cx,cy,P.g[3]); put(cx+1,cy-1,P.g[3]); put(cx+2,cy,P.g[3]); }
    if (P.flowers && hh(tx,ty,50)<.35){ const cx=tx*T+(hh(tx,ty,51)*13|0)+1, cy=ty*T+(hh(tx,ty,52)*13|0)+1; put(cx,cy,hh(tx,ty,53)<.5?'#faf078':'#fafafa'); } }
  // routes
  for (let ty=0;ty<H;ty++) for (let tx=0;tx<W;tx++){ const t=G.map[ty][tx]; if (t!=='route') continue;
    const conn=([dx,dy])=>{ const n=tAt(tx+dx,ty+dy); return n && (n==='route'||n==='pont'||TINFO[n].prop); };
    const arms=DIRS.filter(conn);
    const inR=(a,b)=>{ if (a>=3&&a<=12&&b>=3&&b<=12) return true; for (const [dx,dy] of arms){ if (dx===1&&a>=12&&b>=3&&b<=12) return true; if (dx===-1&&a<=3&&b>=3&&b<=12) return true; if (dy===1&&b>=12&&a>=3&&a<=12) return true; if (dy===-1&&b<=3&&a>=3&&a<=12) return true; } return false; };
    for (let b=0;b<T;b++) for (let a=0;a<T;a++){ if (!inR(a,b)) continue; const edge=!(inR(a-1,b)&&inR(a+1,b)&&inR(a,b-1)&&inR(a,b+1));
      const px=tx*T+a, py=ty*T+b; put(px,py, edge?'#ac8c56': hh(px,py,70)<.12?'#e8d096': (frozen?'#e6dcc4':'#d6ba7c')); } }
  // ponts
  for (let ty=0;ty<H;ty++) for (let tx=0;tx<W;tx++){ if (G.map[ty][tx]!=='pont') continue;
    // sens du pont : on suit la file de cases « pont », puis la terre aux extrémités
    const isP=(a,b)=>tAt(a,b)==='pont', land=(a,b)=>tAt(a,b) && !isWaterT(tAt(a,b));
    let vert;
    if (isP(tx,ty-1)||isP(tx,ty+1)) vert = !(isP(tx-1,ty)||isP(tx+1,ty));
    else if (isP(tx-1,ty)||isP(tx+1,ty)) vert = false;
    else vert = land(tx,ty-1) && land(tx,ty+1) && !land(tx-1,ty);
    if (isP(tx,ty-1)||isP(tx,ty+1)){ // file verticale : on vérifie que les bouts touchent la terre en haut/bas
      let a=ty; while(isP(tx,a-1)) a--; let b=ty; while(isP(tx,b+1)) b++;
      if (!(land(tx,a-1)||land(tx,b+1)) && (land(tx-1,ty)||land(tx+1,ty))) vert=false; }
    // pont large (plusieurs files côte à côte) : on soude les files, bords seulement à l'extérieur
    const sideA = vert ? isP(tx-1,ty) : isP(tx,ty-1), sideB = vert ? isP(tx+1,ty) : isP(tx,ty+1);
    const b0 = sideA?0:2, b1 = sideB?T:14;
    for (let b=b0;b<b1;b++) for (let a=0;a<T;a++){ const [px,py]=vert?[tx*T+b,ty*T+a]:[tx*T+a,ty*T+b]; let col='#966234'; if (a%4===0) col='#643e1e'; if ((b===2&&!sideA)||(b===13&&!sideB)) col='#643e1e'; if ((b===3&&!sideA)||(b===12&&!sideB)) col='#be8850'; put(px,py,col); } }
  x.putImageData(im,0,0);
  // faille : tourbillon
  if (G.faille.length){ const cx=G.faille.reduce((a,f)=>a+f[0],0)/G.faille.length*T+8, cy=G.faille.reduce((a,f)=>a+f[1],0)/G.faille.length*T+8;
    for (const [fx,fy] of G.faille) for (let b=0;b<T;b++) for (let a=0;a<T;a++){ const px=fx*T+a, py=fy*T+b; const ang=Math.atan2(py-cy,px-cx), r=Math.hypot(px-cx,py-cy), sw=Math.sin(ang*3+r*.25);
      x.fillStyle= sw>.6?'#c878ff': sw>.2?'#823cd2': sw>-.4?'#46187f':'#1c0834'; if (hh(px,py,60)<.02) x.fillStyle='#ffe6ff'; x.fillRect(px,py,1,1); } }
  // objets hauts triés par y
  for (let ty=0;ty<H;ty++) for (let tx=0;tx<W;tx++){ const t=G.map[ty][tx], X=tx*T, Y=ty*T;
    if (t==='foret') forest(x,tx,ty,P); else if (t==='montagne') mountain(x,X,Y);
    else if (t==='ruines'){ x.fillStyle='#78706a'; x.fillRect(X+3,Y+8,9,6); x.fillRect(X+5,Y+4,3,4); x.fillStyle=K; x.fillRect(X+3,Y+14,9,1); }
    else if (TINFO[t].prop) building(x,t,X,Y,G.own[ty][tx]); }
  terrainDirty=false;
}
function tree(x,cx,cy,r,P){
  x.fillStyle='rgba(20,60,20,.35)'; x.beginPath(); x.ellipse(cx+2,cy+r,r,2,0,0,7); x.fill();
  x.fillStyle='#603c1c'; x.fillRect(cx-1,cy+r-2,2,3);
  x.fillStyle=K; x.beginPath(); x.arc(cx,cy,r+1,0,7); x.fill();
  x.fillStyle=P.tree[0]; x.beginPath(); x.arc(cx,cy,r,0,7); x.fill();
  x.fillStyle=P.tree[1]; x.beginPath(); x.arc(cx-.5,cy-.5,r-1,0,7); x.fill();
  x.fillStyle=P.tree[2]; x.beginPath(); x.arc(cx-1.5,cy-1.5,r/2,0,7); x.fill();
  if (P.snow){ x.fillStyle='#fff'; x.fillRect(cx-2,cy-r,4,1); }
}
function forest(x,tx,ty,P){ const X=tx*T, Y=ty*T; const pts=hh(tx,ty,90)<.5?[[4,5,4],[11,4,4],[8,10,5]]:[[5,4,4],[12,7,4],[5,11,4]]; pts.sort((a,b)=>a[1]-b[1]).forEach(([a,b,r])=>tree(x,X+a,Y+b,r,P)); }
function mountain(x,X,Y){
  x.fillStyle=K; x.beginPath(); x.moveTo(X-1,Y+15); x.lineTo(X+8,Y-5); x.lineTo(X+17,Y+15); x.fill();
  x.fillStyle='#c4b49c'; x.beginPath(); x.moveTo(X+1,Y+14); x.lineTo(X+8,Y-3); x.lineTo(X+8,Y+14); x.fill();
  x.fillStyle='#8a7a64'; x.beginPath(); x.moveTo(X+8,Y-3); x.lineTo(X+15,Y+14); x.lineTo(X+8,Y+14); x.fill();
  x.fillStyle='#f8f8ff'; x.beginPath(); x.moveTo(X+8,Y-3); x.lineTo(X+5,Y+3); x.lineTo(X+8,Y+2); x.lineTo(X+11,Y+3); x.fill();
}
function building(x,t,X,Y,o){
  const os = (o==='A' && G && G.gen && ['emeutiers','personne'].includes(G.gen.A)) ? 'O' : o; // les émeutiers occupent des bâtiments d'Ostral
  const tc=o?GTINT[tintKey(o)]||TEAMC[o]:TEAMC.N; const [c,d,l]=tc;
  x.fillStyle='rgba(20,30,20,.35)'; x.fillRect(X+4,Y+13,14,3);
  const box=(a,b,w,h,col)=>{ x.fillStyle=K; x.fillRect(X+a-1,Y+b-1,w+2,h+2); x.fillStyle=col; x.fillRect(X+a,Y+b,w,h); };
  if (t==='entrepot'){ // entrepôt d'armes : hangar bas, caisses et canons
    box(1,5,14,10,'#9a8a70'); x.fillStyle=K; x.fillRect(X,Y+3,16,3); x.fillStyle=c; x.fillRect(X+1,Y+4,14,1);
    x.fillStyle='#2a2430'; x.fillRect(X+5,Y+9,6,6); x.fillStyle='#c8a060'; x.fillRect(X+1,Y+11,3,3); x.fillRect(X+12,Y+11,3,3);
    x.fillStyle=K; x.fillRect(X+1,Y+12,3,1); x.fillRect(X+12,Y+12,3,1); x.fillStyle='#5a5a66'; x.fillRect(X+2,Y+7,4,1); x.fillRect(X+10,Y+7,4,1); return; }
  if (t==='ville'){ box(3,6,10,9,'#f0e4c8'); x.fillStyle=K; x.beginPath(); x.moveTo(X,Y+7); x.lineTo(X+8,Y-2); x.lineTo(X+16,Y+7); x.fill();
    x.fillStyle=c; x.beginPath(); x.moveTo(X+2,Y+6); x.lineTo(X+8,Y); x.lineTo(X+14,Y+6); x.fill(); x.fillStyle='#6e4624'; x.fillRect(X+7,Y+10,2,5); x.fillStyle='#5a82c8'; x.fillRect(X+4,Y+8,2,2); x.fillRect(X+10,Y+8,2,2); return; }
  if (t==='qg'){
    if (os==='O'){ box(1,9,14,6,'#9698aa'); x.fillStyle=K; x.beginPath(); x.moveTo(X+4,Y+9); x.lineTo(X+6,Y-6); x.lineTo(X+10,Y-6); x.lineTo(X+12,Y+9); x.fill();
      x.fillStyle=c; x.beginPath(); x.moveTo(X+5,Y+8); x.lineTo(X+7,Y-5); x.lineTo(X+9,Y-5); x.lineTo(X+11,Y+8); x.fill(); x.fillStyle='#4ef0f0'; [0,3,6].forEach(k=>x.fillRect(X+8,Y+k,1,1)); x.fillRect(X+7,Y-9,1,2); return; }
    box(2,3,12,12, '#b8b2a8'); x.fillStyle='#7c766e'; x.fillRect(X+2,Y+11,12,4); x.fillStyle='#46281a'; x.fillRect(X+6,Y+9,4,6);
    for (const tx of [0,12]){ x.fillStyle=K; x.fillRect(X+tx-1,Y-3,6,19); x.fillStyle='#dcd6cc'; x.fillRect(X+tx,Y-2,4,17); x.fillStyle=c; x.beginPath(); x.moveTo(X+tx-1,Y-2); x.lineTo(X+tx+2,Y-8); x.lineTo(X+tx+5,Y-2); x.fill(); }
    x.fillStyle=K; x.fillRect(X+7,Y-9,1,10); x.fillStyle=c; x.fillRect(X+8,Y-9,4,3); return; }
  if (t==='caserne'){ box(0,6,16,9, os==='O'?'#9698aa':'#aa7846'); x.fillStyle=c; x.fillRect(X,Y+3,16,4); x.fillStyle=l; x.fillRect(X+2,Y+3,12,1); x.fillStyle='#3c3232'; x.fillRect(X+5,Y+10,6,5); x.fillStyle=K; x.fillRect(X+15,Y-4,1,10); x.fillStyle=c; x.fillRect(X+16,Y-4,4,3); return; }
  if (t==='usine'){ box(0,5,16,10, os==='O'?'#82849a':'#966e50'); x.fillStyle=c; x.fillRect(X,Y+4,16,3); x.fillStyle=K; x.fillRect(X+1,Y-4,4,9); x.fillStyle=os==='O'?'#9698aa':'#aa5038'; x.fillRect(X+2,Y-3,2,8);
    x.fillStyle='rgba(200,200,210,.8)'; x.beginPath(); x.arc(X+4,Y-7,3,0,7); x.fill(); x.fillStyle=os==='O'?'#4ef0f0':'#ffb040'; x.fillRect(X+6,Y+9,5,5); return; }
  if (t==='base'){ // piste d'envol, petit hangar et tour de contrôle
    x.fillStyle=K; x.fillRect(X-1,Y+10,18,6); x.fillStyle='#5c5e68'; x.fillRect(X,Y+11,16,4); x.fillStyle='#f4f4f4'; for (let i=1;i<16;i+=4) x.fillRect(X+i,Y+13,2,1);
    x.fillStyle=c; x.fillRect(X,Y+11,1,4); x.fillRect(X+15,Y+11,1,4);
    box(1,4,8,6, os==='O'?'#8c8e9c':'#a88a64'); x.fillStyle=c; x.fillRect(X+1,Y+3,8,2); x.fillStyle='#2a2430'; x.fillRect(X+3,Y+6,4,4);
    box(12,-2,3,12,'#b8bac4'); x.fillStyle=K; x.fillRect(X+10,Y-5,7,4); x.fillStyle=l; x.fillRect(X+11,Y-4,5,2); x.fillStyle=c; x.fillRect(X+13,Y-7,1,2); return; }
  if (t==='port'){ x.fillStyle='#8a5a2e'; x.fillRect(X+1,Y+9,14,4); x.fillStyle=K; x.fillRect(X+1,Y+13,14,1); box(4,3,8,6,'#e0d4b8'); x.fillStyle=c; x.fillRect(X+3,Y+1,10,3); x.fillStyle=K; x.fillRect(X+12,Y-3,1,6); return; }
}
// --- dessin d'une frame ---
let VIEW={scale:3, ox:0, oy:0};
function drawFrame(ctx, st){
  if (terrainDirty || !terrainCanvas) drawTerrain();
  const W=G.W, H=G.H, b=st.buf, bx=b.getContext('2d');
  bx.drawImage(terrainCanvas,0,0);
  const V = visibleSet('O');
  // brouillard
  if (G.fog){ bx.fillStyle='rgba(20,16,40,.45)'; for (let y=0;y<H;y++) for (let x=0;x<W;x++) if (!V.has(x+','+y)) bx.fillRect(x*T,y*T,T,T); }
  // la Faille va dévorer ces cases : elles clignotent en noir
  if (G.devMarks && G.devMarks.length){ bx.fillStyle=`rgba(0,0,0,${.3+.4*(.5+.5*Math.sin(st.frame/7))})`; for (const [x,y] of G.devMarks) bx.fillRect(x*T,y*T,T,T); }
  // surbrillances
  for (const [k,col] of st.marks){ const [x,y]=k.split(',').map(Number); bx.fillStyle=col; bx.fillRect(x*T,y*T,T,T); }
  if (G.obj && G.obj.prison){ const [px,py]=G.obj.prison; bx.strokeStyle=(st.frame>>4)%2?'#f0c850':'#fff'; bx.lineWidth=1; bx.strokeRect(px*T+.5,py*T+.5,T-1,T-1); }
  // zones d'effets visibles
  for (const z of G.eff.smoke){ bx.fillStyle='rgba(210,210,220,.28)'; for (let y=0;y<H;y++) for (let x=0;x<W;x++) if (dist(x,y,z.x,z.y)<=z.r) bx.fillRect(x*T,y*T,T,T); }
  // unités
  const f=st.frame;
  for (const u of G.units){ if (st.anim && st.anim.u===u) continue; if (u.side!=='O' && !V.has(u.x+','+u.y)) continue; drawUnit(bx,u,u.x*T,u.y*T,f); }
  if (st.anim) drawUnit(bx,st.anim.u,st.anim.px,st.anim.py,f);
  // effets
  for (const e of fxList){ e.t++; const px=e.x*T+8, py=e.y*T+8;
    if (e.kind==='boom'){ const r=Math.min(8,e.t/2); bx.globalAlpha=Math.max(0,1-e.t/30); bx.fillStyle=e.t<12?'#ffd040':'#ff6020'; bx.beginPath(); bx.arc(px,py,r,0,7); bx.fill(); bx.globalAlpha=1; } }
  fxList=fxList.filter(e=>e.t<30);
  // curseur
  if (st.hover && inMap(st.hover.x,st.hover.y)){ const px=st.hover.x*T, py=st.hover.y*T, m=(f>>4)%2; bx.fillStyle='#fff';
    for (const [cx,cy,sx,sy] of [[px-m,py-m,1,1],[px+T-1+m,py-m,-1,1],[px-m,py+T-1+m,1,-1],[px+T-1+m,py+T-1+m,-1,-1]]){ bx.fillRect(sx>0?cx:cx-3,cy,4,1); bx.fillRect(cx,sy>0?cy:cy-3,1,4); } }
  if (st.sel){ bx.strokeStyle='#ffe066'; bx.lineWidth=1; bx.strokeRect(st.sel.x*T+.5,st.sel.y*T+.5,T-1,T-1); }
  ctx.imageSmoothingEnabled=false; ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);
  ctx.drawImage(b,0,0,b.width*VIEW.scale,b.height*VIEW.scale);
}
const DIG={0:["111","101","101","101","111"],1:["010","110","010","010","111"],2:["111","001","111","100","111"],3:["111","001","111","001","111"],4:["101","101","111","001","001"],5:["111","100","111","001","111"],6:["111","100","111","101","111"],7:["111","001","010","010","010"],8:["111","101","111","101","111"],9:["111","101","111","001","111"]};
function drawDigit(bx,n,px,py){ const s=String(n); bx.fillStyle=K; bx.fillRect(px-1,py-1,s.length*4+1,7); bx.fillStyle='#fff';
  for (let k=0;k<s.length;k++){ const g=DIG[s[k]]; for (let j=0;j<5;j++) for (let i=0;i<3;i++) if (g[j][i]==='1') bx.fillRect(px+k*4+i,py+j,1,1); } }
function drawUnit(bx,u,px,py,f){
  const air=U(u).mt==='air';
  const bob=air?Math.round(Math.sin(f/12+u.id)):0;
  bx.fillStyle='rgba(10,20,10,.4)'; bx.beginPath(); bx.ellipse(px+8,py+14,5,2,0,0,7); bx.fill();
  const grey = (u.done && u.side===G.turn && !G.over) || u.panne;
  if (G.power[u.side]){ bx.fillStyle=u.side==='O'?'rgba(180,140,255,.35)':'rgba(255,120,100,.35)'; bx.fillRect(px+1,py+1,14,14); }
  if (st.blink && st.blink.includes(u.id) && !u.done && Math.floor(f/18)%2===0){ bx.strokeStyle='#ffe680'; bx.lineWidth=1; bx.strokeRect(px+.5,py+.5,15,15); bx.fillStyle='rgba(255,230,128,.30)'; bx.fillRect(px+1,py+1,14,14); }
  bx.drawImage(unitSprite(u,grey),px,py-1-(air?3:0)+bob);
  if (u.hp<100) drawDigit(bx,disp(u.hp),px+12,py+10);
  if (u.cargo.length){ bx.fillStyle='#f0c850'; bx.fillRect(px+1,py+1,3,3); }
  if (u.panne){ bx.fillStyle='#ff8a28'; bx.fillRect(px+1,py+10,4,4); }
  if (enneigee(u)){ bx.fillStyle=K; bx.fillRect(px+1,py+1,5,5); bx.fillStyle='#dff4ff'; bx.fillRect(px+3,py+1,1,5); bx.fillRect(px+1,py+3,5,1); bx.fillRect(px+2,py+2,1,1); bx.fillRect(px+4,py+2,1,1); bx.fillRect(px+2,py+4,1,1); bx.fillRect(px+4,py+4,1,1); }
  if (u.stolen){ bx.fillStyle='#f0c850'; bx.fillRect(px+12,py+1,3,1); }
  const c=G.capt[u.x+','+u.y]; if (c&&c.id===u.id){ bx.fillStyle=K; bx.fillRect(px,py+9,5,6); bx.fillStyle='#f0c850'; bx.fillRect(px+1,py+10,3,2); bx.fillRect(px+1,py+10,1,4); }
}
