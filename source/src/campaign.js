"use strict";
// ======================= CAMPAGNE : données et règles =======================
const OGENS = ['varenko','kessler','serena','veyne','pip'];
const AGENS = ['brune','corwin','odran','tobias','gaspard'];
const NOMS = {emeutiers:'les émeutiers',personne:'personne',pipT:'Pip',varenkoT:'Varenko',kesslerT:'Kessler',serenaT:'Séréna',veyneT:'Veyne',garnison:"Garnison d'Aldaria",garnisonM:'Garnison de Malvek',varenko:'Varenko',kessler:'Kessler',serena:'Séréna',veyne:'Veyne',pip:'Pip',corwin:'Corwin',brune:'Brune',odran:'Odran',tobias:'Tobias',gaspard:'Gaspard',ilmara:'Ilmara',malvek:'Malvek',emissaire:'Émissaire'};
const ARC_NOM = {0:"Prologue — Le monde qui s'éteint",1:"Arc 1 — L'Envahissement",2:'Arc 2 — La Guerre pour ce monde',3:'Arc 3 — Deux mondes, une faille',4:'Mission finale'};
// mission : [titre, arc, général Ostral, général Aldaria, carte, saison, brouillard, objectif]
const MIS = {
 P1:['Les Greniers vides',0,'kessler','emeutiers','P1','cendre',0], P2:["L'Expédition Moll",0,'pip','emeutiers','P2','cendre',0,{escort:'expe'}],
 P3:["L'Ouverture",0,'veyne','emeutiers','P3','cendre',1,{hold:6,waves:[2,4]}], P4:['Au bord de la Faille',0,'varenko','personne','P4','cendre',0,{march:1}],
 M0:['La Traversée',1,'kessler',null,'M0','printemps',0], M1:['Tête de pont',1,'serena','brune','M1','printemps',0],
 M2A:['Le Gué des Saules',1,'veyne','odran','M2A','printemps',0], M2B:['Les Moulins de Ferrand',1,'varenko','brune','M2B','printemps',0],
 M3A:['Port de Valmoor',1,'pip','corwin','M3A','ete',0], M3B:['Les Collines de Marbre',1,'kessler','gaspard','M3B','ete',0],
 M4A:["L'Abbaye des Étoiles",1,'serena','odran','M4A','ete',0], M4B:['La Route du Sel',1,'varenko','corwin','M4B','ete',0,{convoy:1}],
 M5A:['Le Pont de Hautbrune',1,'kessler','brune','M5A','automne',0], M5B:['Les Marais de Grisaille',1,'pip','gaspard','M5B','automne',0],
 M6:['Les Forges de Grell',1,'serena','tobias','M6','automne',0],
 M7A:['Fort Givre',1,'varenko','gaspard','M7A','hiver',0,{msg:1,noBuild:1,renfO:4}], M7B:['La Baie des Brumes',1,'veyne','corwin','M7B','hiver',1,{msg:1}],
 M8:['Le Retour de flamme',1,'pip','brune','M8','hiver',0,{hold:10,evac:6,waves:[3,6,9],aggr:1,minEvac:4,wave:3,noProd:1}],
 M9A:["Les Carrières d'Orbe",2,'kessler','gaspard','M9A','printemps',0], M9B:['Le Sanctuaire des Brumes',2,'serena','odran','M9B','printemps',1],
 M10:['Libération de Pip',2,'varenko','brune','M10','printemps',1,{prison:1}], M10bis:['La Forêt de Cendres',2,'veyne','gaspard','M10bis','printemps',1],
 M11A:["L'Archipel des Sternes",2,'veyne','corwin','M11A','ete',1], M11B:['Montclair',2,'kessler','gaspard','M11B','ete',0],
 M12A:['Les Mines de Sève',2,'serena','tobias','M12A','ete',1], M12B:['Le Comptoir de Corwin',2,'pip','corwin','M12B','ete',1],
 M13:['Reconquête',2,'kessler','brune','M1','automne',1],
 M14A:['Les Vignes de Hauteval',2,'varenko','brune','M14A','automne',1], M14B:['Le Débarquement de Sable-Gris',2,'veyne','corwin','M14B','automne',1],
 M15A:['Le Col des Loups',2,'kessler','gaspard','M15A','hiver',1], M15B:['Le Lac gelé',2,'serena','odran','M15B','hiver',1],
 M16A:["La Forteresse d'Aubeterre",2,'varenko','gaspard','M16A','hiver',1], M16B:['Les Plaines de Rouvre',2,'pip','brune','M16B','hiver',0],
 M16C:["L'Observatoire d'Odran",2,'veyne','odran','M16C','hiver',1],
 M17A:['Le Port de Valmoor (renforcé)',2,'pip','corwin','M17A','printemps',1], M17B:['Les Haras de Bellegarde',2,'kessler','gaspard','M17B','printemps',1],
 M18:['La Chute de Hautbrune',2,'veyne','brune','M18','printemps',1,{hold:12,minBurn:5,waves:[3,6,9]}],
 M19A:['Les Ruines de Ferrand',3,'kessler','gaspard','M19A','ete',1], M19B:['Le Ciel de Cendres',3,'varenko','corwin','M19B','ete',1],
 M20:['Libération',3,'varenko','brune','M20','ete',1,{prison:1}], M20bis:['La Route des Réfugiés',3,'serena','brune','M20bis','ete',1,{escort:1}],
 M21A:['Les Forges de Grell',3,'serena','tobias','M21A','automne',1], M21B:['Le Barrage de Sève',3,'veyne','odran','M21B','automne',1],
 M22A:['La Dernière Ligne',3,'pip','corwin','M22A','automne',1], M22B:['Le Pont des Deux Mondes',3,'kessler','gaspard','M22B','automne',1],
 M22C:['Le Cœur de la Faille',3,'serena',null,'M22C','automne',1],
 M23:['Le Siège de la Faille',3,'varenko','brune','M23','hiver',1,{hold:12,p1:1}],
 F1:['La Conquête',4,'varenko','brune','F1','hiver',1], F2:['La Trêve',4,'varenko','brune','F2','hiver',1,{hold:10,conf:1}],
 F3:["Le Coup d'État",4,'veyne','brune','F3','hiver',1], F4:['La Faille refermée',4,'kessler','brune','F4','hiver',1,{hold:10,gate:1}],
 F5:['Deux mondes, une faille',4,'serena','garnisonM','F5','hiver',1,{machine:1}]};
const FIN_NOM = {F1:'La Conquête',F2:'La Trêve',F3:"Le Coup d'État",F4:'La Faille refermée',F5:'Deux mondes, une faille'};
// déroulé : une étape = une mission fixe ou un choix de lieu
const ROUTE = ['M0','M1',['M2A','M2B'],['M3A','M3B'],['M4A','M4B'],['M5A','M5B'],'M6',['M7A','M7B'],'M8',
  '#ARC2',['M9A','M9B'],'M10',['M11A','M11B'],['M12A','M12B'],'M13',['M14A','M14B'],['M15A','M15B'],['M16A','M16B','M16C'],['M17A','M17B'],'M18',
  '#ARC3',['M19A','M19B'],'M20',['M21A','M21B'],['M22A','M22B','M22C'],'M23','#FIN'];
// Révélations
const REV = {
 R01:["Les puits taris","Conversation surprise","« Depuis que le ciel s'est déchiré, la Sève ne remonte plus dans le puits. Mon père disait qu'elle ne s'arrêtait jamais. »"],
 R02:["Relevés n° 4","Rapport technique","« L'énergie de la Faille a augmenté de 12 % en dix jours. Source inconnue. Je demande l'autorisation de poursuivre les mesures. — S. Moll »"],
 R03:["Carnet de Grell, page 31","Carnet","« Leurs machines ne brûlent ni bois ni charbon. Ce qui les fait tourner ressemble trop à notre Sève. »"],
 R04:["Ordre scellé","Ordre officiel","« Aucun échantillon de Sève ne sera analysé par les services d'Ostral. Les échantillons déjà prélevés seront détruits. — Malvek »"],
 R05:["Le ciel qui boit","Chant des moines","Les moines chantent un vieux chant sur « le ciel qui boit les rivières ». Il est gravé sur l'autel depuis des siècles."],
 R06:["Les mains de l'Archonte","Conversation avec Kessler","« Le jour où la Faille a faibli, j'étais au palais. Malvek s'est assis. Ses mains tremblaient. Je ne l'avais jamais vu s'asseoir. »"],
 R07:["Lettre interceptée","Lettre","« La prophétie parlait d'un ciel affamé. Je crains que nous y soyons. Gardez cela pour vous. — Ilmara »"],
 R08:["Le contrat de Papa","Confidence de Pip","« Mon père parle souvent d'un contrat avec la Faille. Il dit que c'est ce qui nous rendra riches. Je n'ai jamais compris. »"],
 R09:["Registre d'Ostral","Statistiques officielles","« Depuis l'ouverture de la Faille, le déclin des récoltes d'Ostral s'est arrêté. Cause officielle : la victoire. »"],
 R10:["Les cartes de l'aveugle","Cartes d'étoiles","Les cartes d'Odran montrent des lignes de Sève qui convergent toutes vers la Faille. Il les a dessinées au toucher."],
 R11:["Ce que Corwin a vu","Confidence de Corwin","« On m'a payé pour escorter des caisses de cristaux jusqu'à la Faille. Elles brillaient comme la Sève. »"],
 R12:["La parole de l'émissaire","Conversation","« La Reine-Mère sait que la Sève faiblit. Elle pensait que c'était l'âge du monde. Elle n'en est plus sûre. »"],
 R13:["Les Mines de Sève","Objet trouvé","Séréna : « Les filons se vident vers l'est. Vers la Faille. C'est elle qui aspire la Sève. »"],
 R14:["Journal de la taverne","Journal de Brune","« Les blessés ne guérissent plus aussi vite. Autrefois, une nuit près d'une source suffisait. »"],
 R15:["Les soins de première ligne","Rapport médical","« Nos soldats guérissent deux fois plus vite près de la Faille. Je recommande d'y installer les hôpitaux. — Varenko »"],
 R16:["Bulletin classé","Dossier secret","Les bulletins de santé de l'Archonte sont classés. Le dernier dit seulement : « Stable tant que l'apport continue. »"],
 R17:["Les plans de Tobias","Explication de Tobias","« Vos machines tombent en panne près de la Faille parce qu'elle les vide. Elle vide tout ce qui contient de la Sève. »"],
 R18:["L'atelier vide","Notes retrouvées","Dans les Forges, des notes inachevées de Tobias : « La Faille vide tout ce qui contient de la… » La page est brûlée."],
 R19:["Le cœur de la Faille","Inscription sur la machine","Au centre de la Faille, une machine reliée par un câble unique au trône de l'Archonte, de l'autre côté."],
 R20:["La confession de Séréna","Conversation","« C'est moi qui ai construit l'extracteur. On m'avait dit qu'il prenait de l'énergie dans le vide entre les mondes. »"],
 R21:["Le dernier ordre","Ordre officiel","« Drainez la région entière. Ce qui reste d'Aldaria n'a pas d'importance. — Malvek »"],
 R22:["Ce que voit l'aveugle","Conversation avec Odran","« La Sève peut couler dans les deux sens. Si on stabilise la Faille, vos deux mondes vivent. Moins bien, mais ils vivent. »"],
 R23:["Le nom de mon père","Confidence de Pip","« Le contrat, c'était l'extracteur. C'est mon père qui l'a payé. Je ne veux plus porter son nom. »"],
 R24:["Le prix d'un monde","Conversation avec Varenko","« Si la Faille se ferme, l'Archonte meurt. Je l'ai su avant vous. Je n'ai rien dit. »"],
 R25:["La carte des sources","Carte ancienne","Les moines gardent une carte d'Aldaria vieille de trois siècles. Les sources de Sève y sont deux fois plus nombreuses qu'aujourd'hui."]};
const SEVE = ['R10','R13','R17','R18','R25'], MALV = ['R16','R19','R24'];
const DIFF = {recrue:{n:'Recrue',f:1.5,inc:.8,dmg:.9,g:.8}, officier:{n:'Officier',f:1,inc:1,dmg:1,g:1}, archonte:{n:'Archonte',f:.8,inc:1.2,dmg:1.1,g:1.2}};

// ---------- état ----------
let C = null;
function newCampaign(diff){
  C = {v:1, diff, step:0, done:[], chosen:{}, cur:null,
    loy:{varenko:60,kessler:60,serena:60,veyne:60,pip:50,corwin:50}, last:{}, st:{varenko:'ok',kessler:'ok',serena:'ok',veyne:'ok',pip:'ok',corwin:'ennemi'},
    brut:0, resp:{brune:3,corwin:3,odran:3,tobias:3,gaspard:3}, resist:0, revs:[], newRevs:[], f:{}, captive:null, captiveSince:0, ending:null, seen:{}, pro:0};
  saveC(); return C;
}
function saveC(){ try{ localStorage.setItem('wt_campagne', JSON.stringify(C)); }catch(e){} }
function loadC(){ try{ const s=localStorage.getItem('wt_campagne'); if (s){ C=JSON.parse(s); return C; } }catch(e){} return null; }
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const etat = v => v>=80?'Fidèle':v>=60?'Confiant':v>=40?'Hésitant':v>=20?'Méfiant':'Au bord de la rupture';
const present = g => C.st[g]==='ok' || (g==='corwin' && C.st.corwin==='allie');
const lostGen = g => ['mort','traitre','renvoye','deserte','abandonne'].includes(C.st[g]);
function loy(g, d){ if (!(g in C.loy) || C.st[g]==='mort') return; C.loy[g]=clamp(C.loy[g]+d,0,100); C.last[g]=d;
  if (C.loy[g]===0 && present(g)){ C.st[g]= g==='pip'?'traitre': g==='corwin'?'traitre':'deserte'; C.f.news=(C.f.news||[]).concat(`${NOMS[g]} a quitté Ostral.`); } }
// brutalité (+) / clémence (−) ; la résistance suit : choix ordinaire ±1, grand tournant ±3
function brut(d){ C.brut=clamp(C.brut+d,-50,50); resist(Math.abs(d)>=10? Math.sign(d)*3 : Math.sign(d)); }
function resist(d){ C.resist=clamp(C.resist+d,-5,10); }
function resp(g,d){ if (g==='*'){ AGENS.forEach(k=>resp(k,d)); return; } C.resp[g]=clamp(C.resp[g]+d,0,10); }
function gainRev(r){ if (C.revs.includes(r)) return; if ((r==='R17'&&C.revs.includes('R18'))||(r==='R18'&&C.revs.includes('R17'))) return; C.revs.push(r); C.newRevs.push(r); if (typeof archiveAdd==='function') archiveAdd('revs',r); }
const has = r => C.revs.includes(r);
const nSeve = () => SEVE.filter(has).length, nMalv = () => MALV.filter(has).length;
const conf = g => present(g) && C.loy[g]>=60;
function pipKey(){ return C.f.pipEmancipe ? 'pipE' : 'pip'; }
function leastLoyal(excl=[]){ const l=OGENS.filter(g=>present(g)&&!excl.includes(g)); l.sort((a,b)=>C.loy[a]-C.loy[b]); return l[0]; }

// ---------- étapes ----------
function stepAt(i){ return ROUTE[i]; }
function nodeOptions(node){
  // options d'un choix de lieu, selon les règles validées
  let o = node.slice();
  // mission de libération : au choix, 2 missions après la capture
  if (C.captive && C.st[C.captive]==='captif' && C.captiveSince>=2){ if (C.captive==='pip' && C.f.pipChoix==='liberer') o.push('M10'); else if (C.captive!=='pip' && C.f.captifChoix==='liberer') o.push('M20'); }
  if (o.includes('M16C') && !m16cOpen()) o=o.filter(x=>x!=='M16C');
  if (o.includes('M22C') && !m22cOpen()) o=o.filter(x=>x!=='M22C');
  if (o.includes('M17A') && C.done.includes('M3A')) o=o.filter(x=>x!=='M17A');
  return o;
}
function m16cOpen(){ return C.resp.odran >= (C.f.abbayeRasee?7:5); }
function m22cOpen(){ return present('serena') && C.loy.serena>=60 && C.f.tobias==='epargne' && C.f.entente; }
function realMission(id){
  if (id==='M10') return C.f.pipChoix==='abandon' ? 'M10bis' : 'M10';
  if (id==='M20') return C.f.captifChoix==='abandon' ? 'M20bis' : 'M20';
  return id;
}
// général d'Ostral d'une mission : celui prévu, sinon le plus loyal des présents
function oGenFor(id){
  let g = MIS[id][2]; if (/^P/.test(id)) return g;
  if (id==='M10') g='varenko';
  if (C.f.remplace && C.f.remplace===g && present('corwin')) return 'corwinO';
  if (!present(g)){ const l=OGENS.filter(present).sort((a,b)=>C.loy[b]-C.loy[a]); g=l[0]||'varenko'; }
  return g==='pip'?pipKey():g;
}
function aGenFor(id){
  let g = MIS[id][3]; if (!g) return id==='M22C'?'garnisonM':'garnison'; if (/^P/.test(id)) return g;
  if (g==='corwin' && C.st.corwin!=='ennemi') g = {M17A:'odran',M19B:'brune',M22A:'odran'}[id]||'brune';
  if (g==='tobias' && C.f.tobias==='execute') g = id==='M12A'?'odran':'brune';
  if (g==='gaspard' && C.f.gaspardMort) g='brune';
  if (C.st.pip==='traitre' && (id==='M14A'||id==='M16B')) g='pipT';
  if (id==='M23'){ const t=C.f.renvoyeChezAldaria || ['kessler','serena','veyne','pip'].find(k=>C.st[k]==='traitre'); if (t) g=t+'T'; else if (C.st.corwin==='traitre') g='corwin'; }
  if (id==='F3' && C.f.varenkoFace) g='varenkoT';
  if (id==='F5') g='garnisonM';
  return g;
}
function mapFor(id){
  if (id==='M10') return !C.done.includes('M2B') ? 'M2B' : (!C.done.includes('M5B') ? 'M5B' : 'M2B');
  if (id==='M20'){ const a2=['M14A','M14B','M15A','M15B','M11A','M11B']; const no=a2.find(m=>!C.done.includes(m)); return no||'M15A'; }
  return MIS[id][4];
}
function missionCfg(id){
  const m=MIS[id], arc=Math.min(3,m[1]), d=DIFF[C.diff], F=FORCES[id]||FORCES.M1, map=mapFor(id);
  const armyA = F.A.map(x=>x.slice()); const extra=Math.floor(Math.max(0,C.resist)/5) - (C.resist<=-5?1:0);
  const inf=armyA.find(x=>x[0]==='inf'); if (inf) inf[1]=Math.max(1,inf[1]+extra);
  const obj = Object.assign({}, m[7]||{});
  if (obj.prison){ const p=prisonOf(map); if (p) obj.prison=p; else delete obj.prison; }
  const arcBonus = arc===2?1.1:arc===3?1.1:1;
  let fO = Math.round(F.f[0]*d.f/100)*100;
  if (C.f.mineurs && arc===2) fO+=1000;
  if (C.f.bonusFonds){ fO+=C.f.bonusFonds; C.f.bonusFonds=0; }
  if (C.f.m8Bonus && C.f.m8Left>0 && /^M/.test(id)) fO=Math.round(fO*(1+C.f.m8Bonus)/100)*100; // récompense de Malvek (M8)
  const armyO = F.O.map(x=>x.slice()); if (C.f.enroles && (id==='M4A'||id==='M4B')){ armyO.find(x=>x[0]==='inf')[1]+=2; }
  if (C.f.reserveVeyne && (id==='M17A'||id==='M17B')){ const x=armyO.find(x=>x[0]==='inf'); if (x) x[1]=Math.max(1,x[1]-1); }
  let fA = F.f[1]; if (C.f.corwinRage && aGenFor(id)==='corwin' && ['M17A','M19B','M22A'].includes(id)) fA+=2000;
  if (C.f.entSaisi && arc<=2 && id!=='M8') fA=Math.round(fA*1.1/100)*100; // l'entrepôt d'armes est tombé aux mains d'Aldaria
  if (id==='M10' && C.f.m8Rate){ fA+=2000; const i2=armyA.find(x=>x[0]==='inf'); if (i2) i2[1]+=2; } // retraite de M8 en déroute : prison mieux gardée
  if (id==='M20bis' && C.resp.brune>=7) obj.escortSafe=1;
  if (/^M21/.test(id) && C.f.infoDefenses) var visO=1;
  return {map, season:m[5], fog:!!m[6], genO:oGenFor(id), genA:aGenFor(id), palO:Math.max(1,arc), palA:Math.max(1,arc), fundsO:fO, fundsA:fA, armyO, armyA, obj,
    mods:{ai:C.diff, dmgO:d.dmg, incA:d.inc*arcBonus*(1+C.resist*.02)*(C.f.tobias==='execute'&&arc>=2?.85:1), gaugeA:d.g, gmaxA:(C.f.corwinRage&&aGenFor(id)==='corwin')?.8:1, visO:visO||0}};
}
function prisonOf(mapId){ const M=MAPS[mapId]; if (!M) return null; let best=null, bd=1e9, hq=null;
  for (const k in M.own) if (M.own[k]==='A'){ const [x,y]=k.split(',').map(Number); if (M.grid[y][x]==='H') hq=[x,y]; }
  if (!hq) return null;
  M.grid.forEach((r,y)=>[...r].forEach((c,x)=>{ if (c==='V'){ const d=Math.abs(x-hq[0])+Math.abs(y-hq[1]); if (d<bd){ bd=d; best=[x,y]; } } }));
  return best; }

// ---------- calcul de la fin (validé) ----------
function computeEnding(){
  const perdus = OGENS.filter(lostGen).length;
  const presentsConf = OGENS.filter(g=>conf(g)).length;
  const sev = nSeve()>0, mal = nMalv()>0;
  let F;
  if (C.done.includes('M22C') && has('R19') && has('R22') && conf('serena') && C.f.tobias==='epargne' && C.f.ordre!=='obeir') F='F5';
  else if ((C.f.ordre==='lire'||C.f.ordre==='bruler') && mal && presentsConf>=3) F='F3';
  else if (perdus>=3 && sev) F='F4';
  else if (C.brut<=-20 && C.f.emissaire==='recevoir' && sev) F='F2';
  else F='F1';
  const respMoy = AGENS.reduce((s,g)=>s+C.resp[g],0)/AGENS.length, nr=C.revs.length;
  let v;
  if (F==='F1') v = nr>=10?'Victoire au goût de cendre': perdus>=3?'Le monde des loups':'Triomphe glacé';
  if (F==='F2') v = respMoy>=6?'Paix sincère': respMoy<=3?'Paix armée':'La paix des vieux';
  if (F==='F3') v = C.brut>=20?'Une nouvelle tyrannie': nr>=10?'La main tendue':'Le conseil des généraux';
  if (F==='F4') v = OGENS.some(g=>C.st[g]==='traitre')?'Exil': !OGENS.some(conf)?'Le silence':'Les derniers fidèles';
  if (F==='F5') v = (C.brut<=-20 && nr>=15)?"L'aube commune": (C.loy.serena<80 || C.brut>0)?'Le prix':"L'équilibre";
  return {F, v};
}
