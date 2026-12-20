/* Ordre fixe de l'accueil (04/12/2026, demande de Maryne).
   Plusieurs modules insèrent ou déplacent des rubriques de l'accueil à des moments différents
   (après le profil, après le catalogue, après chaque changement d'écran). Résultat : les rubriques
   « sautaient » 1 à 2 secondes après l'ouverture. Ici, un seul arbitre remet l'ordre voulu
   immédiatement après chaque modification, avant que l'écran ne soit redessiné :
     1. Ta phrase du jour (#astroWidget)
     2. Mes 7 jours pour bien démarrer (#hcStarter7, nouvelles abonnées seulement)
     3. Bouger à mon rythme (#simpleDay)
     3. le reste, dans l'ordre où il se trouve. */
(function(g){'use strict';
 const FIRST=['astroWidget','hcStarter7','simpleDay'];
 let scroll=null,observer=null,busy=false;
 function visible(el){return el&&!el.hidden&&el.style.display!=='none';}
 function apply(){
  if(busy||!scroll)return;busy=true;
  try{
   // Les rubriques voulues en tête, à la suite l'une de l'autre, avant tout autre élément visible.
   let anchor=null;
   for(const id of FIRST){
    const el=document.getElementById(id);
    if(!el||el.parentElement!==scroll)continue;
    if(anchor){if(anchor.nextElementSibling!==el)anchor.after(el);}
    else{
     // Premier élément affiché de la liste : il passe devant tout élément visible.
     const firstShown=[...scroll.children].find(c=>c!==el&&visible(c)&&c.offsetHeight>0);
     if(firstShown&&el.compareDocumentPosition(firstShown)&Node.DOCUMENT_POSITION_PRECEDING)firstShown.before(el);
    }
    anchor=el;
   }
  }finally{
   observer?.takeRecords();busy=false;
  }
 }
 function start(){
  scroll=document.querySelector('#dashboard > .scroll');if(!scroll)return;
  // Le rappel d'un MutationObserver s'exécute avant le prochain affichage : l'ordre est remis
  // sans que la personne ne voie l'état intermédiaire.
  observer=new MutationObserver(apply);
  observer.observe(scroll,{childList:true});
  apply();
 }
 // Ouvrir l'Accueil ou la Diététique depuis un autre écran : on repart toujours du haut
 // (phrase du jour en premier ; les 4 rubriques de la Diététique en premier, aucune rubrique
 // restée ouverte d'une visite précédente).
 function toTop(id){
  const screen=document.getElementById(id);if(!screen)return;
  if(id==='dietPlan'&&typeof closeDietTab==='function'&&document.getElementById('dietBackBtn')?.style.display==='flex'){try{closeDietTab();}catch(e){}}
  screen.scrollTop=0;screen.querySelectorAll(':scope > .scroll').forEach(s=>s.scrollTop=0);
 }
 if(typeof go==='function'){
  const prev=go;
  go=function(id){
   const from=document.querySelector('.screen.active')?.id;
   const r=prev.apply(this,arguments);
   if((id==='dashboard'||id==='dietPlan')&&from!==id)toTop(id);
   return r;
  };
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
 g.HolisticaHomeOrder={apply};
})(globalThis);
