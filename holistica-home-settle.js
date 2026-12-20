/* Accueil fluide (28/11/2026) : plusieurs modules construisent puis réordonnent l'accueil.
   On le garde invisible le temps que ces changements se terminent, puis on l'affiche d'un
   coup avec un fondu, au lieu de montrer les rubriques qui sautent. */
(function(g){'use strict';
 const dash=document.getElementById('dashboard');
 const scroll=dash&&dash.querySelector(':scope > .scroll');
 if(!dash||!scroll)return;
 const style=document.createElement('style');
 style.textContent='#dashboard.hc-settling>.scroll{opacity:0!important;pointer-events:none}#dashboard>.scroll{transition:opacity .38s ease}#dashboard.hc-settling::after{content:"";position:absolute;left:50%;top:46%;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;border:3px solid rgba(124,95,189,.18);border-top-color:#7C5FBD;animation:hcSettleSpin .8s linear infinite;z-index:5}@keyframes hcSettleSpin{to{transform:rotate(360deg)}}@media (prefers-reduced-motion:reduce){#dashboard>.scroll{transition:none}#dashboard.hc-settling::after{animation:none}}';
 document.head.append(style);
 let first=true,quietTimer=null,capTimer=null,observer=null,startedAt=0;
 function reveal(){clearTimeout(quietTimer);clearTimeout(capTimer);observer?.disconnect();observer=null;dash.classList.remove('hc-settling');first=false;}
 function hasContent(){return scroll.children.length>2&&!!document.getElementById('hjHome');}
 function settle(){
  // 04/12 : l'ordre est désormais fixé par holistica-home-order.js avant chaque affichage.
  // Masquer puis réafficher l'accueil créait un clignotement : on n'en a plus besoin.
  return;
  if(!dash.classList.contains('active'))return;
  const quiet=first?320:140,cap=first?2200:700;
  dash.classList.add('hc-settling');startedAt=Date.now();
  clearTimeout(capTimer);capTimer=setTimeout(reveal,cap);
  const arm=()=>{clearTimeout(quietTimer);quietTimer=setTimeout(()=>{if(hasContent()||Date.now()-startedAt>cap*.7)reveal();else arm();},quiet);};
  observer?.disconnect();observer=new MutationObserver(arm);observer.observe(scroll,{childList:true,subtree:true});
  arm();
 }
 if(typeof go==='function'){const old=go;go=function(id){const was=dash.classList.contains('active');const r=old.apply(this,arguments);if(id==='dashboard'&&!was)settle();return r;};}
 // Premier affichage après la connexion : l'accueil devient actif sans passer par go().
 new MutationObserver(()=>{if(first&&dash.classList.contains('active')&&!dash.classList.contains('hc-settling')&&!observer)settle();}).observe(dash,{attributes:true,attributeFilter:['class']});
 if(dash.classList.contains('active'))settle();
 g.HolisticaHomeSettle={settle,reveal};
})(globalThis);
