// ---------- dialogues : fins de mission, réactions aux choix, Aldéric, libérations ----------
NOMS.alderic = 'Messire Aldéric Vauclair';
AGES.alderic = 58;
ROLES.alderic = 'Chambellan de la Reine-Mère';
PERSOS.alderic = "Chambellan de la Reine-Mère Ilmara. Parle comme on écrivait il y a deux siècles, et porte la parole de sa reine jusque dans le camp d'Ostral.";

const _speakerSide0 = speakerSide;
speakerSide = function(w){ return w==='alderic' ? 'A' : _speakerSide0(w); };

// captif : accords et pronoms
const FEM = ['serena','varenko'];
function capTxt(t){
  if (!t || t.indexOf('{')<0 || !C) return t;
  const g=C.captive, f=FEM.includes(g);
  return t.replace(/\{nom\}/g, NOMS[g]||'').replace(/\{e\}/g, f?'e':'').replace(/\{le\}/g, f?'la':'le').replace(/\{lui\}/g, f?'elle':'lui');
}
// conditions courtes : ?gaspardMort ?corwinEnnemi ?brule ?kessler (et leur négation ?!…)
const DCOND = {
  gaspardMort: ()=>!!C.f.gaspardMort,
  corwinEnnemi: ()=>C.st.corwin==='ennemi',
  brule: ()=>(C.f.terreBrulee||0)>0,
  kessler: ()=>present('kessler') && C.captive!=='kessler',
  pipE: ()=>!!C.f.pipEmancipe,
};
const _condLine0 = condLine;
condLine = function(l){
  if (l && l.c && /^\?!?\w+$/.test(l.c)){ if (!C) return null;
    const neg=l.c[1]==='!', k=l.c.replace(/^\?!?/,''); const v=DCOND[k]?DCOND[k]():false;
    if (v===neg) return null; const r=Object.assign({},l); delete r.c; return r; }
  return _condLine0(l);
};
function prepLines(L, key){
  const dead = l => C && C.f && C.f.gaspardMort && key!=='M3B' && (l.w==='gaspard' || /Montclair/.test(l.t||'') && l.w!=='ilmara');
  return L.map(condLine).filter(l=>l && !dead(l)).map(l=>{
    const cap = l.w==='*captif';
    const r = Object.assign({}, l, {t:capTxt(l.t)}); if (cap) r.w = C.captive || 'pip';
    if (l.w==='*veyne'){ const v=present('veyne') ? 'veyne' : OGENS.filter(g=>g!=='pip'&&present(g)).sort((a,b)=>C.loy[b]-C.loy[a])[0]; if (!v) return null; r.w=v; }
    if (l.w==='*allie') r.w = typeof allyOf==='function' ? allyOf() : 'brune';
    if (l.w==='*second'){ const s2=typeof secondOf==='function' ? secondOf(oGenFor('F3')) : null; if (!s2) return null; r.w=s2.replace(/E$/,''); }
    if (l.w==='*duelO') r.w = oGenFor('F4').replace(/E$/,'').replace(/O$/,'');
    if (l.w==='*duelA') r.w = aGenFor('F4');
    r._cap = cap || /^\*/.test(l.w);
    return r; })
    .filter(l=>l && (l._cap || !OGENS.includes(l.w) || !C || present(l.w)));
}
playScene = function(key, part='avant'){
  if (part==='avant' && /^M(10|20)$/.test(key) && C && C.f && ((C.f.libTries||{})[key]||0)>=1 && (SCENES[key]||{}).retry) part='retry';
  return playLines(prepLines(((SCENES[key]||{})[part]||[]), key));
};

// ---------- réactions aux choix ----------
// REACT[titre] = [[début du libellé, lignes]] ; ligne = [qui, émotion, texte, condition?] ou texte seul (narration)
const REACT = {
 'Le village de Brune':[
  ['Épargner',[['varenko','neutre','Personne ne touche aux maisons. Nous aurons besoin de ce village.'],['serena','doute','Ils nous regardent passer sans un mot. Je crois que c\'est pire que des fourches.']]],
  ['Le piller',[['varenko','neutre','Chargez les chariots.'],['serena','neutre','Brune reviendra pour ça. Elle l\'a dit.']]]],
 'La farine réquisitionnée':[
  ['Rendre',[['varenko','neutre','Un village affamé se révolte. Un village nourri se tait.'],'Les villageois regardent les sacs sans y croire.']],
  ['Tout garder',[['kessler','doute','On avait vraiment besoin de toute cette farine ?'],['varenko','neutre','Une armée mange tous les jours, Kessler.']]]],
 'Mercenaires de Corwin prisonniers':[
  ['Les relâcher',[['pip','joie','Papa aurait demandé une rançon. Moi, non.'],['serena','neutre','Corwin s\'en souviendra. En bien ou en mal, avec lui on ne sait jamais.']]],
  ['Les enrôler',[['pip','determination','Ils se battent pour nous, maintenant. Enfin, j\'espère.'],['varenko','neutre','Ils se battront pour celui qui les nourrit. Nourrissez-les.']]]],
 'Gaspard à terre':[
  ['Laisser fuir',[['gaspard','surprise','Vous me laissez partir ? … Je ne l\'oublierai pas, soldat.'],['kessler','joie','File, chevalier. On se reverra.']]]],
 "L'Abbaye des Étoiles":[
  ['Épargner',[['odran','neutre','Le chant continue. Vous l\'entendrez peut-être, un jour.'],['serena','doute','Mes instruments se calment près d\'eux. Je reviendrai comprendre pourquoi.']]],
  ['Raser',[['odran','colere','Six siècles de chants, éteints en une nuit. Vous ne savez pas ce que vous avez fait taire.'],['serena','doute','Mes instruments se sont tus en même temps que leur chant.']]]],
 'Le convoi':[
  ['Les livrer',[['serena','joie','Ils ont pleuré en voyant les chariots. Ça fait du bien, pour une fois.'],['varenko','neutre','Ne vous y habituez pas.']]],
  ['Les garder',[['serena','tristesse','Et le village, Maréchale ?'],['varenko','neutre','Il attendra. Le front, lui, n\'attend pas.']]]],
 'Le Pont de Hautbrune':[
  ['Garder',[['kessler','joie','Il est à nous. Qu\'ils viennent le chercher.'],['brune','determination','On viendra.']]],
  ['Le faire sauter',[['kessler','surprise','Boum ! … C\'était un beau pont, quand même.'],['brune','colere','Le pont de mon grand-père. Vous l\'avez fait sauter. Je le reconstruirai, même en bois.']]]],
 'Une médaille pour Pip':[
  ['La donner',[['pip','joie','Une vraie médaille ! Je l\'envoie à Papa tout de suite !'],['kessler','moqueur','Accroche-la bien, gamin. Ça tombe vite, ces trucs-là.']]],
  ['Le féliciter',[['pip','tristesse','Juste… des félicitations ? D\'accord.'],['varenko','neutre','Une médaille se gagne deux fois, Arkhan. Continuez.']]]],
 'Le sort de Tobias':[
  ['Exécuter',[['tobias','peur','Mes notes… personne ne saura les finir.'],['serena','tristesse','C\'était le seul, ici, qui comprenait nos machines.']]],
  ['L\'épargner',[['tobias','surprise','Vous me laissez mes outils ?'],['serena','neutre','Je vous laisse vos questions. On en reparlera.'],['kessler','colere','Il va encore copier nos Titans.']]]],
 'Une lettre du père de Pip':[
  ['Répondre',[['pip','joie','Vous avez écrit ça à Papa ? Vraiment ?'],['varenko','neutre','Ne me faites pas mentir.']]],
  ['Lui donner raison',[['pip','colere','Il peut écrire autant qu\'il veut. Je reste.'],['kessler','moqueur','Le gamin a du caractère. C\'est déjà ça.']]]],
 'La garnison de Fort Givre':[
  ['La laisser partir',[['gaspard','surprise','Mes hommes, libres ? … Je vous dois ça.'],['varenko','neutre','Qu\'ils racontent ce qu\'ils ont vu. La peur voyage plus vite que nous.']]],
  ['Prisonniers',[['varenko','neutre','Enfermez-les. Ils serviront de monnaie d\'échange.']]],
  ['Exécuter',[['kessler','colere','Ils avaient posé les armes, Maréchale.'],['varenko','neutre','Je sais. Le message n\'en sera que plus clair.']]]],
 'Le Sanctuaire des Brumes':[
  ['Épargner',[['odran','neutre','Vous avez regardé la carte avant de brûler. C\'est un début.'],['serena','doute','Leurs relevés ressemblent aux miens. C\'est ça qui m\'inquiète.']]],
  ['Le raser',[['odran','colere','Vous effacez ce qui aurait pu vous sauver.'],['kessler','neutre','Il parle toujours comme ça, le moine ?']]]],
 'La mère de Gaspard':[
  ['La laisser',[['kessler','neutre','Elle ne nous a rien fait. Qu\'elle garde son château.','?!gaspardMort'],['gaspard','determination','Merci. Ce ne sera pas oublié.'],
    ['kessler','tristesse','Elle a déjà perdu son fils. Ça suffit.','?gaspardMort']]],
  ['La prendre',[['gaspard','colere','Touchez à un seul de ses cheveux et je vous traquerai jusqu\'à votre Faille.'],['kessler','doute','… Je n\'aime pas ça, Maréchale.','?!gaspardMort'],
    ['kessler','doute','Une mère en otage, après lui avoir pris son fils. On tombe bas.','?gaspardMort']]]],
 'Les mineurs':[
  ['Les laisser',[['serena','neutre','Ils connaissaient chaque galerie. On aurait pu apprendre.'],['varenko','neutre','Nous ne sommes pas venus étudier, Moll.']]],
  ['Les faire',[['serena','tristesse','Ils creusent pour nous, maintenant. Sous la menace.'],['kessler','neutre','Au moins, ils sont vivants.']]]],
 "L'offre de Corwin":[
  ['Payer', null], // départagé ci-dessous selon la fin du libellé
  ['Refuser',[['corwin','colere','Comme vous voudrez. Mes hommes vont se battre deux fois plus fort, maintenant.']]]],
 "L'émissaire d'Ilmara":[
  ['Recevoir',[['alderic','joie','Je rends grâce à votre seigneurie pour cet accueil. Daignerez-vous me dire, Madame, ce qui pousse Ostral à franchir la Faille ?'],
    ['varenko','neutre','Survivre.'],
    ['alderic','doute','Survivre… Madame, je vous ferai une confidence. Sa Majesté sait que la Sève faiblit en ce royaume. Elle croyait que c\'était l\'âge du monde. Elle n\'en est plus si certaine.'],
    ['alderic','neutre','Voilà parole que la Reine-Mère entendra. Car c\'est aussi le seul vœu de son peuple, Madame.'],
    ['varenko','neutre','Une trêve n\'est pas une paix. Dites-le-lui.']]],
  ['Le renvoyer',[['alderic','neutre','Ainsi votre seigneurie refuse jusqu\'à l\'entretien. Soit. Je porterai votre silence à Sa Majesté.'],
    ['alderic','neutre','Permettez qu\'en partant je vous confie une chose, Madame : vous ressemblez fort à ceux que vous combattez.'],
    'La Maréchale le regarde partir sans un mot.']],
  ['Le faire abattre',[['alderic','peur','Madame… on ne lève point la main sur un messager. C\'est la plus vieille loi des royaumes.'],
    ['varenko','neutre','Nous ne sommes pas de vos royaumes.'],
    ['alderic','determination','Alors que Dieu garde vos âmes, car Sa Majesté, elle, ne les gardera point.'],
    'Messire Aldéric Vauclair n\'est jamais rentré à Aldaria.',
    ['veyne','peur','On vient de fermer la seule porte qui restait.']]]],
 'La Sève en secret':[
  ['Autoriser',[['serena','joie','Merci. Je ne dirai rien à personne. Surtout pas à l\'Archonte.']]],
  ['Refuser',[['serena','colere','Très bien. Je continuerai à ne pas savoir.'],['varenko','neutre','C\'est mieux ainsi, Moll.']]]],
 'Une réserve pour Hautbrune':[
  ['L\'envoyer',[['veyne','neutre','Merci. Je n\'aime pas les ponts sans porte de sortie.']]],
  ['La garder',[['veyne','doute','Alors on tiendra sans. On verra bien.']]]],
 'Réfugiés dans les ruines':[
  ['Les nourrir',[['kessler','joie','Regardez-les manger. Personne ne mange comme quelqu\'un qui a eu faim.'],'Plus tard, on raconte à Ferrand que des soldats d\'Ostral ont partagé leur pain.']],
  ['Les chasser',[['kessler','tristesse','Ils ne sont même pas armés.'],['varenko','neutre','Ils mangeraient nos rations. Continuez.']]]],
 "L'ordre de Malvek":[
  ['Obéir',[['serena','tristesse','Je lancerai les pompes. Et je compterai chaque village.'],['varenko','neutre','Exécution.']]],
  ['Lire',[['veyne','surprise','Tout le monde l\'a entendu. Il n\'y a plus de secret, maintenant.'],['kessler','colere','Drainer jusqu\'à la dernière goutte ? On n\'est pas venus pour ça.']]],
  ['Brûler',[['serena','determination','Il n\'existe plus. Et nous non plus, si l\'Archonte l\'apprend.'],['varenko','colere','Vous venez de nous mettre tous en danger.']]]],
 'Le tournant de Varenko':[
  ['Lui demander',[['varenko','determination','… Bien. Je ne sers plus l\'Archonte. Je sers ce qu\'il reste d\'Ostral.']]],
  ['Ne rien',[['varenko','neutre','Vous avez bien fait. Je n\'aurais pas su quoi répondre.']]]],
 'Pip est captif':[
  ['Préparer',[['kessler','determination','On va le chercher, le gamin. Personne ne reste derrière.']]],
  ['L\'abandonner',[['kessler','colere','On le laisse là-bas ? Il a cru en nous !'],['varenko','neutre','Il servait Ostral. Ostral continue.']]]],
 '#captif3':[
  ['Préparer',[['varenko','neutre','Préparez une colonne. Nous ne laissons personne.']]],
  ['L\'abandonner',[['varenko','neutre','Rayez ce nom des registres.'],['kessler','tristesse','On n\'abandonne pas les siens. Pas comme ça.']]]],
 'Corwin exige une place':[
  ['Accepter',[['corwin','joie','Enfin une vraie place. Je savais que vous étiez raisonnable.']]],
  ['Refuser',[['corwin','colere','On en reparlera. Les contrats, ça se renégocie.']]]],
};
const REACT_CORWIN = {
  quitte:[['corwin','joie','Plaisir de faire affaire. Mes hommes rentrent à Valmoor.']],
  rejoint:[['corwin','joie','Nouveau contrat, nouveau drapeau. Ne me demandez pas de l\'aimer.'],['varenko','neutre','Vous serez surveillé, Vale.']],
};
function reactLines(title, label){
  let key = title;
  if (/ est captif$/.test(title) && !(title==='Pip est captif' && stepAt(C.step)==='#ARC2')) key='#captif3';
  const R = REACT[key]; if (!R || !label) return [];
  const hit = R.find(([p])=>label.startsWith(p)); if (!hit) return [];
  let L = hit[1];
  if (!L && key==="L'offre de Corwin") L = REACT_CORWIN[/rejoint/.test(label)?'rejoint':'quitte'];
  if (!L) return [];
  return L.map(x=> typeof x==='string' ? {w:'',e:'',t:x,raw:1} : Object.assign({w:x[0],e:x[1],t:x[2]}, x[3]?{c:x[3]}:{}));
}
// le choix joue sa réaction, puis applique ses effets (l'ordre compte pour l'offre de Corwin, qui termine la mission)
const _choose0 = choose;
choose = function(title, text, opts, who){
  if (!C || title==='Défaite' || title==='Le prologue') return _choose0(title, text, opts, who);
  const fxs = {};
  const o2 = opts.filter(Boolean).map(([label,fx,dis])=>{ fxs[label]=fx; return [label, null, dis]; });
  return _choose0(title, text, o2, who).then(async label=>{
    const L = prepLines(reactLines(title, label), title);
    if (L.length) await playLines(L);
    const fx = fxs[label]; if (fx) fx();
    saveC();
    return label;
  });
};

// ---------- hiver : « Pris par la neige » (la première fois qu'une de nos unités se réveille enneigée) ----------
const NEIGE0 = TUTO.neige;
afterTurnStart = (old => function(){ old();
  if (!G || G.over || G.turn!=='O' || OPT.tuto===false || TSEEN.neige) return;
  if (!G.units.some(u=>u.side==='O' && enneigee(u))) return;
  // sans Kessler, c'est le général de la mission qui explique (sans la pique)
  TUTO.neige = NEIGE0;
  if (typeof C!=='undefined' && C && CAMP && !present('kessler')){ const g=G.gen.O in GEN && OGENS.includes(G.gen.O) ? G.gen.O : 'varenko'; TUTO.neige=NEIGE0.slice(1).map(([w,e,t])=>[g,e,t]); }
  let n=0; const go=()=>{ if (!G || G.over || G.turn!=='O') return; if ((st.busy || $('scene').classList.contains('on') || (typeof IT!=='undefined' && IT.k)) && n++<60){ setTimeout(go,300); return; } tuto('neige'); };
  setTimeout(go,900);
})(afterTurnStart);

// ---------- échanges de rivaux propres à une mission (sinon : celui de l'arc) ----------
const MISRIV = {
 M11B:{a:'kessler',b:'gaspard',l:[['gaspard','colere','Vous êtes chez moi, Kessler. Essuyez vos bottes.'],['kessler','moqueur','J\'ai un bras en métal et des bottes pleines de boue. Je fais ce que je peux.'],['gaspard','determination','Alors faites-le dehors.']]},
 M15A:{a:'kessler',b:'gaspard',l:[['gaspard','neutre','Il fait trop froid pour un duel.'],['kessler','joie','Parfait, mon bras ne gèle pas. Le tien, si.'],['gaspard','moqueur','…C\'est déloyal.']]},
 M17B:{a:'kessler',b:'gaspard',l:[['gaspard','colere','Ces chevaux ont été élevés par mon père. N\'y touchez pas.'],['kessler','surprise','Je comptais pas les manger, hein.'],['gaspard','doute','Avec vous, on ne sait jamais.']]},
 M22B:{a:'kessler',b:'gaspard',l:[['gaspard','determination','Si je dois tomber, que ce soit sur ce pont.'],['kessler','neutre','Personne ne tombe avant la fin de la bataille, chevalier.'],['gaspard','moqueur','Vous dites ça à chaque fois.']]},
 M14A:{a:'varenko',b:'brune',l:[['brune','colere','Ces vignes ont cent ans. Marchez autour, si vous savez faire.'],['varenko','neutre','Je marcherai où l\'ennemi se cache.'],['brune','moqueur','Alors regardez bien : il se cache derrière chaque cep.']]},
 M20:{a:'varenko',b:'brune',l:[['brune','moqueur','Encore une prison à prendre, Maréchale ? Vous perdez beaucoup de monde.'],['varenko','neutre','Je reprends tout ce que je perds.'],['brune','doute','Ça, j\'ai remarqué.']]},
 F1:{a:'varenko',b:'brune',l:[['brune','tristesse','On se sera battues tout le long, vous et moi.'],['varenko','neutre','Et vous êtes encore debout. Peu de gens peuvent le dire.'],['brune','determination','Alors finissons-en debout.']]},
 M17A:{a:'pip',b:'corwin',l:[['corwin','colere','Tu reviens dans mon port ? T\'as rien retenu la première fois ?'],['pip','determination','Si. Par où tes navires s\'enfuient.'],['corwin','moqueur','…Le gamin prend des notes, maintenant.']]},
};
MISRIV.F2 = MISRIV.F1;
rivalExchange = (old => function(){
  if (typeof CAMP!=='undefined' && CAMP && C && C.cur && MISRIV[C.cur]){ const R=MISRIV[C.cur];
    const go=G.gen.O==='corwinO'?'corwin':G.gen.O, ga=barkGen('A'); if (R.a===go && R.b===ga) return R.l; }
  return old(); })(rivalExchange);

// ---------- mort de Pip / général abandonné : l'annonce tombe une mission plus tard ----------
function annonce(g, now){ if (!C || !g) return; C.annonces=C.annonces||[]; if (C.annonces.some(a=>a.g===g)) return;
  C.annonces.push({g, at: now ? -1 : C.done.length}); saveC(); }
function annonceLines(g){
  const pip = g==='pip', nom=NOMS[g]||g, f=FEM.includes(g);
  const met = C.done.includes('M13') && !!C.f.emissaire, em=C.f.emissaire;
  const L=[];
  if (!met){ L.push(narr(pip ? 'Une lettre arrive d\'Aldaria : Pip est mort en captivité.' : `Personne n'est venu chercher ${nom}. On ne ${f?'la':'le'} reverra plus.`)); return L; }
  if (em==='abattre'){
    L.push(say('ilmara','Vous avez abattu mon chambellan. Je ne vous enverrai plus personne.','colere'));
    L.push(pip ? say('ilmara','Le jeune Arkhan est mort dans nos geôles. Vous ne l\'avez pas réclamé. Nous l\'avons enterré. C\'est plus que vous n\'avez fait pour Aldéric.','neutre')
               : say('ilmara',`Le général ${nom} restera ici. Vous ne l'avez pas réclamé${f?'e':''}. Je ne ${f?'la':'le'} rendrai pas.`,'neutre'));
  } else {
    if (em==='renvoyer') L.push(say('alderic','Vous m\'avez jadis renvoyé sans un mot, Madame. Je ne vous rendrai point la pareille.','neutre'));
    if (pip){ L.push(say('alderic','Madame la Maréchale. Il m\'échoit de vous porter une nouvelle que nul messager ne souhaite porter.','tristesse'));
      L.push(say('alderic','Le jeune Arkhan s\'est éteint en nos geôles. Personne n\'est venu le quérir.','tristesse'));
      L.push(say('alderic','Sa Majesté a ordonné qu\'on lui rende les honneurs dus à un officier. Elle vous fait tenir ses effets.','neutre')); }
    else { L.push(say('alderic',`Le général ${nom} demeure en nos murs. Nul ne l'a réclamé${f?'e':''}, et Sa Majesté ne ${f?'la':'le'} rendra point.`,'neutre'));
      L.push(say('alderic',`Vous ne ${f?'la':'le'} reverrez plus, Madame. Je tenais à vous le dire en personne.`,'tristesse')); }
  }
  if (pip && present('kessler')) L.push(say('kessler','On l\'a laissé là-bas. On l\'a laissé, et c\'est eux qui l\'enterrent.','colere'));
  if (present('varenko')) L.push(say('varenko', pip && em!=='abattre' ? '… Merci, Messire. Vous pouvez disposer.' : (pip ? '… C\'est noté.' : 'C\'est noté.'),'neutre'));
  return L;
}
async function flushAnnonces(){
  if (!C || !C.annonces || !C.annonces.length) return;
  const due=C.annonces.filter(a=>C.done.length>a.at); if (!due.length) return;
  C.annonces=C.annonces.filter(a=>!due.includes(a)); saveC();
  for (const a of due) await playLines(annonceLines(a.g));
}
showNewRevs = (old => async function(){ await flushAnnonces(); return old(); })(showNewRevs);

// ---------- arc 3 : mêmes bâtiments et mêmes unités des deux côtés ----------
// bâtiments : pour chaque type qu'Aldaria possède, Ostral en a autant (neutre le plus proche de son QG, sinon une plaine libre près de lui)
function parityBuildings(map, own, W, H){
  const hq=s=>{ for (let y=0;y<H;y++) for (let x=0;x<W;x++) if (map[y][x]==='qg' && own[y][x]===s) return [x,y]; return null; };
  const qO=hq('O'), qA=hq('A'); if (!qO) return;
  const d=(x,y,q)=>Math.abs(x-q[0])+Math.abs(y-q[1]);
  for (const t of ['caserne','usine','ville','base','port']){
    const cnt=s=>{ let n=0; for (let y=0;y<H;y++) for (let x=0;x<W;x++) if (map[y][x]===t && own[y][x]===s) n++; return n; };
    let miss=cnt('A')-cnt('O');
    while (miss>0){
      // un bâtiment neutre de ce type, plus près de notre QG que du leur
      let best=null, bd=1e9;
      for (let y=0;y<H;y++) for (let x=0;x<W;x++) if (map[y][x]===t && own[y][x]==null && (!qA || d(x,y,qO)<=d(x,y,qA)) && d(x,y,qO)<bd){ bd=d(x,y,qO); best=[x,y]; }
      if (!best && t!=='port'){ // sinon : on le construit sur une plaine libre près du QG (pas collé à lui)
        for (let y=0;y<H;y++) for (let x=0;x<W;x++){ const dd=d(x,y,qO); if (map[y][x]==='plaine' && dd>=2 && (!qA || dd<d(x,y,qA)) && dd<bd){
          let near=false; for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ const X=x+dx,Y=y+dy; if (X>=0&&Y>=0&&X<W&&Y<H && own[Y][X]) near=true; } if (!near){ bd=dd; best=[x,y]; } } }
        if (best) map[best[1]][best[0]]=t; }
      if (!best) break;
      own[best[1]][best[0]]='O'; miss--; }
  }
}
// unités : Ostral reçoit la même armée qu'Aldaria (chacun son palier), Aldaria garde une infanterie de plus
missionCfg = (old => function(id){ const cfg=old(id); const m=MIS[id];
  if (m && m[1]===3){
    cfg.parity=true;
    const F=FORCES[id]||FORCES.M1, O=F.A.map(x=>x.slice());
    const inf=O.find(x=>x[0]==='inf'); if (inf && inf[1]>1) inf[1]--; else { const il=O.find(x=>x[0]==='infl'); if (il && il[1]>0) il[1]--; }
    // on ne retire jamais rien à Ostral : s'il avait déjà plus d'une famille (siège de la Faille), il le garde
    for (const [f,n] of cfg.armyO){ const x=O.find(y=>y[0]===f); if (x) x[1]=Math.max(x[1],n); else O.push([f,n]); }
    cfg.armyO=O.filter(x=>x[1]>0);
  }
  return cfg; })(missionCfg);

// ---------- mode Admin : triche depuis l'état-major ----------
(()=>{
  const b=document.createElement('button'); b.id='hqCheat'; b.textContent='Triche'; b.style.display='none';
  $('hqMenu').parentElement.insertBefore(b, $('hqRev'));
  const m=document.createElement('div'); m.className='modal'; m.id='mcheatHQ'; m.style.zIndex=27;
  m.innerHTML='<div class="box" style="width:380px"><h2>Triche — état-major</h2><div id="chqL" style="display:flex;flex-direction:column;gap:6px"></div><p style="text-align:right;margin:10px 0 0"><button id="chqX">Fermer</button></p></div>';
  document.body.appendChild(m);
  const L=()=>$('chqL'), sel=(id,opts)=>`<select id="${id}" style="width:100%">${opts.map(([v,n])=>`<option value="${v}">${n}</option>`).join('')}</select>`;
  const done=()=>{ saveC(); hide('mcheatHQ'); openHQ(); };
  const sub=(html,ok)=>{ L().innerHTML=html+'<div style="display:flex;gap:6px;justify-content:flex-end"><button id="chqBack">Retour</button><button id="chqOk">Valider</button></div>';
    $('chqBack').onclick=fill; $('chqOk').onclick=()=>{ ok(); }; };
  const num=(id,lab,v,mn,mx)=>`<label style="display:flex;justify-content:space-between;gap:8px">${lab}<input type="number" id="${id}" min="${mn}" max="${mx}" value="${v}" style="width:80px"></label>`;
  const items=()=>[
    ['Régler la loyauté…',()=>sub(OGENS.concat(C.st.corwin==='allie'?['corwin']:[]).map(g=>num('cq_'+g,NOMS[g],C.loy[g],0,100)).join(''),
      ()=>{ for (const g in C.loy) if ($('cq_'+g)) C.loy[g]=Math.max(0,Math.min(100,+$('cq_'+g).value||0)); done(); })],
    ['Sauter à une mission…',()=>sub(sel('cqMis',Object.keys(MIS).filter(k=>!/^F/.test(k)&&MAPS[MIS[k][4]]).map(k=>[k,k+' — '+MIS[k][0]])),()=>{
      const id=$('cqMis').value;
      if (/^P/.test(id)){ C.pro=+id[1]-1; C.step=0; }
      else { C.pro=4; C.f.proFini=true; const i=ROUTE.findIndex(s=>s===id || (Array.isArray(s)&&s.includes(id))); if (i>=0) C.step=i; else if (id==='M10bis') C.step=ROUTE.indexOf('M10'); else if (id==='M20bis') C.step=ROUTE.indexOf('M20'); }
      C.cur=null; C.mid=null; done(); })],
    ['Obtenir toutes les Révélations',()=>{ C.revs=Object.keys(REV); done(); }],
    ["Changer l'état d'un général…",()=>sub(sel('cqG',OGENS.concat(['corwin']).map(g=>[g,NOMS[g]]))+sel('cqS',[['ok','Présent'],['captif','Captif'],['mort','Mort'],['traitre',"Passé à l'ennemi"],['abandonne','Abandonné'],['renvoye','Renvoyé'],['allie','Allié (Corwin)'],['ennemi','Ennemi (Corwin)']]),()=>{
      const g=$('cqG').value, s=$('cqS').value; C.st[g]=s;
      if (s==='captif'){ C.captive=g; C.captiveSince=0; } else if (C.captive===g) C.captive=null;
      if (g==='corwin' && s==='allie' && C.loy.corwin==null) C.loy.corwin=50; done(); })],
    ['Brutalité et résistance…',()=>sub(num('cqB','Brutalité',C.brut,-100,100)+num('cqR','Résistance d\'Aldaria',C.resist,-20,20),()=>{ C.brut=+$('cqB').value||0; C.resist=+$('cqR').value||0; done(); })],
    ['Voir une fin…',()=>sub(sel('cqF',Object.keys(ALL_VARIANTS).flatMap(F=>ALL_VARIANTS[F].map(v=>[F+'|'+v,FIN_NOM[F]+' — '+v]))),async()=>{
      const [F,v]=$('cqF').value.split('|'); const prev=C.ending; hide('mcheatHQ'); C.ending={F,v}; await showEnding(); C.ending=prev; saveC(); })],
    [(OPT.allMis?'✓ ':'')+'Déverrouiller toutes les missions',()=>{ OPT.allMis=!OPT.allMis; if (typeof saveOpt==='function') saveOpt(); fill(); if (typeof toast==='function') toast(OPT.allMis?'Toutes les missions sont jouables depuis la carte (sans faire avancer la campagne).':'Missions de nouveau verrouillées.'); }],
  ];
  function fill(){ L().innerHTML=''; for (const [n,f] of items()){ const x=document.createElement('button'); x.textContent=n; x.onclick=()=>{ sfx('clic'); f(); }; L().appendChild(x); } }
  b.onclick=()=>{ fill(); show('mcheatHQ'); }; $('chqX').onclick=()=>hide('mcheatHQ');
  setInterval(()=>{ b.style.display = OPT.admin && $('mhq').classList.contains('on') ? '' : 'none'; if (!OPT.admin && OPT.allMis) OPT.allMis=false; }, 400);
})();

// ---------- La Route des Réfugiés : une interlude, un compromis à trouver avant de combattre ----------
const RATIONS = "Les rations du convoi";
function ratLines(og, ag){
  const f=FEM.includes(og);
  return [narr("Sur la route de Ferrand, le convoi de rations destiné à nos armées rattrape une colonne de réfugiés. Des civils d'Ostral."),
    say(og,"Des civils d'Ostral. Ils ont fui par la Faille. Ils n'ont nulle part où aller.",'tristesse'),
    say(ag,"Des enfants… C'est ça, votre armée d'invasion ?",'doute'),
    say(ag,"Vos chariots sentent le pain. Et vos propres gens meurent de faim derrière moi.",'determination'),
    say(og,"Ces rations sont pour nos soldats. Sans elles, l'armée ne tiendra pas une semaine.",'doute'),
    say(ag,"Alors passez de force. Mais il faudra me passer dessus, et vos réfugiés resteront le ventre vide. Ostral affame déjà son peuple. Vous allez continuer ?",'colere'),
    say(og,"Et si je leur donne tout, ce sont nos soldats qui auront faim au prochain combat.",'tristesse'),
    say(ag,"Il y a un milieu. Une part pour eux, et je laisse passer le reste. Personne ne mange assez. Mais personne ne meurt ce soir.",'neutre'),
    say(og,'… La décision vous revient.','determination')];
}
// effets : brutalité et loyauté de chacun selon son caractère
const RAT_FX = {
  combat:{brut:10, loy:{varenko:1,kessler:-1,serena:-2,veyne:-1,pip:0}, resp:-3},
  partage:{brut:-5, loy:{varenko:0,kessler:1,serena:1,veyne:2,pip:1}, resp:1},
  abandon:{brut:-10, loy:{varenko:-2,kessler:1,serena:2,veyne:0,pip:-1}, resp:3}};
function ratApply(k){ const F=RAT_FX[k]; brut(F.brut); for (const g in F.loy){ const n=F.loy[g]; if (n && present(g)) loy(g, n>0?up(n):dn(-n)); } resp('brune',F.resp); C.f.rations=k; }
startMission = (old => async function(id){
  if (id!=='M20bis' || REPLAY || !C || C.f.rations) return old(id);
  CAMP=true; C.cur=id; C.mid=null; saveC(); screen(null); hide('mhq'); hide('mroute');
  const mm=MIS[id], og=oGenFor(id), ag=aGenFor(id)==='brune'?'brune':aGenFor(id);
  $('brA').textContent=ARC_NOM[mm[1]].toUpperCase(); $('brT').textContent=mm[0]; $('brS').textContent='Interlude · '+SEASONN[mm[5]];
  drawMini($('brC'), mapFor(id), mm[5]); show('mbrief');
  await playLines(ratLines(og, ag));
  const f=FEM.includes(og);
  REACT[RATIONS]=[
    ['Combattre',[[og,'determination','Les rations passeront. Les réfugiés suivront s\'ils peuvent.'],[ag,'colere','Vous affamez vos propres enfants. Alors battez-vous.']]],
    ['Partager',[[ag,'doute','Une part. Ce n\'est pas assez… mais c\'est plus qu\'Ostral ne leur a jamais donné.'],[og,'neutre','Nos soldats serreront leur ceinture. Moi aussi.']]],
    ['Abandonner',[[og,'tristesse','Donnez-leur tout. L\'armée attendra.'],[ag,'surprise',`… Vous êtes ${f?'sérieuse':'sérieux'} ?`],[og,'determination','Nourrissez-les.'],
      'Ce soir-là, les réfugiés d\'Ostral mangent à leur faim. Les soldats, eux, se couchent le ventre vide.']]];
  const label = await choose(RATIONS, "Brune barre la route. Les réfugiés d'Ostral ont faim, et les rations sont destinées à l'armée.",[
    ['Combattre et garder les rations',()=>ratApply('combat')],
    ['Partager les rations',()=>ratApply('partage')],
    ['Abandonner la cargaison aux réfugiés',()=>ratApply('abandon')]], ag);
  hide('mbrief'); saveC();
  if (C.f.rations==='combat'){ C.cur=null; return old(id); }   // le combat d'escorte a lieu
  CAMP=false; return missionWon(id);                              // compromis : la mission est réglée sans combattre
})(startMission);
// la réplique de fin de Brune (« J'ai laissé passer le dernier chariot ») ne concerne que le combat
playScene = (old => function(key, part='avant'){
  if (key==='M20bis' && C && C.f && C.f.rations && C.f.rations!=='combat') return Promise.resolve();
  if (key==='M20bis' && part==='avant' && C && C.f && C.f.rations==='combat') return Promise.resolve();   // déjà joué dans l'interlude
  return old(key, part); })(playScene);

// ---------- Corwin compte ses pertes (Le Comptoir de Corwin) ----------
newGame = (old => function(cfg){ const r=old(cfg); G.valA0=G.units.filter(u=>u.side==='A').reduce((s,u)=>s+U(u).cost,0); G.lossA=0; return r; })(newGame);
kill = (old => function(u, by){ const side=u.side, cost=U(u).cost; const r=old(u, by);
  if (side==='A' && G && !G.over){ G.lossA=(G.lossA||0)+cost;
    if (typeof CAMP!=='undefined' && CAMP && C && C.cur==='M12B' && G.valA0 && G.lossA*2>=G.valA0 && !C.f.corwinOffre){
      const go=()=>{ if (!G || G.over || C.f.corwinOffre) return; if (G.turn!=='O' || st.busy){ setTimeout(go,400); return; } corwinDeal(true); }; setTimeout(go,400); } }
  return r; })(kill);
