"use strict";
// ======================= ÉPILOGUES =======================
const EPI_INTRO = {
 F1:"La capitale d'Ilmara est tombée. Le drapeau d'Ostral flotte sur Aldaria, et la Sève continue de couler vers la Faille.",
 F2:"Autour d'une table, dans une salle sans fenêtres, deux mondes ont choisi de ne plus s'entretuer. Personne n'a gagné. Tout le monde a survécu.",
 F3:"Le câble a été coupé. L'Archonte Malvek est mort sur son trône, et Ostral doit apprendre à vivre sans voler.",
 F4:"La Faille s'est refermée. Ceux qui sont passés à temps sont saufs. Les autres resteront de l'autre côté, pour toujours.",
 F5:"La Faille ne prend plus : elle partage. La Sève coule dans les deux sens, plus faible, mais pour tout le monde.",
};
const EPI_VAR = {
 'Victoire au goût de cendre':"Ostral a gagné. Mais trop de gens savent désormais ce que cette victoire coûte.",
 'Le monde des loups':"Il ne reste presque plus personne pour fêter la victoire. Les généraux se méfient les uns des autres.",
 'Triomphe glacé':"Le triomphe est total, et froid. Personne ne pose de question.",
 'Paix sincère':"Les anciens ennemis se saluent sans arrière-pensée. C'est fragile, mais c'est vrai.",
 'Paix armée':"La paix tient, parce que chacun garde une main sur son arme.",
 'La paix des vieux':"Ce sont les vieux qui ont signé. Les jeunes jugeront.",
 'Une nouvelle tyrannie':"Malvek est mort. Mais celui qui a pris sa place lui ressemble beaucoup.",
 'La main tendue':"Le nouveau conseil envoie ses premiers émissaires en Aldaria. Pour parler, cette fois.",
 'Le conseil des généraux':"Ostral est gouverné par ses généraux. Ils se disputent beaucoup. C'est un bon signe.",
 'Exil':"Un de nos généraux est resté de l'autre côté, avec ceux qu'il combattait.",
 'Le silence':"Plus personne ne parle de la guerre. Plus personne n'ose.",
 'Les derniers fidèles':"Ceux qui sont restés jusqu'au bout se retrouvent chaque année, devant la cicatrice dans le ciel.",
 "L'aube commune":"Pour la première fois, les deux mondes regardent le même lever de soleil.",
 'Le prix':"La stabilisation a réussi. Elle a coûté plus cher que prévu.",
 "L'équilibre":"Rien n'est parfait. Mais tout tient.",
};
// une ligne par personnage, selon son état et la fin
const EPI = {
 varenko:{ok:{F1:"Varenko gouverne Aldaria au nom d'Ostral. Elle ne dort plus beaucoup.",F2:"Varenko a signé la trêve de sa main. Elle n'en parle jamais.",F3:"Varenko préside le nouveau conseil, à contrecœur.",F4:"Varenko a fermé la marche. Elle a été la dernière à traverser.",F5:"Varenko veille sur la Faille stabilisée, comme une sentinelle."},
   lost:"Varenko n'a pas vu la fin de cette guerre.", rev:"Elle garde, dans un tiroir, le rapport sur les hôpitaux près de la Faille."},
 kessler:{ok:{F1:"Kessler a reçu une médaille. Il l'a rangée sans la regarder.",F2:"Kessler entraîne maintenant des soldats des deux mondes. Il crie toujours autant.",F3:"Kessler a tenu la porte du palais. Il dit que c'était son meilleur combat.",F4:"Kessler a tenu la porte jusqu'au dernier réfugié.",F5:"Kessler a laissé le Titan à la maison. Pour de bon."},
   lost:"Kessler est tombé comme il a vécu : en chargeant.", rev:"Parfois, il raconte le jour où il a vu les mains de l'Archonte trembler. Il n'en dit jamais plus."},
 serena:{ok:{F1:"Séréna dirige les extracteurs. Elle a cessé de vérifier les relevés.",F2:"Séréna étudie la Sève avec les savants d'Aldaria.",F3:"Séréna a démonté l'extracteur pièce par pièce.",F4:"Séréna a refermé la Faille de ses mains.",F5:"Séréna et Tobias ont construit ensemble la machine qui partage."},
   lost:"Les plans de Séréna sont restés sur sa table, inachevés.", rev:"Elle a gardé le relevé n° 4. Celui qui disait déjà tout."},
 veyne:{ok:{F1:"Veyne est devenu chef du renseignement. Il connaît les secrets.",F2:"Veyne a organisé la conférence. Personne ne sait comment.",F3:"Veyne a trouvé le câble. Il l'a regardé longtemps avant de le couper.",F4:"Veyne a compté les réfugiés un par un.",F5:"Veyne écrit l'histoire de la guerre. Elle est longue et honnête."},
   lost:"Veyne n'est pas revenu. Ses dossiers, en revanche, sont toujours là.", rev:"Le bulletin classé de l'Archonte est dans ses archives, souligné en rouge."},
 pip:{ok:{F1:"Pip est rentré chez son père. Il ne l'appelle plus « Papa ».",F2:"Pip a renoncé au nom de son père. Il signe « Pip », simplement.",F3:"Pip a refusé un siège au conseil. « Je ne suis le fils de personne. »",F4:"Pip est resté jusqu'au bout. Personne ne l'aurait cru.",F5:"Pip a ouvert une auberge des deux côtés de la Faille."},
   lost:"Pip n'est jamais rentré chez son père.", rev:"Il a brûlé le contrat de son père, un soir, sans témoin."},
 corwin:{ok:{F1:"Corwin est devenu Seigneur de Valmoor.",F2:"Corwin est parti avec la caisse.",F3:"Corwin est parti avec la caisse.",F4:"Corwin est parti avec la caisse.",F5:"Corwin est parti avec la caisse."},
   lost:"Corwin a fini par vendre ses services à quelqu'un d'autre.", rev:"Il raconte à qui veut l'entendre l'histoire des caisses de cristaux."},
 brune:{ok:{F1:"Brune a rouvert son auberge. Elle sert les soldats d'Ostral, et leur fait payer double.",F2:"Brune tient l'auberge où la trêve a été fêtée.",F3:"Brune a envoyé un tonneau au nouveau conseil. Sans message.",F4:"Brune a vu la Faille se fermer depuis son village.",F5:"Brune sert à boire aux deux mondes."},
   lost:"L'auberge de Brune est restée fermée.", rev:"Son journal de la taverne est passé de main en main."},
 odran:{ok:{F1:"Odran s'est retiré dans son observatoire. Il dit que le ciel pleure.",F2:"Odran a tenu la plume de la trêve.",F3:"Odran a senti le câble se rompre, de loin.",F4:"Odran écoute le ciel refermé. Il dit qu'il entend encore l'autre monde.",F5:"Odran trace de nouvelles cartes : les lignes de Sève vont dans les deux sens."},
   lost:"Les cartes d'Odran sont restées au sommet de la montagne.", rev:"Ses cartes d'étoiles sont exposées dans les deux mondes."},
 tobias:{ok:{F1:"Tobias forge pour Ostral. Il améliore tout ce qu'il touche, en silence.",F2:"Tobias a ouvert une école d'ingénieurs.",F3:"Tobias a reconstruit les Forges. Plus grandes.",F4:"Tobias garde les plans de la Faille sous clé.",F5:"Tobias et Séréna se disputent sur chaque boulon. Ils sont heureux."},
   lost:"Les Forges de Grell sont restées froides.", rev:"Ses plans sont devenus le premier manuel sur la Sève."},
 gaspard:{ok:{F1:"Gaspard est rentré chez sa mère. Il a fait peindre son portrait, debout.",F2:"Gaspard a défilé à la trêve, en armure, impeccable.",F3:"Gaspard a écrit à Kessler. Kessler a répondu.",F4:"Gaspard a regardé la Faille se fermer, la main sur son épée.",F5:"Gaspard a offert un cheval à Kessler. Kessler ne sait pas monter."},
   lost:"On a peint Gaspard debout, comme il l'avait demandé."},
};
const REV_OF = {varenko:['R09','R15','R24'],kessler:['R06'],serena:['R02','R13','R20'],veyne:['R04','R16'],pip:['R08','R23'],corwin:['R11'],brune:['R14'],odran:['R10','R22'],tobias:['R17']};
function epilogueLines(){
  const e=C.ending, F=e.F, L=[{w:'',t:EPI_INTRO[F],raw:1},{w:'',t:EPI_VAR[e.v]||'',raw:1}];
  const ostral=[...OGENS, ...(C.st.corwin!=='ennemi'&&C.st.corwin!=='parti'?['corwin']:[])];
  for (const g of ostral){ const E=EPI[g]; if (!E) continue; const ok=present(g);
    let t = ok ? E.ok[F] : E.lost;
    if (g==='pip' && C.st.pip==='traitre') t="Pip est resté en Aldaria. On dit qu'il y est heureux.";
    if (g==='corwin') t = F==='F1' ? E.ok.F1 : "Corwin est parti avec la caisse.";
    if (ok && E.rev && (REV_OF[g]||[]).some(has)) t+=' '+E.rev;
    if (C.st[g]==='renvoye') t+=` ${NOMS[g]} a été renvoyé par un mercenaire. Il ne l'a jamais pardonné.`;
    L.push({w:g,e:ok?'neutre':'tristesse',t,raw:1}); }
  for (const g of ['brune','odran','tobias','gaspard']){ const E=EPI[g];
    const dead = (g==='tobias'&&C.f.tobias==='execute') || (g==='gaspard'&&C.f.gaspardMort);
    let t = dead ? E.lost : E.ok[F]; if (!dead && E.rev && (REV_OF[g]||[]).some(has)) t+=' '+E.rev;
    L.push({w:g,e:dead?'tristesse':'neutre',t,raw:1}); }
  if (C.st.corwin==='parti') L.push({w:'corwin',e:'moqueur',t:"Corwin a quitté la guerre avec son argent. On le dit riche, quelque part.",raw:1});
  return L;
}
