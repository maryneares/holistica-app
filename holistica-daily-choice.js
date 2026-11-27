/* One optional daily choice; astrology and cycle keep their existing components. */
(function(){
 const choices={move:{label:'Bouger un peu',title:'Un moment de mouvement',cta:'Ouvrir mes séances'},pause:{label:'Souffler',title:'Une pause pour moi',cta:'Choisir une pause guidée'},food:{label:'Préparer mes repas',title:'Un repère pour mes repas',cta:'Ouvrir Diététique'}};
 const paid=()=>typeof isFreeDemo==='function'&&!isFreeDemo()&&['equilibre','immersion'].includes(accountPlan());
 const get=()=>{const d=routineState._dailyChoice;return d?.date===localDateStr()&&choices[d.choice]?d.choice:null;};
 function render(){
  if(!paid())return;
  const scroll=document.querySelector('#dashboard > .scroll');if(!scroll)return;
  let card=document.getElementById('dailyChoice');if(!card){card=document.createElement('section');card.id='dailyChoice';}
  scroll.prepend(card);
  const astro=document.getElementById('astroWidget'),cycle=document.getElementById('cycleSectionWrap');
  if(astro)card.after(astro);if(cycle&&astro)astro.after(cycle);
  const recap=document.getElementById('weeklyRecap');if(cycle&&recap)cycle.after(recap);
  const selected=get(),stamp=localDateStr()+':'+(selected||'');
  if(card.dataset.stamp===stamp){window.HolisticaUseful?.paintDaily(card,selected);return;}card.dataset.stamp=stamp;
  card.innerHTML='<span class="dc-kicker">Aujourd’hui, à ton rythme</span><h2>De quoi as-tu <em>besoin aujourd’hui ?</em></h2><div class="dc-choices">'+Object.entries(choices).map(([key,c])=>'<button type="button" data-dc="'+key+'" aria-pressed="'+(key===selected)+'">'+c.label+'</button>').join('')+'</div>'+(selected?'<div class="dc-action"><h3>'+choices[selected].title+'</h3><p>Un seul petit pas suffit. Le reste de ton espace reste accessible.</p><button class="dc-start" type="button">'+choices[selected].cta+'</button><button class="dc-clear" type="button">Changer mon choix</button></div>':'<p class="dc-note">Choisis une envie, ou explore librement ton espace.</p>');
  card.querySelectorAll('[data-dc]').forEach(b=>b.onclick=()=>{routineState._dailyChoice={date:localDateStr(),choice:b.dataset.dc};saveProfile();render();});
  card.querySelector('.dc-clear')?.addEventListener('click',()=>{delete routineState._dailyChoice;saveProfile();render();});
  card.querySelector('.dc-start')?.addEventListener('click',()=>{if(selected==='food')go('dietPlan');else {go('mouvement');if(typeof setMvFilter==='function'&&typeof MV_FILTERS!=='undefined'){const filter=selected==='pause'?MV_FILTERS.find(f=>/méditation|meditation|respiration/i.test(f)):'Tout';setMvFilter(filter||'Tout');}}});
  window.HolisticaUseful?.paintDaily(card,selected);
 }
 const prevGo=go;go=function(){const result=prevGo.apply(this,arguments);render();return result;};
 const prevRefresh=refreshDash;refreshDash=function(){const result=prevRefresh.apply(this,arguments);render();return result;};
 if(window.hjRender){const prev=window.hjRender;window.hjRender=function(){const result=prev.apply(this,arguments);render();return result;};}
 const sync=syncAccountUI;syncAccountUI=function(){const result=sync.apply(this,arguments);render();return result;};
 window.HolisticaDailyChoice={render,choices,get};render();
})();
