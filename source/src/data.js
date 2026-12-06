"use strict";
// ======================= DONNÉES VALIDÉES (doc Équilibrage v1) =======================
const T = 16;
// monnaies : Ostral compte en Noyaux, Aldaria en Écus
const CUR = {O:'Noyaux', A:'Écus'};
const money = (n, side='O') => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,'\u202f')+' '+CUR[side];
const VERSION = '1.13.3';

// --- terrains : lettre -> type ---
const LET = {'.':'plaine','F':'foret','M':'montagne','R':'riviere','~':'mer','=':'route','#':'pont','b':'plage','w':'marais','r':'ruines','X':'faille',
  'H':'qg','V':'ville','C':'caserne','U':'usine','A':'base','P':'port','N':'vide','L':'lac','E':'entrepot'};
const TINFO = {
  plaine:{n:'Plaine',def:1}, foret:{n:'Forêt',def:2,hide:1}, montagne:{n:'Montagne',def:4}, riviere:{n:'Rivière',def:0}, mer:{n:'Mer',def:0},
  route:{n:'Route',def:0}, pont:{n:'Pont',def:0}, plage:{n:'Plage',def:0}, marais:{n:'Marais',def:1}, ruines:{n:'Ruines',def:1},
  faille:{n:'Faille',def:0}, vide:{n:'Vide',def:0}, lac:{n:'Lac profond (infranchissable)',def:0},
  qg:{n:'Quartier général',def:4,prop:1}, ville:{n:'Ville',def:3,prop:1}, caserne:{n:'Caserne',def:3,prop:1}, usine:{n:'Usine',def:3,prop:1},
  base:{n:'Base aérienne',def:3,prop:1}, port:{n:'Port',def:3,prop:1}, entrepot:{n:"Entrepôt d'armes",def:3,prop:1}};
const BUILDS = {caserne:['inf','infl'], usine:['ecl','choc','art','aa','sout'], base:['air'], port:['nav']};

// --- coûts de déplacement par type (null = infranchissable) ---
const B1 = {route:1,pont:1,qg:1,ville:1,entrepot:1,caserne:1,usine:1,base:1,port:1,plage:1,ruines:1,faille:1};
const MOVE = {
  pied:    {...B1, plaine:1, foret:1, montagne:2, riviere:2, marais:2},
  lourd:   {...B1, plaine:1, foret:1, montagne:1, riviere:1, marais:2},
  cheval:  {...B1, plaine:1, foret:2, marais:3},
  roues:   {...B1, plaine:2, foret:3, marais:3},
  toutterrain:{...B1, plaine:1, foret:2, marais:2, riviere:2},
  chenilles:{...B1, plaine:1, foret:2, marais:2},
  marcheur:{...B1, plaine:1, foret:2, marais:2},
  glisseur:{...B1, plaine:1, foret:2, riviere:1, marais:1},
  air:     {...B1, plaine:1, foret:1, montagne:1, riviere:1, mer:1, marais:1, vide:1},
  naval:   {mer:1, riviere:1, port:1, pont:1},
  glisnav: {mer:1, riviere:1, port:1, plage:1, pont:1}};

// --- familles et matrice de dégâts de base (% de PV, attaquant -> défenseur) ---
const FAM = ['inf','infl','ecl','choc','art','aa','air','sout','nav'];
const FAMN = {inf:'Infanterie',infl:'Inf. lourde',ecl:'Éclaireurs',choc:'Choc',art:'Artillerie',aa:'Anti-aérien',air:'Aérien',sout:'Soutien',nav:'Naval'};
const MAT = {
  inf: {inf:55,infl:45,ecl:12,choc:5, art:15,aa:5, air:7, sout:14,nav:5},
  infl:{inf:65,infl:55,ecl:85,choc:55,art:70,aa:65,air:16, sout:75,nav:25},
  ecl: {inf:70,infl:65,ecl:35,choc:6, art:45,aa:5, air:0, sout:45,nav:10},
  choc:{inf:75,infl:70,ecl:85,choc:55,art:70,aa:65,air:0, sout:75,nav:25},
  art: {inf:90,infl:85,ecl:80,choc:70,art:75,aa:75,air:0, sout:80,nav:55},
  aa:  {air:90},   // l'anti-aérien ne tire que sur ce qui vole
  air: {inf:100,infl:95,ecl:85,choc:70,art:85,aa:50,air:55,sout:85,nav:60},
  sout:{},
  nav: {inf:75,infl:70,ecl:65,choc:50,art:60,aa:60,air:25,sout:60,nav:55}};
// niveau technologique par palier ; facteur = sqrt(Tatt/Tdef)
const TECH = {O:[0,3.0,2.5,1.4], A:[0,1.0,1.8,2.0]};

// --- unités : [famille, palier, nom, coût, dépl, type, portée min, portée max, vision, options] ---
const UDEF = {
 O:[
  ['inf',1,'Légionnaire exo',2000,3,'pied',1,1,2,{cap:1}],
  ['inf',2,"Fantassin d'assaut",1500,3,'pied',1,1,2,{cap:1}],
  ['inf',3,'Fusilier',1000,3,'pied',1,1,2,{cap:1}],
  ['infl',1,'Escouade plasma',3500,2,'lourd',1,1,2,{cap:1}],
  ['infl',2,'Escouade roquettes',3000,2,'lourd',1,1,2,{cap:1}],
  ['infl',3,'Grenadiers',2500,2,'lourd',1,1,2,{cap:1}],
  ['ecl',1,'Moto antigrav',4500,8,'glisseur',1,1,5,{}],
  ['ecl',2,'Moto tout-terrain',4000,7,'toutterrain',1,1,4,{}],
  ['ecl',3,'Side-car mitrailleur',3500,6,'roues',1,1,3,{}],
  ['choc',1,'Mech Titan',10000,5,'marcheur',1,1,2,{}],
  ['choc',2,'Char Hégémon',8000,6,'chenilles',1,1,2,{}],
  ['choc',3,'Char rapiécé',7000,5,'chenilles',1,1,1,{}],
  ['art',1,'Batterie à rail',9000,4,'roues',2,5,2,{}],
  ['art',2,'Obusier automoteur',7000,5,'chenilles',2,4,1,{}],
  ['art',3,'Mortier tracté',5000,4,'roues',2,4,1,{}],
  ['aa',1,'Tourelle laser mobile',7000,5,'chenilles',1,4,3,{}],
  ['aa',2,'Half-track à canons',6000,6,'chenilles',1,4,2,{}],
  ['aa',3,'Camion à mitrailleuses',5000,6,'roues',1,4,2,{}],
  ['air',1,'Chasseur Orage',10000,8,'air',1,1,3,{}],
  ['air',2,'Dernier Faucon',12000,7,'air',1,1,3,{one:1}],
  ['air',3,'Planeur de récupération',8000,6,'air',1,1,3,{}],
  ['sout',1,'Transporteur antigrav',5000,7,'glisseur',0,0,2,{trans:2,rep:1}],
  ['sout',2,'Camion blindé',4000,6,'chenilles',0,0,1,{trans:2}],
  ['sout',3,'Atelier mobile',3500,5,'roues',0,0,1,{rep:1}],
  ['nav',1,'Aéroglisseur blindé',12000,6,'glisnav',1,1,3,{trans:2,naval:1}],
  ['nav',2,'Canonnière à moteur',10000,6,'naval',1,2,2,{trans:2,naval:1}],
  ['nav',3,'Navire bricolé',9000,5,'naval',1,2,2,{trans:2,naval:1}]],
 A:[
  ['inf',1,'Milice',900,3,'pied',1,1,2,{cap:1}],
  ['inf',2,'Arquebusiers',1200,3,'pied',1,1,2,{cap:1}],
  ['inf',3,"Fusiliers d'Aldaria",1600,3,'pied',1,1,2,{cap:1}],
  ['infl',1,'Lanceurs de feu grégeois',2000,2,'lourd',1,1,2,{cap:1}],
  ['infl',2,'Grenadiers à bombes',2500,2,'lourd',1,1,2,{cap:1}],
  ['infl',3,'Tubes à roquettes',3000,2,'lourd',1,1,2,{cap:1,copie:1}],
  ['ecl',1,'Cavaliers légers',2500,7,'cheval',1,1,4,{cav:1}],
  ['ecl',2,'Dragons',3000,7,'cheval',1,1,4,{cav:1}],
  ['ecl',3,'Motocycle de Grell',3500,8,'toutterrain',1,1,4,{copie:1,cav:1}],
  ['choc',1,'Chevaliers',5000,5,'cheval',1,1,2,{cav:1}],
  ['choc',2,'Chevaliers cuirassés',6500,5,'cheval',1,1,2,{cav:1}],
  ['choc',3,'Char à vapeur',7500,6,'chenilles',1,1,2,{copie:1,cav:1}],
  ['art',1,'Trébuchet',4500,3,'roues',3,5,1,{}],
  ['art',2,'Bombarde',5500,4,'roues',2,4,1,{}],
  ['art',3,'Canon rayé',6500,4,'roues',2,5,2,{}],
  ['aa',1,'Baliste à harpon',3500,4,'roues',1,4,2,{solmalus:1}],
  ['aa',2,'Canon de rempart à mitraille',5000,4,'roues',1,4,2,{}],
  ['aa',3,'Canon automatique',6000,5,'chenilles',1,4,3,{copie:1}],
  ['air',1,'Faucons de guerre',7000,9,'air',1,1,3,{faible:1}],
  ['air',2,"Ballon d'observation",6000,4,'air',1,1,6,{faible:1}],
  ['air',3,'Libellule',11000,7,'air',1,1,3,{copie:1}],
  ['sout',1,'Chariot de vivres',2000,5,'roues',0,0,1,{trans:2}],
  ['sout',2,'Chariot renforcé',3000,5,'roues',0,0,1,{trans:2,rep:1}],
  ['sout',3,'Locomobile à vapeur',4500,6,'chenilles',0,0,2,{trans:2,rep:2}],
  ['nav',1,'Galère',7000,5,'naval',1,1,2,{trans:2,naval:1}],
  ['nav',2,'Navire à canons',9000,5,'naval',1,2,2,{trans:2,naval:1}],
  ['nav',3,'Cuirassé à hélice',11000,6,'naval',1,2,3,{trans:2,naval:1,copie:1}]]};
const UNITS = {};   // clé : 'O-inf-1'
for (const side of ['O','A']) for (const d of UDEF[side]) {
  const [fam,pal,n,cost,mv,mt,r0,r1,vis,o] = d;
  UNITS[`${side}-${fam}-${pal}`] = {key:`${side}-${fam}-${pal}`, side, fam, pal, n, cost, mv, mt, rng:[r0,r1], vis, ...o};
}
function unitFor(side, fam, pal){ // meilleure unité disponible au palier (ou la plus proche en dessous)
  for (let p = pal; p >= 1; p--) if (UNITS[`${side}-${fam}-${p}`]) return UNITS[`${side}-${fam}-${p}`];
  return null;
}

// --- sprites de base (prototype, palier 1) par famille ---
// émeutiers du prologue : des gens d'Ostral, avec leurs propres noms (mêmes caractéristiques que la milice d'Aldaria au palier 1)
for (const [f,n] of [['inf','Affamés'],['infl','Porte-barres'],['ecl','Pillards en charrette']]){ const b=UNITS[`A-${f}-1`]; if (b) UNITS[`A-${f}-1E`]={...b, key:`A-${f}-1E`, n, emeutier:1}; }
const SPRITE_OF = {O:{inf:'legion',infl:'plasma',ecl:'moto',choc:'titan',art:'rail',aa:'orage_aa',air:'orage',sout:'trans',nav:'navire'},
                   A:{inf:'milice',infl:'greg',ecl:'cav',choc:'chev',art:'treb',aa:'bal',air:'ballon',sout:'chariot',nav:'galere'}};

// --- généraux (pouvoirs validés) ---
const GEN = {
 varenko:{n:'Maréchale Ilsa Varenko',side:'O',jauge:36000,passif:'Unités collées à un allié : +10 % de défense.',
   p:{n:'Feu à volonté',q:'Visez. Tirez. Recommencez.',d:'2 unités choisies peuvent attaquer deux fois ce tour.',pick:{n:2,own:1}},
   g:{n:'Personne ne tombe',q:'Personne ne tombe sans ma permission.',d:'Aucune de ses unités ne peut être détruite (il lui reste au moins 1 PV) jusqu\'à son prochain tour.'},
   full:'Je suis prête. Donnez l\'ordre.'},
 kessler:{n:'Général Dorn Kessler',side:'O',jauge:30000,passif:'Charge : +10 % de dégâts si l\'unité s\'est déplacée avant d\'attaquer.',
   p:{n:'En avant !',q:'Debout, tout le monde ! On y va !',d:'+20 % de dégâts et +1 déplacement aux unités terrestres.'},
   g:{n:'Rouleau compresseur',q:'On ne s\'arrête pas ! On ne s\'arrête JAMAIS !',d:'+30 % de dégâts ; une unité qui détruit un ennemi rejoue une fois.'},
   full:'Ça me démange, là !'},
 serena:{n:'Commandante Séréna Moll',side:'O',jauge:28000,passif:'Machines hors bâtiment : +1 PV au début du tour.',
   p:{n:'Maintenance',q:'Deux minutes. Ne bougez plus.',d:'+2 PV à toutes les machines (tout sauf l\'infanterie).'},
   g:{n:'Surcharge',q:'Toutes les sécurités sautent. Profitez-en.',d:'+2 PV aux machines, et 3 unités choisies retrouvent la technologie du palier 1 pour ce tour.',pick:{n:3,own:1}},
   g1:{n:'Réparations d\'urgence',q:'Pas le temps de finir. Ça tiendra un tour.',d:'+5 PV à toutes les machines, et 3 machines tirées au hasard parmi celles qui ont déjà agi peuvent rejouer.'},
   full:'Les condensateurs sont chargés.'},
 veyne:{n:'Colonel Aurel Veyne',side:'O',jauge:32000,passif:'Brouillard : ses unités ne sont vues qu\'au contact. Sans brouillard : unités à distance +10 % de dégâts.',
   p:{n:'Écran de fumée',q:'Un peu de brume, pour la discrétion.',d:'Zone de 3 cases : aucune attaque à distance contre tes unités qui s\'y trouvent jusqu\'à ton prochain tour.',pick:{zone:3}},
   g:{n:'Rideau Noir',q:'Bonne nuit. Vous ne verrez pas le matin.',d:'L\'ennemi ne voit plus rien de la carte pendant son prochain tour.'},
   full:'Quand vous voudrez.'},
 pip:{n:'Lt-général Pip Arkhan',side:'O',jauge:22000,passif:'Unités −10 % de coût.',
   p:{n:'Un coup de fil',q:'Allô, Papa ? J\'ai besoin d\'un petit service.',d:'1 infanterie gratuite près du QG, jouable tout de suite.'},
   g:{n:'Les relations de Papa',q:'Mon père connaît tout le monde. Tout le monde !',d:'2 infanteries et 1 éclaireur gratuits près du QG, jouables tout de suite ; jauge suivante +40 %.'},
   full:'Je peux appeler Papa, maintenant ?'},
 pipE:{n:'Pip Arkhan (émancipé)',side:'O',jauge:26000,img:'pip',passif:'Infanterie −10 % de dégâts subis.',
   p:{n:'Mon propre argent',q:'Chaque pièce, je l\'ai méritée.',d:'1 000 par bâtiment capturé depuis le début de la mission (8 000 au maximum).'},
   g:{n:'Mon propre nom',q:'Je m\'appelle Pip. Pas « le fils de ». Pip !',d:'Infanterie +30 % de dégâts, −20 % de dégâts subis, capture de tout bâtiment en 1 tour.'},
   full:'Je vais prouver que je n\'ai besoin de personne.'},
 brune:{n:'Brune Haskel',side:'A',jauge:24000,passif:'Réparations de 3 PV au lieu de 2.',
   p:{n:'Une tournée',q:'Une tournée pour les braves !',d:'+2 PV à toutes ses unités.'},
   g:{n:'Tournée générale',q:'C\'est la maison qui régale ! Tenez bon !',d:'+3 PV à toutes ses unités et −20 % de dégâts subis jusqu\'à son prochain tour.'},
   full:'La tournée est prête !'},
 corwin:{n:'Capitaine Corwin Vale',side:'A',jauge:30000,passif:'Chaque ennemi détruit rapporte 10 % de son coût.',
   p:{n:'Contrat',q:'Chaque tête a un prix. Encaissez.',d:'Chaque unité ennemie détruite ce tour rapporte 50 % de son coût.'},
   g:{n:'Prime sur la tête',q:'Celui-là vaut de l\'or. Ramenez-le-moi.',d:'Une unité ennemie désignée : ses attaques contre elle +40 %, la détruire rapporte 75 % de son coût.',pick:{n:1,enemy:1}},
   full:'Le contrat est prêt.'},
 odran:{n:'Frère Odran',side:'A',jauge:34000,passif:'+1 case de vision.',
   p:{n:'Présage',q:'La lumière se pose là où vous vous cachez.',d:'Révèle les unités cachées dans une zone de 5 cases.',pick:{zone:5}},
   g:{n:'Le fil du destin',q:'Je tiens votre fil. Je sais où il mène.',d:'2 unités ennemies restent visibles 2 tours, avec leurs déplacements.',pick:{n:2,enemy:1}},
   full:'Le fil se tend.'},
 tobias:{n:'Maître Tobias Grell',side:'A',jauge:32000,passif:'Copies : 5 % de chance de panne au lieu de 10 %.',
   p:{n:'Récupération',q:'Un coup de marteau et ça repart.',d:'Une unité +3 PV ; si c\'est une copie, pas de panne pendant 2 tours.',pick:{n:1,own:1}},
   g:{n:'Rétro-ingénierie',q:'Merci pour les pièces. Je vais les garder.',d:'La dernière unité ennemie détruite par son camp réapparaît réparée sous ses ordres.'},
   full:'L\'atelier est prêt.'},
 gaspard:{n:'Sire Gaspard de Montclair',side:'A',jauge:26000,passif:'Cavalerie : +10 % de dégâts.',
   p:{n:'Fanfaronnade',q:'Admirez la cavalerie des Montclair !',d:'Cavalerie +20 % de dégâts.'},
   g:{n:'Panache',q:'Pour la gloire ! Et pour mon portrait !',d:'Cavalerie +1 déplacement, +30 % de dégâts, aucune riposte.'},
   full:'Mon cheval piaffe !'}};
// Corwin peut aussi commander Ostral (après son ralliement)
const NOPOW={n:'—',q:'',d:''};
GEN.garnison = {n:"Garnison d'Aldaria", side:'A', jauge:Infinity, none:true, p:NOPOW, g:NOPOW, full:''};
GEN.garnisonM = {n:'Garnison de Malvek', side:'A', jauge:Infinity, none:true, p:NOPOW, g:NOPOW, full:''};
GEN.emeutiers = {n:'Émeutiers d\'Ostral', side:'A', jauge:Infinity, none:true, p:NOPOW, g:NOPOW, full:''};
GEN.personne = {n:'Personne', side:'A', jauge:Infinity, none:true, p:NOPOW, g:NOPOW, full:''};
GEN.pipT = {...GEN.pipE, n:'Pip Arkhan (passé à Aldaria)', side:'A', img:'pip', full:'Vous allez voir ce que vous avez perdu.'};
for (const k of ['varenko','kessler','serena','veyne']) GEN[k+'T'] = {...GEN[k], n:GEN[k].n+(k==='varenko'?' (fidèle à Malvek)':' (passé à Aldaria)'), side:'A', img:k};
const TRAITRE = {pipT:'pipE',varenkoT:'varenko',kesslerT:'kessler',serenaT:'serena',veyneT:'veyne'};
GEN.corwinO = {...GEN.corwin, n:'Corwin Vale (rallié à Ostral)', side:'O', img:'corwin', full:'Payé, je tire.'};

const SEASONS = ['printemps','ete','automne','hiver'];
const SEASONN = {printemps:'Printemps',ete:'Été',automne:'Automne',hiver:'Hiver',cendre:'Saison morte'};

const SIDE_TAG = {LAB:'◆ Mission annexe · facultative · disponible jusqu\'à la retraite du village', ATL:'◆ Mission annexe · facultative · disponible jusqu\'au pont', STE:'◆ Mission de Gwen', SUJ:'◆ Mission de Gwen'};
