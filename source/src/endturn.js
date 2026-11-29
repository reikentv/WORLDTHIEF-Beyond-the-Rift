"use strict";
// ======================= FIN DU TOUR : touche Espace et avertissement des unités non jouées =======================
const WARN = {
  varenko:['neutre',"Des unités attendent vos ordres. Ne les laissez pas inactives."],
  kessler:['colere',"Hé ! Il y en a qui n'ont pas encore cogné !"],
  serena:['moqueur',"Il reste des unités à l'arrêt. Du matériel qui ne sert à rien."],
  veyne:['neutre',"Certains attendent encore vos ordres. À moins que ce soit voulu ?"],
  pip:['peur',"Attendez ! Il y en a qui n'ont rien fait ! Papa dirait que c'est du gâchis !"],
  pipE:['determination',"Il reste des hommes sans ordres. Je ne les oublie pas."],
  corwin:['moqueur',"Je paie des gars pour ne rien faire, là ?"],
};
// une unité « en attente » : pas encore jouée, pas en panne, pas déplacée, et capable de faire quelque chose
function idleUnits(){
  return G.units.filter(u=>u.side==='O' && !u.done && !u.panne && !(u.mvUsed>0) && !u.convoy && !u.escort && !u.machine && (()=>{
    const R=reach(u); if (Object.values(R).some(r=>r.end && (r.x!==u.x||r.y!==u.y))) return true;
    return targetsFrom(u,u.x,u.y).length>0 || canCapture(u,u.x,u.y); })());
}
let LASTBUSY=0;
const anyModal = () => [...document.querySelectorAll('.modal.on, .fx.on, #scene.on')].length>0;
setInterval(()=>{ if (st.busy || anyModal()) LASTBUSY=Date.now(); }, 100);
async function warnAnim(n){
  const g=G.gen.O==='corwinO'?'corwin':G.gen.O, w=WARN[g]||WARN.varenko; const box=$('powerfx');
  box.className='fx on ost warn';
  box.querySelector('img').src=pimg(g==='pipE'?'pip':g, w[0]);
  box.querySelector('.pl').textContent='ORDRES EN ATTENTE · '+(NOMS[g]||GEN[G.gen.O].n);
  box.querySelector('.pn').textContent=n+(n>1?' unités n\'ont pas agi':' unité n\'a pas agi');
  box.querySelector('.pq').textContent='« '+w[1]+' »';
  box.querySelector('.pd').textContent='Appuie à nouveau sur Fin du tour (ou Espace) pour terminer quand même.';
  st.busy=true; await waitSkippable(2000,true); box.className='fx'; st.busy=false; refresh();
}
async function requestEndTurn(){
  if (!G || G.over || st.busy || G.turn!=='O' || anyModal()) return;
  const ti=turnIndex();
  if (st.warned!==ti){ const idle=idleUnits(); if (idle.length){ st.warned=ti; st.blink=idle.map(u=>u.id); await warnAnim(idle.length); return; } }
  st.blink=null; st.warned=null; _bend();
}
document.addEventListener('keydown', e=>{
  if (e.key!==' ' || e.repeat) return;
  if (!G || G.over || G.turn!=='O' || st.busy || anyModal() || !CAMP_OR_GAME()) return;
  if (Date.now()-LASTBUSY < 3000) return; // sécurité : 3 s après une animation ou un dialogue
  if (st.mode!=='idle') return;
  e.preventDefault(); requestEndTurn();
});
const CAMP_OR_GAME = () => !$('mtitle').classList.contains('on');
