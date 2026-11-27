/* Onglet Séances : 4 tuiles animées (Studio sport, Routines, Programmes, Bibliothèque)
   qui affichent une rubrique à la fois. Les blocs existants sont simplement rangés dans
   des panneaux, leur code et leurs données ne changent pas. 27/11/2026. */
(function(g){'use strict';
 const KEY='holistica-seances-tab';
 const TABS=[
  {id:'studio',t:'Studio sport',s:'Chrono · 10 à 30 min',ic:'<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>'},
  {id:'routines',t:'Routines',s:'Matin & soir · 7 min',ic:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'},
  {id:'programmes',t:'Programmes',s:'Pas à pas',ic:'<path d="M4 19c4 0 4-6 8-6s4 6 8 6"/><circle cx="4" cy="19" r="1.6"/><circle cx="12" cy="13" r="1.6"/><circle cx="20" cy="19" r="1.6"/><path d="M12 9V4l4 2-4 2"/>'},
  {id:'library',t:'Bibliothèque',s:'Yoga · Pilates · Méditation',ic:'<rect x="3" y="4" width="18" height="14" rx="3"/><path d="M10 8.5v5l4.5-2.5z"/><path d="M7 21h10"/>'}
 ];
 let current=null;
 try{current=localStorage.getItem(KEY);}catch(e){}
 if(!TABS.some(t=>t.id===current))current='studio';
 const $=id=>document.getElementById(id);
 function titleOf(text){return [...document.querySelectorAll('#mouvement .sec-stacked')].find(el=>el.textContent.includes(text));}
 function panel(id){const scroll=document.querySelector('#mouvement > .scroll');let p=$('shPanel-'+id);if(!p&&scroll){p=document.createElement('section');p.id='shPanel-'+id;p.className='sh-panel';p.setAttribute('role','tabpanel');p.setAttribute('aria-labelledby','shTab-'+id);scroll.append(p);}return p;}
 function adopt(id,nodes){const p=panel(id);if(!p)return;nodes.filter(Boolean).forEach(n=>{if(n.parentElement!==p)p.append(n);});}
 function counts(){const v=typeof VIDEOS!=='undefined'?VIDEOS.length:0,pr=typeof PROGRAMS!=='undefined'?PROGRAMS.length:0;return {library:v?v+' séances · Yoga, Pilates…':'Yoga · Pilates · Méditation',programmes:pr?pr+' programme'+(pr>1?'s':'')+' guidé'+(pr>1?'s':''):'Pas à pas'};}
 function build(){
  const screen=$('mouvement'),scroll=screen?.querySelector(':scope > .scroll');if(!scroll)return;
  let hub=$('shHub');
  if(!hub){hub=document.createElement('section');hub.id='shHub';hub.className='sh-hub';
   hub.innerHTML='<div class="sh-head"><span class="sh-kicker">Ton espace mouvement</span><h2>Que veux-tu faire <em>aujourd’hui</em> ?</h2></div><div class="sh-grid" role="tablist" aria-label="Rubriques des séances">'+TABS.map((t,i)=>'<button type="button" role="tab" id="shTab-'+t.id+'" class="sh-tile sh-'+t.id+'" style="--i:'+i+'" data-sh="'+t.id+'" aria-controls="shPanel-'+t.id+'"><span class="sh-orb" aria-hidden="true"></span><span class="sh-ic" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+t.ic+'</svg></span><strong>'+t.t+'</strong><small data-sh-sub="'+t.id+'">'+t.s+'</small></button>').join('')+'</div>';
   hub.querySelectorAll('[data-sh]').forEach(b=>b.onclick=()=>select(b.dataset.sh,true));}
  const anchor=screen.querySelector('.wk-cal')||screen.querySelector('.mv-top');
  if(anchor&&hub.previousElementSibling!==anchor)anchor.after(hub);
  // Ranger les blocs existants dans leurs panneaux (sans les recréer).
  adopt('studio',[$('hspt-entry')]);
  adopt('routines',[titleOf('routines'),$('routinesWrap')]);
  adopt('programmes',[titleOf('programmes'),document.querySelector('#mouvement .prog-section')]);
  adopt('library',[document.querySelector('#mouvement .explore-divider'),$('mvFilters'),$('mvList')]);
  // Garder l'ordre : tuiles puis panneaux.
  let after=hub;TABS.forEach(t=>{const p=panel(t.id);if(p&&after.nextElementSibling!==p)after.after(p);after=p||after;});
  const c=counts();Object.entries(c).forEach(([k,v])=>{const el=hub.querySelector('[data-sh-sub="'+k+'"]');if(el)el.textContent=v;});
  if(!$('hspt-entry')&&current==='studio'){const p=panel('studio');if(p&&!p.querySelector('.sh-wait'))p.insertAdjacentHTML('afterbegin','<p class="sh-wait">Ton studio sport arrive…</p>');}else $('shPanel-studio')?.querySelector('.sh-wait')?.remove();
  select(current,false);
 }
 function select(id,user){current=id;try{localStorage.setItem(KEY,id);}catch(e){}
  TABS.forEach(t=>{const on=t.id===id,b=$('shTab-'+t.id),p=$('shPanel-'+t.id);if(b){b.setAttribute('aria-selected',String(on));b.classList.toggle('on',on);b.tabIndex=on?0:-1;}if(p){if(on&&p.hidden!==false){p.hidden=false;p.classList.remove('sh-enter');void p.offsetWidth;p.classList.add('sh-enter');}else if(!on)p.hidden=true;}});
  if(user){const hub=$('shHub');const sc=document.querySelector('#mouvement > .scroll');if(hub&&sc){const top=hub.offsetTop-12;if(sc.scrollTop>top)sc.scrollTo({top,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});}}
 }
 let pending=false;function schedule(){if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;try{build();}catch(e){console.warn('Séances',e);}});}
 if(typeof renderMv==='function'){const old=renderMv;renderMv=function(){const r=old.apply(this,arguments);schedule();return r;};}
 if(typeof go==='function'){const oldGo=go;go=function(id){const r=oldGo.apply(this,arguments);if(id==='mouvement')schedule();return r;};}
 const target=document.getElementById('mouvement');if(target)new MutationObserver(()=>{if(document.getElementById('hspt-entry')&&document.getElementById('hspt-entry').parentElement?.id!=='shPanel-studio')schedule();}).observe(target,{childList:true,subtree:true});
 g.HolisticaSeancesHub={select,build:schedule};
 schedule();
})(globalThis);
