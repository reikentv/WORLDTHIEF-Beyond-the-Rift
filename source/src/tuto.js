"use strict";
// ======================= TUTORIELS (tableau validé) =======================
const TUTO = {
 bases:[['kessler','joie',"Clique sur une unité, choisis où elle va. Simple."],
        ['kessler','determination',"Une case rouge, c'est un ennemi à portée. Survole-le : la bulle te dit combien tu vas lui faire mal."],
        ['kessler','moqueur',"La forêt protège. Les plaines, beaucoup moins. Retiens ça."],
        ['kessler','determination',"Et une unité cachée en forêt est invisible tant qu'on n'est pas collé à elle. Brouillard ou pas, été comme hiver."],
        ['kessler','determination',"Ce bâtiment rapporte des fonds. Mets-y de l'infanterie : deux tours dessus et il est à nous."],
        ['kessler','joie',"Clique sur une Caserne ou une Usine libre pour produire. Quand tout le monde a bougé : Fin du tour."]],
 jauge:[['kessler','joie',"Ma jauge est pleine ! Regarde bien."],['kessler','determination',"À moitié : petit pouvoir. Pleine : grand pouvoir. Les boutons sont sous mon portrait."]],
 powEnnemi:[['varenko','neutre',"L'ennemi aussi a une jauge. Nous ne la voyons pas."],['varenko','neutre',"Quand il frappe, il frappe fort. Gardez de la marge."]],
 choix:[['veyne','neutre',"Après chaque mission, il y a des décisions à prendre."],['veyne','doute',"Nos généraux les regardent. Leur loyauté monte ou baisse selon ce que vous choisissez."]],
 route:[['varenko','neutre',"Deux routes s'ouvrent. Choisissez où nous frappons."],['varenko','neutre',"Le lieu que vous laissez ne disparaît pas. Il pourra revenir."]],
 revelation:[['veyne','doute',"Celle-là, je la garde. Quelque chose ne colle pas."],['veyne','neutre',"Les Révélations restent lisibles depuis l'état-major."]],
 ete:[['serena','neutre',"L'été dégage le ciel : toutes les unités voient une case plus loin."]],
 naval:[['veyne','neutre',"Des Ports. Ils produisent des navires, et un navire transporte deux unités terrestres."],['veyne','neutre',"Le Port neutre près de notre QG : prenez-le vite."]],
 automne:[['serena','doute',"La boue d'automne. Hors des routes, les roues et les chenilles avancent moins vite."]],
 hiver:[['serena','neutre',"Neige : les unités terrestres ralentissent hors des routes."],['serena','determination',"Mais les rivières gèlent. L'infanterie passe partout. Les navires, eux, restent à quai."]],
 brouillard:[['veyne','neutre',"Brouillard. On ne voit que ce que nos unités voient. Avancez prudemment."]],
 retraite:[['varenko','neutre',"Ici, on ne gagne pas : on tient. Survivez jusqu'au dernier jour."],['varenko','neutre',"En fin de mission, une unité sur la Faille peut évacuer."],['varenko','neutre',"Tout bâtiment que vous laissez servira l'ennemi. Détruisez-le avant de partir."]],
 retraite8:[['varenko','neutre',"Ici, tenir ne suffit pas. À partir du jour 7, faites passer au moins cinq unités par la Faille."],['varenko','neutre',"L'entrepôt d'armes d'abord. Chaque autre bâtiment brûlé sera récompensé."]],
 retraite2:[['varenko','neutre',"Ici, pas de Faille. En fin de mission, on évacue par le bord ouest de la carte."]],
 brulerTout:[['varenko','neutre',"Ici, personne ne part. On tient, et on ne laisse rien derrière nous."],
        ['varenko','determination',"Cinq bâtiments en cendres au minimum. Choisissez bien le moment : chaque bâtiment brûlé ne rapporte plus rien."],
        ['varenko','neutre',"Une infanterie sur l'un de nos bâtiments peut le détruire."]],
 neige:[['kessler','moqueur',"Qui a eu l'idée de grimper là-haut ? Bon. Vous attendrez le dégel."],
        ['kessler','determination',"Pris par la neige : une unité qui passe la nuit sur un sommet enneigé perd 1 point de déplacement. Et la plaine sous la neige coûte double."],
        ['kessler','neutre',"Elle risque de rester coincée là-haut. La montagne donne +1 de portée, mais en hiver, ce bonus se paie au réveil."]],
 captif:[['varenko','neutre',"Un général capturé peut être libéré. Ou abandonné."],['varenko','neutre',"Plus il attend, pire sera sa réaction."]],
 palier:[['serena','tristesse',"Nos machines s'usent. Moins de technologie, mais nous en savons plus sur le terrain."],['serena','neutre',"De leur côté, Aldaria progresse vite. L'écart se réduit."]],
 aerien:[['kessler','surprise',"Des ballons ! Ils ont une Base aérienne."],['kessler','determination',"L'anti-aérien les descend. L'infanterie, elle, ne peut rien contre eux."]],
 prison:[['varenko','neutre',"La prison est la ville marquée. Prenez-la et la mission est gagnée."]],
 negociation:[['veyne','neutre',"Corwin est un marchand. Mettez la pression sur son QG, il voudra parler."]],
 glace:[['serena','neutre',"Ce lac-ci est gelé. L'infanterie peut le traverser. Le reste, non."]],
 secrete:[['veyne','surprise',"Une mission que personne n'a ordonnée."],['veyne','neutre',"Ce genre de chance ne se présente qu'une fois."]],
 pannes:[['serena','moqueur',"Leurs copies de nos machines tombent en panne. Surtout près de la Faille."]],
 convoi:[['serena','neutre',"Le convoi file vers l'ouest. Détruisez deux chariots avant qu'ils ne quittent la carte."]],
 faille:[['serena','determination',"Ici, la Faille nous rend toute notre force : nos unités retrouvent la technologie du palier 1."]],
};
let TSEEN={}; try{ TSEEN=JSON.parse(localStorage.getItem('wt_tuto')||'{}'); }catch(e){}
async function tuto(k){
  if (OPT.tuto===false || TSEEN[k] || !TUTO[k]) return;
  TSEEN[k]=1; try{ localStorage.setItem('wt_tuto',JSON.stringify(TSEEN)); }catch(e){}
  // on ne bloque que si personne d'autre ne bloquait ; sinon on laisse l'action en cours libérer elle-même
  const mine=!st.busy; if (mine) st.busy=true;
  await playLines(TUTO[k].map(([w,e,t])=>({w,e,t})));
  if (mine) st.busy=false; if (typeof refresh==='function' && G) refresh();
}
// tutoriels déclenchés au début d'une mission
async function missionTutos(id){
  const m=MIS[id]||[], arc=m[1];
  if (id==='M0') await tuto('bases');
  if (m[5]==='ete') await tuto('ete');
  if (m[5]==='automne') await tuto('automne');
  if (m[5]==='hiver') await tuto('hiver');
  if (G.fog) await tuto('brouillard');
  if (G.units.some(u=>U(u).naval) || G.map.some(r=>r.includes('port'))) await tuto('naval');
  if (G.obj.evac) await tuto(G.obj.minEvac?'retraite8':'retraite');
  if (G.obj.evac && !G.faille.length) await tuto('retraite2');
  if (G.obj.minBurn) await tuto('brulerTout');
  if (G.obj.prison) await tuto('prison');
  if (G.obj.convoy) await tuto('convoi');
  if (id==='M12B') await tuto('negociation');
  if (id==='M15B') await tuto('glace');
  if (id==='M16C'||id==='M22C') await tuto('secrete');
  if (id==='M23') await tuto('faille');
  if (arc>=2 && G.map.some((r,y)=>r.some((t,x)=>t==='base'&&G.own[y][x]==='A'))) await tuto('aerien');
}

// les tutoriels reviennent à chaque nouvelle campagne, ou à la demande depuis les Options
function resetTutos(){ TSEEN={}; try{ localStorage.setItem('wt_tuto','{}'); }catch(e){} }
