"use strict";
// ======================= AUDIO (synthèse, aucun fichier) =======================
const AU = {ctx:null, music:null, sfx:null, cur:null, timer:null, step:0, next:0};
if (OPT.vm==null) OPT.vm=.5; if (OPT.vs==null) OPT.vs=.7;
function auInit(){
  if (AU.ctx) return; const AC=window.AudioContext||window.webkitAudioContext; if (!AC) return;
  AU.ctx=new AC(); AU.music=AU.ctx.createGain(); AU.sfx=AU.ctx.createGain();
  const comp=AU.ctx.createDynamicsCompressor(); AU.music.connect(comp); AU.sfx.connect(comp); comp.connect(AU.ctx.destination);
  auVol(); if (AU.want) playMusic(AU.want, true);
}
function auVol(){ if (!AU.ctx) return; AU.music.gain.value=OPT.vm*.35; AU.sfx.gain.value=OPT.vs*.6; }
document.addEventListener('pointerdown', auInit, {once:false}); document.addEventListener('keydown', auInit);
const NOTE = n => 440*Math.pow(2,(n-69)/12);
function tone(dest, t, freq, dur, type='square', vol=.2, slide=0){
  const o=AU.ctx.createOscillator(), g=AU.ctx.createGain(); o.type=type; o.frequency.setValueAtTime(freq,t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20,freq*slide), t+dur);
  g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(vol,t+.008); g.gain.exponentialRampToValueAtTime(.0008,t+dur);
  o.connect(g); g.connect(dest); o.start(t); o.stop(t+dur+.02);
}
function noise(dest, t, dur, vol=.3, hp=800){
  const n=AU.ctx.sampleRate*dur, b=AU.ctx.createBuffer(1,n,AU.ctx.sampleRate), d=b.getChannelData(0);
  for (let i=0;i<n;i++) d[i]=(Math.random()*2-1)*(1-i/n);
  const s=AU.ctx.createBufferSource(), f=AU.ctx.createBiquadFilter(), g=AU.ctx.createGain(); f.type='highpass'; f.frequency.value=hp;
  s.buffer=b; g.gain.value=vol; s.connect(f); f.connect(g); g.connect(dest); s.start(t);
}
// ---------- musiques : [tempo, gamme de basse, mélodie (16 pas), basse (16 pas), percussions] ----------
// notes MIDI, 0 = silence
const TRACKS = {
 menu:{bpm:76, lead:[69,0,72,0,76,0,74,72, 69,0,0,0,67,0,69,0, 65,0,69,0,72,0,71,69, 67,0,0,0,64,0,0,0], bass:[45,45,45,45,41,41,43,43], wave:'triangle', drum:0},
 ostral:{bpm:112, lead:[57,0,57,60,0,57,64,0, 63,0,60,0,57,0,55,0, 57,0,57,60,0,64,67,0, 65,64,63,0,60,0,0,0], bass:[33,33,36,36,31,31,32,32], wave:'square', drum:1},
 aldaria:{bpm:120, lead:[62,64,65,67,69,0,67,65, 64,0,62,0,64,65,64,62, 60,62,64,65,67,0,69,70, 69,67,65,64,62,0,0,0], bass:[38,38,36,36,34,34,33,33], wave:'triangle', drum:2},
 malvek:{bpm:52, lead:[45,0,0,0,0,0,44,0, 0,0,0,0,45,0,0,0, 41,0,0,0,0,0,40,0, 0,0,0,0,0,0,0,0], bass:[21,21,20,20], wave:'sawtooth', drum:0},
 // thèmes des généraux
 varenko:{bpm:100, lead:[57,0,0,57,60,0,59,57, 55,0,57,0,0,0,0,0, 57,0,0,57,64,0,62,60, 59,0,55,0,57,0,0,0], bass:[33,33,33,33,31,31,28,28], wave:'square', drum:1},
 kessler:{bpm:138, lead:[64,64,0,67,0,64,62,0, 60,0,62,64,0,0,67,69, 71,0,69,67,0,64,0,62, 64,0,0,0,64,67,64,0], bass:[40,40,43,43,45,45,43,43], wave:'square', drum:2},
 serena:{bpm:118, lead:[72,0,76,0,79,0,76,0, 74,0,77,0,81,0,77,0, 72,0,76,0,79,0,84,0, 83,0,79,0,76,0,74,0], bass:[48,48,50,50,52,52,50,50], wave:'square', drum:1},
 veyne:{bpm:84, lead:[62,0,0,65,0,0,64,0, 62,0,61,0,0,0,0,0, 62,0,0,65,0,69,68,0, 65,0,62,0,0,0,0,0], bass:[38,38,37,37,36,36,37,37], wave:'triangle', drum:0},
 pip:{bpm:132, lead:[67,0,72,0,76,0,79,0, 77,76,74,72,74,0,67,0, 69,0,72,0,77,0,81,0, 79,77,76,74,72,0,0,0], bass:[36,36,41,41,43,43,36,36], wave:'square', drum:2},
 pipE:{bpm:116, lead:[67,0,0,72,0,74,76,0, 74,0,72,0,71,0,72,0, 67,0,0,72,0,76,79,0, 77,0,76,0,74,0,72,0], bass:[36,36,40,40,41,41,43,43], wave:'square', drum:1},
 corwin:{bpm:104, lead:[62,0,65,67,0,65,62,0, 60,0,62,0,0,0,57,0, 62,0,65,67,0,70,69,0, 67,0,65,0,62,0,0,0], bass:[38,38,36,36,34,34,33,33], wave:'triangle', drum:2},
 brune:{bpm:126, lead:[67,69,71,72,74,0,72,71, 69,0,67,0,69,71,72,0, 74,76,77,76,74,0,72,71, 72,0,67,0,72,0,0,0], bass:[43,43,48,48,41,41,43,43], wave:'triangle', drum:2},
 odran:{bpm:70, lead:[69,0,0,0,72,0,0,0, 76,0,0,0,74,0,72,0, 69,0,0,0,67,0,0,0, 64,0,0,0,0,0,0,0], bass:[45,45,41,41,43,43,40,40], wave:'sine', drum:0},
 tobias:{bpm:108, lead:[60,0,60,0,63,0,60,0, 65,0,63,0,60,0,58,0, 60,0,60,0,63,0,67,0, 65,63,62,0,60,0,0,0], bass:[36,36,36,36,39,39,34,34], wave:'square', drum:1},
 gaspard:{bpm:112, lead:[67,0,72,0,72,74,76,0, 74,0,72,0,71,0,72,0, 76,0,79,0,79,77,76,0, 74,0,72,0,74,0,72,0], bass:[48,48,43,43,45,45,43,43], wave:'square', drum:2},
 tension:{bpm:96, lead:[64,0,63,0,64,0,0,0, 67,0,66,0,64,0,0,0, 64,0,63,0,64,0,71,0, 70,0,67,0,64,0,0,0], bass:[40,40,40,40,39,39,39,39], wave:'square', drum:1},
};
function playMusic(name, force){
  AU.want=name; if (!AU.ctx) return; if (AU.cur===name && !force) return;
  AU.cur=name; AU.step=0; AU.next=AU.ctx.currentTime+.05;
  if (!AU.timer) AU.timer=setInterval(schedule, 60);
}
function stopMusic(){ AU.cur=null; AU.want=null; }
function schedule(){
  if (!AU.ctx || !AU.cur) return; const tr=TRACKS[AU.cur]; const sp=60/tr.bpm/2;
  while (AU.next < AU.ctx.currentTime+.25){
    const i=AU.step%tr.lead.length, t=AU.next, n=tr.lead[i];
    if (n) tone(AU.music, t, NOTE(n), sp*1.6, tr.wave, .09);
    if (i%4===0){ const b=tr.bass[(i/4|0)%tr.bass.length]; tone(AU.music, t, NOTE(b), sp*3.6, 'triangle', .16); }
    if (tr.drum){ if (i%8===0) tone(AU.music,t,110,.18,'sine',.25,.3); if (i%8===4) noise(AU.music,t,.08,.12,1500); if (tr.drum===2 && i%2===1) noise(AU.music,t,.03,.04,6000); }
    AU.step++; AU.next+=sp;
  }
}
// ---------- effets ----------
const SFX = {
 clic:t=>tone(AU.sfx,t,880,.05,'square',.08),
 select:t=>{ tone(AU.sfx,t,660,.06,'square',.08); tone(AU.sfx,t+.05,990,.06,'square',.07); },
 move:t=>{ for (let i=0;i<3;i++) noise(AU.sfx,t+i*.07,.04,.08,2500); },
 tir:t=>{ noise(AU.sfx,t,.12,.25,1200); tone(AU.sfx,t,220,.12,'square',.12,.4); },
 boum:t=>{ noise(AU.sfx,t,.5,.4,200); tone(AU.sfx,t,90,.45,'sine',.35,.25); },
 capture:t=>{ [60,64,67,72].forEach((n,i)=>tone(AU.sfx,t+i*.08,NOTE(n),.14,'square',.09)); },
 prod:t=>{ tone(AU.sfx,t,330,.08,'square',.08); tone(AU.sfx,t+.08,494,.12,'square',.08); },
 pouvoir:t=>{ tone(AU.sfx,t,180,.7,'sawtooth',.14,4); noise(AU.sfx,t+.1,.6,.15,3000); [72,76,79,84].forEach((n,i)=>tone(AU.sfx,t+.35+i*.07,NOTE(n),.25,'square',.08)); },
 tour:t=>{ tone(AU.sfx,t,523,.1,'triangle',.12); tone(AU.sfx,t+.1,392,.18,'triangle',.12); },
 victoire:t=>{ [60,64,67,72,67,72,76].forEach((n,i)=>tone(AU.sfx,t+i*.12,NOTE(n),i===6?.8:.14,'square',.11)); },
 defaite:t=>{ [67,63,60,55].forEach((n,i)=>tone(AU.sfx,t+i*.22,NOTE(n),.35,'triangle',.14)); },
 revelation:t=>{ [76,79,83,88].forEach((n,i)=>tone(AU.sfx,t+i*.1,NOTE(n),.6,'sine',.09)); },
 parasite:t=>{ noise(AU.sfx,t,.35,.18,400); },
};
function sfx(n){ if (!AU.ctx || !SFX[n]) return; try{ SFX[n](AU.ctx.currentTime+.01); }catch(e){} }
