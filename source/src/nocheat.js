// ======================= version sans triche : le mode Admin n'existe pas =======================
(()=>{
  Object.defineProperty(OPT, 'admin', {get(){ return false; }, set(){}, configurable:true});
  Object.defineProperty(OPT, 'allMis', {get(){ return false; }, set(){}, configurable:true});
  const hideAdmin=()=>{ const c=$('oadmin'); if (c){ const l=c.closest('label')||c.parentElement; if (l) l.style.display='none'; }
    for (const id of ['bcheat','hqCheat']) if ($(id)) $(id).style.display='none'; };
  hideAdmin(); setInterval(hideAdmin, 500);
})();
