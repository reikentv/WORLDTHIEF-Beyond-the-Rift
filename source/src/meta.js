"use strict";
// ======================= CAMPAGNE : écrans, scènes, choix =======================
let CAMP = false;
const up = n => +5*n, dn = n => -5*n;
const pimg = (k,e='neutre') => PORTRAITS[k+'_'+e]||PORTRAITS[k+'_neutre'] ? 'data:image/webp;base64,'+(PORTRAITS[k+'_'+e]||PORTRAITS[k+'_neutre']) : '';
function screen(id){ for (const s of document.querySelectorAll('.scr')) s.classList.remove('on'); if (id) $(id).classList.add('on'); }

// ---------- scènes de dialogue ----------
function playScene(key, part='avant'){
  const dead = l => C && C.f && C.f.gaspardMort && !(key==='M3B') && (l.w==='gaspard' || /Montclair/.test(l.t||'') && l.w!=='ilmara');
  const L = ((SCENES[key]||{})[part]||[]).map(condLine).filter(l=>l && !dead(l) && (!OGENS.includes(l.w) || !C || present(l.w)));
  return playLines(L);
}
function playLines(L){
  return new Promise(res=>{
    if (!L.length){ res(); return; }
    const box=$('scene'); let i=0; box.classList.add('on');
    // Malvek présent : on reste dans sa salle toute la scène ; hors mission sans lui : fond sombre flou
    const withM=L.some(l=>l.w==='malvek'), outside=!G || G.over;
    if (withM) $('sceneBg').classList.add('on'); else if (outside) $('sceneDim').classList.add('on');
    const show=()=>{ const l=L[i]; const im=pimg(l.w,l.e);
      box.querySelector('img').src=im; box.querySelector('img').style.visibility=im?'visible':'hidden';
      const sh=box.querySelector('img'); sh.classList.remove('shake'); if (['colere','surprise'].includes(l.e)){ void sh.offsetWidth; sh.classList.add('shake'); }
      const sd=speakerSide(l.w); const right = sd ? ((sd==='O')===ORIGHT) : false; box.classList.toggle('r', right); box.classList.toggle('n', !sd); box.classList.toggle('ald', sd==='A');
      box.querySelector('.who').textContent=NOMS[l.w]||l.w; box.querySelector('.who').className='who '+(sd==='A'?'ald':sd==='O'?'ost':'');
      box.querySelector('.txt').textContent = l.raw ? l.t : '« '+l.t+' »';
      if (l.w==='malvek'){ playMusic('malvek'); sfx('parasite'); } else sfx('clic'); };
    const next=e=>{ if (e) e.stopPropagation(); i++; if (i>=L.length){ box.classList.remove('on'); $('sceneBg').classList.remove('on'); $('sceneDim').classList.remove('on'); box.onclick=null; document.removeEventListener('keydown',kd); res(); } else show(); };
    const kd=e=>{ if (e.key===' '||e.key==='Enter') next(); };
    box.onclick=next; document.addEventListener('keydown',kd); show();
  });
}
const say = (w,t,e='neutre') => ({w,e,t});
// camp de celui qui parle : Ostral à droite, Aldaria à gauche (camp actuel, trahisons et alliances comprises)
function speakerSide(w){
  const st = (typeof C!=='undefined' && C && C.st) ? C.st[w] : null;
  if (st==='traitre') return 'A';
  if (w==='corwin' && st==='allie') return 'O';
  if (typeof G!=='undefined' && G && G.gen && !G.over){ for (const s of ['O','A']){ const g=G.gen[s]; if (g && (g===w || (TRAITRE[g]||'')===w || (g==='corwinO'&&w==='corwin') || (g==='pipT'&&w==='pip'))) return s; } }
  if (AGENS.includes(w) || w==='ilmara') return 'A';
  if (!w || w==='emissaire' || w==='narrateur') return null;
  return 'O';
}
function vdLine(g, win){ const k=g==='corwinO'?'corwin':g; const L=VICDEF[k]; if (!L) return []; const [e,t]=L[win?0:1]; return [{w:k==='pipE'?'pip':k, e, t}]; }
// répliques conditionnelles du doc
function condLine(l){
  if (!l.c) return l; if (!C) return null;
  const c=l.c, emanc=!!C.f.pipEmancipe;
  if (/Pip est présent/.test(c)) return present('pip')?l:null;
  if (/Odran s'il est absent/.test(c)) return C.f.tobias==='execute' ? say('odran','La terre parle ici. Écoutez-la.') : l;
  if (/Pip émancipé\) ou « (.+?) »/.test(c)) return emanc ? l : say('pip', c.match(/ou « (.+?) »/)[1], l.e);
  if (/\(émancipé\) ou Pip \[colère\] : « (.+?) »/.test(c)) return emanc ? l : say('pip', c.match(/« (.+?) »/)[1], 'colere');
  if (/^\(émancipé\)$/.test(c.trim())) return emanc ? l : null;
  if (/respect de Brune ≥ (\d)/.test(c)) return C.resp.brune >= +c.match(/≥ (\d)/)[1] ? l : null;
  if (/pont a sauté/.test(c)) return C.f.pont==='saute' ? say('brune', c.match(/« (.+?) »/)[1], l.e) : l;
  if (/Brune s'il a quitté/.test(c)) return C.st.corwin!=='ennemi' ? say('brune', c.match(/« (.+?) »/)[1], l.e) : l;
  if (/si elle est en face/.test(c)) return C.f.varenkoFace ? l : null;
  return null;
}
const narr = t => ({w:'',e:'',t,raw:1});

// ---------- choix ----------
function choose(title, text, opts, who){
  return (title==='Défaite'?Promise.resolve():tuto('choix')).then(()=>new Promise(res=>{
    $('chT').textContent=title; $('chX').textContent=text||''; $('chI').src=who?pimg(who):''; $('chI').style.display=who?'block':'none';
    const o=$('chO'); o.innerHTML='';
    opts.filter(Boolean).forEach(([label,fx,dis])=>{ const b=document.createElement('button'); b.textContent=label; if (dis){ b.disabled=true; b.title=dis; }
      b.onclick=()=>{ hide('mchoice'); fx&&fx(); saveC(); res(label); }; o.appendChild(b); });
    show('mchoice');
  }));
}
function news(lines){ return lines.length ? playLines(lines.map(narr)) : Promise.resolve(); }

// ---------- événements après chaque mission ----------
const AFTER = {
 M1: async()=>{ await choose('Le village de Brune','Le village est à nous. Que fait-on de ses habitants ?',[
   ['Épargner le village',()=>{ brut(-3); resp('brune',1); C.f.village='epargne'; gainRev('R01'); }],
   ['Le piller (+1 000 Noyaux à la prochaine mission)',()=>{ brut(3); resp('brune',-1); C.f.bonusFonds=1000; }]],'veyne'); },
 M2B: async()=>{ await choose('La farine réquisitionnée','Les moulins sont pleins. Les villageois n\'ont plus rien.',[
   ['Rendre une part aux villageois',()=>{ brut(-3); resp('brune',1); }],
   ['Tout garder (+1 500 Noyaux à la prochaine mission)',()=>{ brut(3); C.f.bonusFonds=1500; }]],'varenko'); },
 M3A: async()=>{ await choose('Mercenaires de Corwin prisonniers','Une compagnie de Corwin s\'est rendue.',[
   ['Les relâcher',()=>{ brut(-3); C.f.mercsRelaches=true; }],
   ['Les enrôler (2 infanteries en M4)',()=>{ brut(3); C.f.enroles=true; }]],'pip'); },
 M3B: async()=>{ await choose('Gaspard à terre','Sire Gaspard de Montclair, le chevalier d\'Aldaria, est tombé de cheval. Blessé, il ne peut plus fuir seul.',[
   ['Achever Gaspard',()=>{ brut(3); loy('kessler',dn(1)); C.resp.gaspard=0; C.f.gaspardMort=true; }],
   ['Laisser fuir Gaspard',()=>{ brut(-3); loy('kessler',up(1)); resp('gaspard',2); }]],'kessler');
   if (C.f.gaspardMort){ saveC();
     await playLines([say('gaspard','Alors finissez-en. Un Montclair ne supplie pas.','colere'),
       say('kessler','Tu t\'es bien battu, chevalier. Ça ne change rien aux ordres.','tristesse'),
       say('gaspard','Dites à ma mère… Non. Ne lui dites rien.','tristesse'),
       say('kessler','Ferme les yeux, Montclair.','doute'),
       narr('Sire Gaspard de Montclair est mort aux Collines de Marbre.')]);
     await playLines([say('ilmara','Gaspard était le dernier fils de Montclair. Il était à terre, et ils l\'ont achevé.'),
       say('ilmara','Que chaque soldat d\'Aldaria l\'apprenne : Ostral ne connaît pas la pitié. Nous ne l\'aurons pas non plus.'),
       say('ilmara','Ils paieront pour lui. Tous.')]); } },
 M4A: async()=>{ await choose("L'Abbaye des Étoiles",'Les moines refusent de quitter l\'abbaye.',[
   ['Épargner l\'abbaye',()=>{ brut(-3); loy('serena',up(1)); resp('odran',2); gainRev('R05'); }],
   ['Raser l\'abbaye',()=>{ brut(3); loy('kessler',up(1)); resp('odran',-3); C.f.abbayeRasee=true; }]],'serena'); },
 M4B: async()=>{ await choose('Le convoi','Le convoi contenait les vivres d\'un village affamé.',[
   ['Les livrer au village',()=>{ brut(-3); loy('serena',up(1)); }],
   ['Les garder (+2 000 Noyaux à la prochaine mission)',()=>{ brut(3); loy('varenko',up(1)); C.f.bonusFonds=2000; }]],'varenko'); },
 M5A: async()=>{ await choose('Le Pont de Hautbrune','Le pont est à nous. Aldaria va vouloir le reprendre.',[
   ['Garder le pont',()=>{ C.f.pont='garde'; }],
   ['Le faire sauter',()=>{ C.f.pont='saute'; }]],'kessler'); },
 M5B: async()=>{ await choose('Une médaille pour Pip','Pip réclame une médaille pour les Marais.',[
   ['La donner',()=>{ loy('pip',up(1)); loy('varenko',dn(1)); }],
   ['Le féliciter sans médaille',()=>{ loy('pip',-3); C.f.proPip=true; }]],'pip'); },
 M6: async()=>{ await playScene('TOBIAS');
   await choose('Le sort de Tobias','Le forgeron qui copie nos machines est entre nos mains.',[
   ['Exécuter Tobias',()=>{ brut(10); loy('varenko',up(1)); loy('serena',dn(2)); resp('*',-3); C.f.tobias='execute'; }],
   ['L\'épargner et le relever',()=>{ brut(-10); loy('serena',up(2)); loy('kessler',dn(1)); C.f.tobias='epargne'; }]],'serena');
   if (present('pip')) await choose('Une lettre du père de Pip','Le père de Pip veut rappeler son fils à Ostral.',[
   ['Répondre qu\'il mérite sa place',()=>{ loy('pip',up(2)); C.f.proPip=true; }],
   ['Lui donner raison',()=>{ loy('pip',dn(2)); C.f.pipFils=true; }]],'pip'); },
 M7A: async()=>{ await choose('La garnison de Fort Givre','La garnison se rend.',[
   ['La laisser partir',()=>{ brut(-3); resp('gaspard',1); }],
   ['Prisonniers',()=>{}],
   ['Exécuter',()=>{ brut(6); loy('kessler',dn(1)); resp('gaspard',-3); }]],'varenko'); },
 M8: async()=>{ await m8Recompense();
   if (C.f.m8Tier==='excellent'){ C.f.pipEchappe=true; loy('pip',-3);
     return playLines([say('pip','Attendez-moi ! Attendez !','peur'), narr('Pip plonge dans la Faille au dernier moment, les cavaliers de Brune sur les talons.'),
       say('kessler','Le gamin s\'en est sorti !','joie'), say('varenko','De justesse. La prochaine fois, partez plus tôt.','neutre'), say('pip','… Merci de m\'avoir attendu.','doute')]); }
   await playScene('M8','apres');
   if (C.f.m8Tier==='rate'){ C.f.m8Rate=true; await playLines([narr('La retraite a tourné à la déroute. Aldaria garde Pip sous bonne garde.')]); }
   C.st.pip='captif'; C.captive='pip'; C.captiveSince=0; loy('pip',-10); await tuto('captif'); },
 M9B: async()=>{ await choose('Le Sanctuaire des Brumes','Le sanctuaire est à nous.',[
   ['Épargner le sanctuaire',()=>{ brut(-3); loy('serena',up(1)); resp('odran',1); gainRev('R25'); }],
   ['Le raser',()=>{ brut(3); loy('kessler',up(1)); resp('odran',-3); }]],'serena'); },
 M10: async()=>{ const l=C.loy.pip; if (C.captiveSince<=2) loy('pip',10); C.captive=null;
   if (l>=60 && C.f.proPip && !C.f.pipFils){ C.f.pipEmancipe=true; C.st.pip='ok';
     await playLines([say('pip',"Mon père n'a rien payé pour moi. Rien. C'est vous qui êtes venus.",'determination'), say('pip',"Je ne veux plus être le fils de quelqu'un.",'determination'), narr('Pip s\'émancipe : nouveaux pouvoirs, nouveau passif.')]); }
   else if (l>=40){ C.st.pip='ok'; await playLines([say('pip','Je savais que Papa vous enverrait !','joie')]); }
   else { C.st.pip='traitre'; await playLines([say('pip','Vous m\'avez laissé pourrir ici. Aldaria, elle, m\'a nourri.','colere'), narr('Pip passe à l\'ennemi.')]); } },
 M10bis: async()=>{ annonce('pip', true); },
 M11B: async()=>{ await choose('La mère de Gaspard','La mère de Gaspard vit encore au château de Montclair.',[
   ['La laisser chez elle',()=>{ brut(-3); resp('gaspard',2); }],
   ['La prendre en otage',()=>{ brut(3); resp('gaspard',-3); }]],'kessler'); },
 M12A: async()=>{ await choose('Les mineurs','Des mineurs d\'Aldaria sont restés dans les galeries.',[
   ['Les laisser partir',()=>{ brut(-3); }],
   ['Les faire travailler (+1 000 Noyaux par mission, arc 2)',()=>{ brut(3); C.f.mineurs=true; }]],'serena'); },
 M12B: async()=>{ if (!C.f.corwinOffre || C.f.corwinOffre==='refus'){ C.f.corwinRage=true; await news(['Corwin s\'est échappé. Il reviendra plus dangereux.']); } },
 M13: async()=>{ await playScene('EMISSAIRE');
   await choose("L'émissaire d'Ilmara",'La Reine-Mère propose une trêve.',[
   ['Recevoir l\'émissaire',()=>{ brut(-10); gainRev('R12'); loy('varenko',dn(1)); C.f.emissaire='recevoir'; }],
   ['Le renvoyer',()=>{ resp('*',-1); C.f.emissaire='renvoyer'; }],
   ['Le faire abattre',()=>{ brut(10); loy('kessler',up(1)); resp('*',-3); C.f.emissaire='abattre'; }]],'alderic'); },
 M14: async()=>{ if (!present('serena')) return; await choose('La Sève en secret','Séréna veut étudier la Sève, sans le dire à Ostral.',[
   ['Autoriser',()=>{ loy('serena',up(2)); loy('varenko',dn(1)); C.f.etude=true; if (C.done.includes('M12A') && C.loy.serena>=40) gainRev('R13'); }],
   ['Refuser',()=>{ loy('varenko',up(1)); loy('serena',dn(1)); }]],'serena'); },
 M16: async()=>{ if (!present('veyne')) return; await choose('Une réserve pour Hautbrune','Veyne demande des troupes en réserve pour tenir le pont de Hautbrune.',[
   ['L\'envoyer (1 unité de moins en M17)',()=>{ C.f.reserveVeyne=true; }],
   ['La garder',()=>{}]],'veyne'); },
 M18: async()=>{ const cap=leastLoyal(['varenko']);
   const L=[say('varenko','Repli général.','colere')];
   if (present('veyne') && cap!=='veyne'){ L.push(say('veyne','Partez. Je couvre la retraite.','determination'));
     if (!C.f.reserveVeyne){ C.st.veyne='mort'; L.push(narr('Veyne ne revient pas de Hautbrune.')); } else L.push(narr('Grâce à la réserve, Veyne rejoint les lignes.')); }
   if (cap){ L.push(say(cap,'Attendez-moi ! Attendez !','peur')); L.push(narr(`${NOMS[cap]} est capturé${cap==='serena'||cap==='varenko'?'e':''}.`)); if (C.captive && C.captive!==cap && C.st[C.captive]==='captif'){ const o=C.captive; C.st[o]='abandonne'; annonce(o); } C.st[cap]='captif'; C.captive=cap; C.captiveSince=0; loy(cap,-10); }
   await playLines(L); },
 M19A: async()=>{ await choose('Réfugiés dans les ruines','Des réfugiés d\'Aldaria se cachent dans les ruines de Ferrand.',[
   ['Les nourrir (−1 500 Noyaux à la prochaine mission)',()=>{ brut(-3); C.f.bonusFonds=-1500; resp('brune',1); }],
   ['Les chasser',()=>{ brut(3); }]],'kessler'); },
 M20: async()=>{ const g=C.captive; if (!g) return; C.captive=null; const l=C.loy[g];
   if (l>=40){ C.st[g]='ok'; if (C.captiveSince<=2) loy(g,10); C.f.infoDefenses=true; await playLines([say(g,'Je suis revenu. Et j\'ai vu leurs défenses.','joie')]); }
   else { C.st[g]='traitre'; await playLines([say(g,'Ici, au moins, personne ne me ment.','colere'), narr(`${NOMS[g]} rejoint Aldaria.`)]); } },
 M21A: async()=>{ if (C.f.tobias==='epargne' && conf('serena')){ C.f.entente=true; await playScene('M21A','apres'); } },
 M21: async()=>{ await playScene('ORDRE');
   await choose("L'ordre de Malvek",'« Drainez la région entière. Toute la Sève. Maintenant. »',[
   ['Obéir',()=>{ brut(10); loy('varenko',up(1)); OGENS.filter(g=>g!=='varenko').forEach(g=>loy(g,dn(1))); C.f.ordre='obeir'; }],
   ['Lire l\'ordre à l\'état-major',()=>{ gainRev('R21'); OGENS.forEach(g=>loy(g, C.loy[g]>=60?up(1):dn(1))); C.f.ordre='lire'; }],
   ['Brûler l\'ordre',()=>{ brut(-10); loy('varenko',dn(2)); C.f.ordre='bruler'; }]],'serena');
   if (present('varenko') && has('R16') && nSeve()>=2){ await playScene('VARENKO');
     await choose('Le tournant de Varenko','Vous posez les Révélations sur la table.',[
     ['Lui demander de vous suivre',()=>{ loy('varenko',up(2)); C.f.varenkoSuit=true; }],
     ['Ne rien lui demander',()=>{ C.f.varenkoFace=true; }]],'varenko'); } },
 M22B: async()=>{ const L=[];
   if (C.f.gaspardMort && !C.done.includes('M22B')) {} // déjà mort aux Collines de Marbre
   else if (C.resp.gaspard>=5) L.push(say('kessler','Rentre chez ta mère, Montclair. Personne ne meurt aujourd\'hui.','joie'));
   else { C.f.gaspardMort=true; L.push(say('gaspard','Peignez-moi… debout.','tristesse')); }
   if (present('kessler') && C.loy.kessler<20){ C.st.kessler='mort'; L.push(say('kessler','Bien joué, gamin…','joie')); }
   await playLines(L); },
};
// M8 : l'entrepôt d'armes et la terre brûlée — récompense de Malvek, ou fonds en plus pour Aldaria
async function m8Recompense(){
  const ent=!!C.f.entBrule, autres=Math.max(0,(C.f.terreBrulee||0)-(ent?1:0));
  if (!ent){ C.f.entSaisi=true; C.f.m8Bonus=0; saveC();
    return playLines([narr("L'entrepôt d'armes est tombé intact aux mains d'Aldaria."), narr('Jusqu\'à la fin de l\'arc 2, Aldaria commence chaque mission avec 10 % de fonds en plus.')]); }
  const pct = autres>=5?.2 : autres>=4?.1 : autres>=2?.05 : 0; C.f.m8Bonus=pct; C.f.m8Left=pct?4:0; saveC();
  const L=[narr(`L'entrepôt d'armes est en cendres. Autres bâtiments brûlés : ${autres}.`)];
  if (pct){ L.push(say('malvek','La terre brûlée a un prix. Je le paie.')); L.push(narr(`Récompense de l'Archonte : +${Math.round(pct*100)} % de fonds de départ pendant les 4 prochaines missions.`)); }
  return playLines(L);
}
const AFTER_ALIAS = {M14A:'M14',M14B:'M14',M16A:'M16',M16B:'M16',M16C:'M16',M21B:'M21'};
// Révélations vérifiées après chaque mission
function checkRevs(id){
  const g=id.replace(/bis$/,'');
  if (/^M3/.test(g) && conf('serena')) gainRev('R02');
  if (/^M4/.test(g) && conf('veyne')) gainRev('R04');
  if (id==='M6'){ if (C.f.forgeRapide) gainRev('R03'); if (conf('kessler')) gainRev('R06'); }
  if (/^M7/.test(g) && present('pip') && C.loy.pip>=60) gainRev('R08');
  if (/^M9/.test(g) && conf('varenko')) gainRev('R09');
  if (/^M1[01]/.test(id)){ if (C.f.tobias==='epargne') gainRev('R17'); if (C.f.tobias==='execute') gainRev('R18'); }
  if (id==='M12A' && conf('serena')) gainRev('R13');
  if (/^M15/.test(g) && C.resp.brune>=7) gainRev('R14');
  if (id==='M16C'){ gainRev('R10'); resist(-1); }
  if (/^M17/.test(g)){ if (conf('varenko') && has('R09')) gainRev('R15'); if (conf('veyne')) gainRev('R16'); }
  if (/^M19/.test(g) && present('serena') && C.loy.serena>=80) gainRev('R20');
  if (/^M2[01]/.test(id)){ if (C.resp.odran>=7) gainRev('R22'); if (C.f.pipEmancipe && present('pip') && has('R08')) gainRev('R23'); }
  if (id==='M22C'){ gainRev('R19'); resist(-1); }
  if (id==='M23' && conf('varenko')) gainRev('R24');
}
async function showNewRevs(){
  while (C.newRevs.length){ const r=C.newRevs.shift(); const R=REV[r];
    sfx('revelation'); $('rvT').textContent=R[0]; $('rvF').textContent=R[1]; $('rvX').textContent=R[2]; show('mrev'); saveC();
    await new Promise(res=>{ $('rvOk').onclick=()=>{ hide('mrev'); res(); }; }); await tuto('revelation'); }
}

// ---------- déroulé ----------
async function advance(){
  // exécute les étapes automatiques jusqu'au prochain écran d'état-major
  const s = stepAt(C.step);
  if (s==='#ARC2'){ await playScene('ARC2'); await tuto('palier');
    if (C.st.pip==='captif') await choose('Pip est captif',"Aldaria garde Pip dans un vieux moulin.",[
      ['Préparer sa libération',()=>{ loy('pip',up(1)); C.f.pipChoix='liberer'; }],
      ['L\'abandonner',()=>{ brut(3); loy('kessler',dn(1)); C.f.pipChoix='abandon'; C.st.pip='abandonne'; }]],'kessler');
    C.step++; saveC(); return advance(); }
  if (s==='M10' && C.f.pipChoix!=='abandon'){ C.step++; saveC(); return advance(); }   // libération de Pip : au choix sur la carte
  if (s==='M20' && C.f.captifChoix!=='abandon'){ C.step++; saveC(); return advance(); }
  if ((s==='#ARC3'||s==='#FIN') && C.captive && C.st[C.captive]==='captif'){ const g=C.captive; C.captive=null;
    C.st[g]='abandonne'; annonce(g, s==='#FIN'); if (s==='#FIN') await flushAnnonces(); saveC(); }
  if (s==='#ARC3'){ await playScene('ARC3'); await tuto('pannes');
    if (C.captive) await choose(`${NOMS[C.captive]} est captif`,'Aldaria garde le général capturé à Hautbrune.',[
      ['Préparer sa libération',()=>{ loy(C.captive,up(1)); C.f.captifChoix='liberer'; }],
      ['L\'abandonner',()=>{ brut(3); C.f.captifChoix='abandon'; C.st[C.captive]='abandonne'; annonce(C.captive); C.captive=null; }]],'varenko');
    else C.f.captifChoix='abandon';
    if (C.st.corwin==='allie'){ const g=leastLoyal(['varenko']);
      if (g) await choose('Corwin exige une place','« Je veux une vraie place de général. Celle de '+NOMS[g]+', par exemple. »',[
        ['Accepter',()=>{ C.st[g]='renvoye'; C.f.remplace=g; loy('corwin',15); loy('varenko',dn(1)); loy('kessler', g==='pip'?up(1):dn(1)); if (C.loy[g]<20) C.f.renvoyeChezAldaria=g; }],
        ['Refuser',()=>{ loy('corwin',-20); }]],'corwin'); }
    C.step++; saveC(); return advance(); }
  if (s==='#FIN'){ if (!C.ending){ C.ending=computeEnding(); saveC(); } return openHQ(); }
  openHQ();
}
async function missionWon(id){
  C.done.push(id); C.cur=null; C.mid=null;
  const g=oGenFor(id).replace('pipE','pip').replace('corwinO','corwin'); if (C.loy[g]!=null) loy(g,g==='corwin'?5:2);
  if (C.captive && !/^M(10|20)$/.test(id)){ C.captiveSince++; if (C.captiveSince>2) loy(C.captive,-10); } // libération possible mais pas faite : −10 par mission
  if (id==='M6' && G && G.why==='qg' && G.day<12) C.f.forgeRapide=true;
  if (/^M7/.test(id) && G && G.msgKilled) gainRev('R07');
  if (id==='M8' && G){ C.f.terreBrulee=G.burned; C.f.evacM8=G.evac; C.f.entBrule=!!G.entBurned; }
  if (/^F/.test(id)){ C.finished=true; saveC(); return showEnding(); }
  if (!['M8','M21A'].includes(id)) await playScene(id,'apres');
  const fn = AFTER[id] || AFTER[AFTER_ALIAS[id]]; if (fn) await fn();
  if (id==='M21A') await AFTER.M21();
  checkRevs(id); await showNewRevs();
  if (C.f.news){ await news(C.f.news); C.f.news=null; }
  C.step++; saveC(); advance();
}
async function startMission(id){
  CAMP=true; C.cur=id; C.mid=null;
  if (id==='M23' && C.st.corwin==='allie' && C.loy.corwin<20){ C.st.corwin='traitre'; await news(['Corwin a vendu nos positions. Il passe chez Aldaria.']); }
  saveC();
  screen(null); hide('mhq'); hide('mroute');
  archiveAdd('cartes', mapFor(id));
  const mm=MIS[id]; $('brA').textContent=ARC_NOM[mm[1]].toUpperCase(); $('brT').textContent=mm[0];
  $('brS').textContent=`${GEN[oGenFor(id)].n} contre ${NOMS[aGenFor(id)]} · ${SEASONN[mm[5]]}${mm[6]?' · Brouillard':''}`;
  drawMini($('brC'), mapFor(id), mm[5]); show('mbrief'); ORIGHT=oRightForMap(mapFor(id));
  await playScene(id,'avant'); await libIntro(id); hide('mbrief');
  const cfg=missionCfg(id);
  newGame(cfg);
  if (id==='M13' && C.f.terreBrulee){ let n=C.f.terreBrulee; for (let y=0;y<G.H&&n>0;y++) for (let x=0;x<G.W/2&&n>0;x++) if (G.map[y][x]==='ville'){ G.map[y][x]='ruines'; G.own[y][x]=null; n--; } }
  sidePanels(); terrainDirty=true; layout(); st.sel=null; st.mode='idle'; $('log').innerHTML='';
  $('imgO').src=portrait(G.gen.O); $('imgA').src=portrait(G.gen.A); refresh.wasFull=false;
  banner(MIS[id][0], 'O'); startTurn('O'); afterTurnStart(); setTimeout(()=>missionTutos(id),900);
}
function campaignGameEnd(){
  const id=C.cur; const won=G.winner==='O';
  if (REPLAY){ setTimeout(async()=>{ await playLines([narr(won?'Mission réussie à nouveau.':'Mission perdue.'), ...vdLine(G.gen.O,won)]); REPLAY=false; CAMP=false; C.cur=null; C.mid=null; saveC(); openHQ(); },600); return; }
  if (id==='M8' && !REPLAY){ // la retraite ne se perd jamais : le résultat décide de la suite
    const tier = G.entBurned && G.evac>=5 ? 'excellent' : G.evac>=4 ? 'correct' : 'rate'; C.f.m8Tier=tier;
    setTimeout(async()=>{ stat('missions'); await playLines([...vdLine(G.gen.O, tier!=='rate')]);
      await showResult(tier!=='rate', {excellent:'Retraite réussie — ',correct:'Retraite terminée — ',rate:'Retraite en déroute — '}[tier]+MIS[id][0]);
      CAMP=false; missionWon(id); },600); return; }
  setTimeout(async()=>{
    stat(won?'missions':'defaites');
    if (won){ const why=G.why==='escorte'?'Les réfugiés sont à l\'abri !':G.why==='machine'?'La machine est détruite !':G.why==='convoi'?'Le convoi est arrêté !':G.why==='hold'?'Mission tenue !':G.why==='prison'?'La prison est prise !':'Victoire !';
      await playLines([...vdLine(G.gen.O,true)]); await showResult(true, (why==='Victoire !'?'':why+' — ')+MIS[id][0]); CAMP=false; missionWon(id); }
    else { await playLines(vdLine(G.gen.O,false)); await showResult(false, G.why==='abandon'?'Mission abandonnée — '+MIS[id][0]:MIS[id][0]);
      if (C.loy.corwin!=null && oGenFor(id)==='corwinO') loy('corwin',-10); saveC();
      if (await libDefeat(id)){ CAMP=false; C.cur=null; C.mid=null; saveC(); await choose('Défaite', MIS[id][0]+' — la libération a échoué.',[["Retour à l'état-major",()=>{ openHQ(); }]]); return; }
      await choose('Défaite', MIS[id][0]+' — la mission est perdue.',[['Recommencer la mission',()=>startMission(id)],["Retour à l'état-major",()=>{ CAMP=false; C.cur=null; openHQ(); }]]); }
  },600);
}
// Corwin propose un arrangement à mi-capture de son QG (M12 B)
function onCapture(u,k,c){
  if (!CAMP || C.cur!=='M12B' || u.side!=='O' || C.f.corwinOffre || C.st.corwin!=='ennemi') return;
  // dès qu'une de nos unités commence à capturer son QG, quels que soient ses PV
  const [x,y]=k.split(',').map(Number); if (G.map[y][x]!=='qg' || G.own[y][x]!=='A') return;
  corwinDeal(false); }
// ou dès que ses pertes valent la moitié de son armée de départ : un mercenaire compte en écus
function corwinDeal(parPertes){
  if (!CAMP || C.cur!=='M12B' || C.f.corwinOffre || C.st.corwin!=='ennemi' || !G || G.over) return;
  C.f.corwinOffre='vu'; st.busy=true;
  const p8=C.f.mercsRelaches?6000:8000, p10=C.f.mercsRelaches?7500:10000;
  (parPertes ? playLines([say('corwin',"Bon. Ça commence à me coûter plus cher que ça ne me rapporte. On discute ?",'doute')]) : Promise.resolve()).then(()=>playScene('CORWIN')).then(()=>choose("L'offre de Corwin",`Fonds de la mission : ${money(G.funds.O)}.`,[
    ['Payer '+money(p8)+' : il quitte la guerre',()=>{ G.funds.O-=p8; C.st.corwin='parti'; C.f.corwinOffre='paye'; gainRev('R11'); st.busy=false; endGame('O','accord'); }, G.funds.O<p8?'Pas assez de fonds':null],
    ['Payer '+money(p10)+' : il rejoint Ostral',()=>{ G.funds.O-=p10; C.st.corwin='allie'; C.loy.corwin=50; resp('*',-2); C.f.corwinOffre='allie'; gainRev('R11'); st.busy=false; endGame('O','accord'); }, G.funds.O<p10?'Pas assez de fonds':null],
    ['Refuser',()=>{ C.f.corwinOffre='refus'; G.mods.atkA=1.2; st.busy=false; refresh(); }]],'corwin'));
}

// ---------- écrans ----------
function openTitle(){ playMusic('menu'); CAMP=false; hide('msetup'); hide('mhq'); hide('mroute'); hide('mend');
  $('tCont').style.display = loadC() && !C.finished ? '' : 'none'; show('mtitle'); }
function openHQ(){ playMusic('menu'); ORIGHT=true;
  hide('mtitle'); hide('mroute'); hide('mend');
  const s=stepAt(C.step); const arc = C.step<9?1:C.step<20?2:3;
  $('hqArc').textContent = s==='#FIN' ? ARC_NOM[4] : ARC_NOM[arc];
  const box=$('hqGens'); box.innerHTML='';
  for (const g of [...OGENS, ...(C.st.corwin==='allie'?['corwin']:[])]){
    const v=C.loy[g], d=C.last[g]||0, stt=C.st[g];
    const lab = stt==='ok'||stt==='allie' ? etat(v) : {captif:'Captif',mort:'Mort',traitre:'Passé à l\'ennemi',renvoye:'Renvoyé',deserte:'Déserteur',abandonne:'Abandonné'}[stt]||stt;
    const key = g==='pip'&&C.f.pipEmancipe?'pip':g;
    box.insertAdjacentHTML('beforeend',`<div class="hg${stt==='ok'||stt==='allie'?'':' off'}"><img src="${pimg(key,stt==='ok'||stt==='allie'?'neutre':'tristesse')}"><b>${NOMS[g]}${g==='pip'&&C.f.pipEmancipe?' (émancipé)':''}</b><span>${lab} ${d>0?'<i class="upa">▲</i>':d<0?'<i class="dna">▼</i>':''}</span><div class="bar"><i style="width:${stt==='ok'||stt==='allie'?v:0}%"></i></div></div>`);
  }
  $('hqRes').textContent = C.resist>=6?'La résistance s\'organise partout.':C.resist>=3?'La résistance s\'organise.':C.resist<=-3?'Les villages hésitent à se battre.':'Aldaria tient bon.';
  $('hqRev').textContent = `Révélations (${C.revs.length})`;
  $('hqDiff').textContent = 'Difficulté : '+DIFF[C.diff].n;
  let nx;
  if (s==='#FIN'){ nx=`Mission finale : ${FIN_NOM[C.ending.F]}`; }
  else if (Array.isArray(s)){ nx='Choisir le prochain lieu sur la carte de campagne'; }
  else nx = 'Prochaine mission : '+MIS[realMission(s)][0];
  $('hqNext').textContent=nx; show('mhq'); saveC();
}
function hqGo(){
  const s=stepAt(C.step);
  if (s==='#FIN') return startMission(C.ending.F);
  if (Array.isArray(s)) return openRoute();
  startMission(realMission(s));
}
async function openRoute(){
  hide('mhq'); await tuto('route');
  const s=stepAt(C.step), o=nodeOptions(s); const box=$('rtOpts'); box.innerHTML='';
  // fil de la campagne : lieux déjà faits
  $('rtDone').innerHTML=''; $('rtDone').appendChild(drawRoadMap());
  for (const id of o){ const m=MIS[id];
    const card=document.createElement('div'); card.className='rc'+(id.endsWith('C')?' secret':'')+(/^M(10|20)$/.test(id)?' secret':'');
    const og=oGenFor(id), ag=aGenFor(id);
    card.innerHTML=`<div class="rt">${/^M(10|20)$/.test(id)?'⛓ Libération':id.endsWith('C')?'★ Mission secrète':SIDE_TAG[id]||'Lieu '+id.slice(-1)}</div><b>${m[0]}</b>
      <div class="rg"><img src="${portrait(og)}"><span>contre</span><img src="${pimg(ag)}"></div>
      <div class="small">${GEN[og].n} contre ${NOMS[ag]}<br>${SEASONN[m[5]]}${m[6]?' · Brouillard':''} · ${(MAPS[mapFor(id)].grid[0].length)} × ${MAPS[mapFor(id)].grid.length}</div>`;
    const mini=document.createElement('canvas'); drawMini(mini, mapFor(id), m[5]); card.appendChild(mini);
    card.onclick=()=>{ C.chosen[C.step]=id; hide('mroute'); startMission(id); };
    box.appendChild(card); }
  hide('mhq'); show('mroute');
}
function drawMini(c, mapId, season){
  const M=MAPS[mapId], H=M.grid.length, W=M.grid[0].length, s=6; c.width=W*s; c.height=H*s; const x=c.getContext('2d');
  const col={'L':'#1c3c8c','.':season==='hiver'?'#dfe8ee':'#70b848','F':'#2e7038','M':'#9a8a70','R':'#3a70d0','~':'#2c5ec0','=':'#d8c090','#':'#8a5a2a','b':'#e8d8a0','w':'#5a7a50','r':'#8a8070','X':'#7a3ad8','N':'#111','K':'#6aa0e0','W':'#666'};
  for (let yy=0;yy<H;yy++) for (let xx=0;xx<W;xx++){ const ch=M.grid[yy][xx]; const o=M.own[xx+','+yy];
    x.fillStyle = 'HVCUAP'.includes(ch) ? (o==='O'?'#8a6ae8':o==='A'?'#e04848':'#ccc') : (col[ch]||'#70b848'); x.fillRect(xx*s,yy*s,s,s); }
}
function openRevs(){
  const box=$('rvList'); box.innerHTML='';
  if (!C.revs.length) box.innerHTML='<p class="m">Aucune Révélation pour l\'instant.</p>';
  for (const r of C.revs){ const R=REV[r]; box.insertAdjacentHTML('beforeend',`<div class="rv"><b>${R[0]}</b> <span class="small">· ${R[1]}</span><p>${R[2]}</p></div>`); }
  show('mrevs');
}
async function showEnding(){
  const e=C.ending||computeEnding(); C.ending=e;
  hide('mhq'); $('brA').textContent='ÉPILOGUE'; $('brT').textContent=FIN_NOM[e.F]; $('brS').textContent=e.v; $('brC').width=0; show('mbrief');
  const EL=epilogueLines(); await playLines(EL); hide('mbrief'); stat('campagnes');
  { const a=archivesReal(); a.epis=a.epis||{}; a.epis[e.F+'|'+e.v]=EL.map(l=>(l.w?(NOMS[l.w]||l.w)+' — ':'')+l.t); try{ localStorage.setItem('wt_archives',JSON.stringify(a)); }catch(_){} } archiveAdd('fins', e.F+'|'+e.v); C.revs.forEach(r=>archiveAdd('revs',r));
  $('enT').textContent=FIN_NOM[e.F]; $('enV').textContent=e.v;
  $('enX').textContent=`Révélations trouvées : ${C.revs.length} sur 25.`;
  hide('mhq'); show('mending'); saveC();
}
// boutons
$('tSkirm').onclick=()=>{ hide('mtitle'); CAMP=false; openSetup(); };
document.querySelectorAll('#mdiff [data-d]').forEach(b=>b.onclick=async()=>{ hide('mdiff');
  if (C && C.diffChange){ C.diff=b.dataset.d; C.diffChange=false; saveC(); openHQ(); return; }
  newCampaign(b.dataset.d); advance(); });
$('hqGo').onclick=hqGo; $('hqRev').onclick=openRevs; $('rvClose').onclick=()=>hide('mrevs');
$('hqDiff').onclick=()=>{ C.diffChange=true; hide('mhq'); show('mdiff'); };
$('hqMenu').onclick=()=>{ hide('mhq'); openTitle(); };
$('rtBack').onclick=()=>{ hide('mroute'); openHQ(); };
$('enOk').onclick=()=>{ hide('mending'); openTitle(); };

// ---------- archives (persistantes entre les parties) ----------
function archivesReal(){ try{ return JSON.parse(localStorage.getItem('wt_archives')||'{}'); }catch(e){ return {}; } }
function archives(){ return archivesReal(); }
function archiveAdd(k,v){ const a=archivesReal(); a[k]=a[k]||[]; if (!a[k].includes(v)) a[k].push(v); try{ localStorage.setItem('wt_archives',JSON.stringify(a)); }catch(e){} }

// ---------- carte de campagne dessinée : le chemin parcouru ----------
function drawRoadMap(){
  const steps=ROUTE.map((s,i)=>[s,i]).filter(([s])=>!(typeof s==='string'&&s[0]==='#'));
  const W=960, H=170, c=document.createElement('canvas'); c.width=W; c.height=H; c.style.width='100%'; c.style.imageRendering='pixelated';
  const x=c.getContext('2d'); x.fillStyle='#16101f'; x.fillRect(0,0,W,H);
  // fonds des arcs
  const arcCol=['#2a2040','#2a1c2c','#1c2630']; const colW=W/steps.length;
  steps.forEach(([s,i],k)=>{ const arc=i<9?0:i<20?1:2; x.fillStyle=arcCol[arc]; x.fillRect(k*colW,0,colW+1,H); });
  x.fillStyle='#9a90aa'; x.font='bold 11px sans-serif'; x.fillText('ARC 1',6,14); x.fillText('ARC 2',colW*steps.findIndex(([,i])=>i>=10)+6,14); x.fillText('ARC 3',colW*steps.findIndex(([,i])=>i>=21)+6,14);
  const pos=[]; // position du nœud joué ou à jouer de chaque étape
  steps.forEach(([s,i],k)=>{ const opts=Array.isArray(s)?s:[s]; const cx=k*colW+colW/2;
    opts.forEach((id,j)=>{ const cy=H/2+(j-(opts.length-1)/2)*44; const played=C.done.includes(id)||(id==='M10'&&C.done.includes('M10bis'))||(id==='M20'&&C.done.includes('M20bis'));
      const cur = i===C.step; if (played) pos[k]=[cx,cy];
      x.beginPath(); x.arc(cx,cy,played?7:5,0,7); x.fillStyle=played?'#f0c850':cur?'#b29cf6':i<C.step?'#3a3048':'#5a4c74'; x.fill();
      if (cur){ x.strokeStyle='#f0c850'; x.lineWidth=2; x.stroke(); }
      if (played||cur){ x.fillStyle=played?'#f0c850':'#d8c8ff'; x.font='10px sans-serif'; x.textAlign='center'; x.fillText(id,cx,cy+(j%2?18:-11)); x.textAlign='left'; } });
    if (!pos[k] && i===C.step) pos[k]=[cx,H/2]; });
  // le chemin
  x.strokeStyle='#f0c850'; x.lineWidth=3; x.setLineDash([]); x.beginPath(); let first=true;
  for (const p of pos){ if (!p) continue; if (first){ x.moveTo(p[0],p[1]); first=false; } else x.lineTo(p[0],p[1]); } x.stroke();
  for (const p of pos){ if (!p) continue; x.beginPath(); x.arc(p[0],p[1],7,0,7); x.fillStyle='#f0c850'; x.fill(); x.strokeStyle='#16101f'; x.lineWidth=2; x.stroke(); }
  return c;
}
