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
    r._cap = cap; return r; })
    .filter(l=>l._cap || !OGENS.includes(l.w) || !C || present(l.w));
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
  ['Obéir',[['pip','tristesse','Papa a toujours le dernier mot. Même ici.'],['kessler','doute','Il se battait bien, pourtant.']]]],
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
