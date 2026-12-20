/* « Mes 7 jours pour bien démarrer » (20/12/2026).
   Une seule action par jour, validée automatiquement quand elle est faite dans l'app
   (journal d'activité _dayLog, bilan bien-être), ou à la main avec « C'est fait ».
   Un nouveau jour se débloque chaque jour : on ne prend jamais de retard, on reprend là où on s'est arrêtée.
   État enregistré dans routineState._starter7 (synchronisé avec le compte). */
(function(g){'use strict';
 const E=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const scrollHome=id=>{go('dashboard');setTimeout(()=>document.getElementById(id)?.scrollIntoView({behavior:'smooth',block:'start'}),250);};
 const routine=id=>{if(typeof startRoutineType==='function')startRoutineType(id);else go('mouvement');};
 const DAYS=[
  {title:'Ta routine du matin',text:'7 minutes pour réveiller ton corps en douceur, guidées par Maryne.',cta:'Commencer ma routine',types:['morning'],open:()=>routine('matin_reveil')},
  {title:'Ton point bien-être',text:'Dis à l’app comment tu te sens : tes propositions s’adaptent à ton énergie du jour.',cta:'Faire mon point',wellness:true,open:()=>scrollHome(document.getElementById('simpleDay')?'simpleDay':'secMood')},
  {title:'Ta première séance',text:'Une séance courte, à ton niveau. Choisis celle qui te fait envie dans ton studio.',cta:'Choisir ma séance',types:['session'],open:()=>go('mouvement')},
  {title:'Un plat de ton plan',text:'Une recette simple, choisie selon ton dosha et la saison.',cta:'Voir mes repas',types:['meal_prepared','recipe'],open:()=>go('dietPlan')},
  {title:'Ta routine du soir',text:'7 minutes pour relâcher les tensions et mieux dormir.',cta:'Commencer ma routine',types:['evening'],open:()=>routine('soir_ralentir')},
  {title:'Ton soin naturel',text:'Découvre ton protocole cheveux ou visage, créé à partir de ton bilan.',cta:'Ouvrir mes soins',types:['hair','face'],open:()=>go('naturo')},
  {title:'Ta séance de fin de semaine',text:'Une dernière séance pour ancrer ta nouvelle habitude.',cta:'Choisir ma séance',types:['session'],open:()=>go('mouvement')}
 ];
 const paid=()=>typeof currentUser!=='undefined'&&currentUser&&typeof isFreeDemo==='function'&&!isFreeDemo()&&typeof routineState!=='undefined';
 const today=()=>localDateStr();
 const events=()=>routineState._dayLog?.events||[];
 function state(){return routineState._starter7;}
 // Proposé aux nouvelles abonnées et à celles qui n'ont pas encore pris le rythme ; jamais imposé.
 function eligible(){
  if(!paid())return false;
  const s=state();
  if(s)return !s.hidden&&!(s.finishedOn&&s.finishedOn<today());
  return events().filter(e=>['session','morning','evening','meal_prepared','hair','face'].includes(e.type)).length<10;
 }
 function ensure(){if(!routineState._starter7){routineState._starter7={version:1,start:today(),done:{}};saveProfile();}return routineState._starter7;}
 function current(s){for(let i=1;i<=7;i++)if(!s.done[i])return i;return 8;}
 function doneToday(s){return Object.values(s.done).includes(today());}
 function matches(day){
  const d=today();
  if(day.wellness)return (typeof wellnessLog!=='undefined'&&wellnessLog.some(w=>w.date===d))||events().some(e=>e.date===d&&e.type==='activity');
  return events().some(e=>e.date===d&&day.types.includes(e.type));
 }
 function complete(n,manual){
  const s=ensure();if(s.done[n]||doneToday(s))return;
  s.done[n]=today();if(manual)(s.manual??=[]).push(n);
  if(n===7){s.finishedOn=today();if(typeof addXP==='function')addXP(70);}
  saveProfile();render();
  toast(n===7?'🌸 Tes 7 jours sont terminés, bravo !':'💜 Jour '+n+' validé. Rendez-vous demain pour le jour '+(n+1)+'.');
 }
 // Validation automatique : une action faite ailleurs dans l'app compte pour le jour en cours.
 function autoCheck(){
  if(!eligible())return;const s=state();if(!s)return;
  const n=current(s);if(n>7||doneToday(s))return;
  if(matches(DAYS[n-1]))complete(n,false);
 }
 function host(){
  const scroll=document.querySelector('#dashboard > .scroll');if(!scroll)return null;
  let el=document.getElementById('hcStarter7');
  if(!el){el=document.createElement('section');el.id='hcStarter7';el.className='hs7-card';
   const astro=document.getElementById('astroWidget');if(astro&&astro.parentElement===scroll)astro.after(el);else scroll.prepend(el);}
  return el;
 }
 function dots(s,n){return '<ol class="hs7-dots" aria-label="Progression sur 7 jours">'+DAYS.map((d,i)=>{const k=i+1,st=s.done[k]?'done':k===n?'now':'';return '<li class="'+st+'" aria-label="Jour '+k+(s.done[k]?' validé':'')+'">'+(s.done[k]?'✓':k)+'</li>';}).join('')+'</ol>';}
 function reminderInvite(){
  const R=g.HolisticaRappel;if(!R||!R.supported()||R.isOn())return '';
  return '<div class="hs7-remind"><p><strong>Un petit rappel chaque matin ?</strong> Pour ne pas oublier ton moment, l’app peut t’envoyer une notification par jour.</p><button type="button" class="hs7-ghost" data-hs7-remind>Activer mon rappel</button></div>';
 }
 function render(){
  const old=document.getElementById('hcStarter7');
  if(!eligible()){old?.remove();return;}
  const el=host();if(!el)return;
  const s=state()||{done:{}},n=current(s),started=!!state();
  if(n>7){
   el.innerHTML='<small>MES 7 JOURS POUR BIEN DÉMARRER</small><h2>Bravo, tu as terminé tes 7 jours 🌸</h2>'+dots(s,8)+'<p>Ta routine est lancée. Continue avec ton parcours du moment : un petit pas à la fois, à ton rythme.</p>'+reminderInvite()+'<button type="button" class="hs7-link" data-hs7-close>Fermer</button>';
  }else if(started&&doneToday(s)){
   const next=DAYS[n-1];
   el.innerHTML='<small>MES 7 JOURS POUR BIEN DÉMARRER</small><h2>Jour '+(n-1)+' validé ✓</h2>'+dots(s,n)+'<p>Tu as fait ton moment du jour. Demain, jour '+n+'&nbsp;: <strong>'+E(next.title.toLowerCase())+'</strong>.</p>'+reminderInvite();
  }else{
   const d=DAYS[n-1];
   el.innerHTML='<small>MES 7 JOURS POUR BIEN DÉMARRER</small><h2>Jour '+n+'&nbsp;: '+E(d.title)+'</h2>'+dots(s,n)+'<p>'+E(d.text)+'</p><button type="button" class="hs7-primary" data-hs7-go>'+E(d.cta)+'</button><button type="button" class="hs7-link" data-hs7-done>C’est fait ✓</button>'+(n===1&&!started?'<p class="hs7-note">Une seule chose par jour, 10 minutes maximum. Si tu sautes un jour, tu reprends simplement où tu en étais.</p>':'');
  }
  el.querySelector('[data-hs7-go]')?.addEventListener('click',()=>{ensure();DAYS[n-1].open();});
  el.querySelector('[data-hs7-done]')?.addEventListener('click',()=>complete(n,true));
  el.querySelector('[data-hs7-remind]')?.addEventListener('click',()=>g.HolisticaRappel?.enable().then(render));
  el.querySelector('[data-hs7-close]')?.addEventListener('click',()=>{ensure().hidden=true;saveProfile();render();});
 }
 function refresh(){try{autoCheck();render();}catch(e){console.warn('Premiers jours :',e);}}
 for(const key of ['refreshDash','go']){const old=g[key];if(typeof old==='function')g[key]=function(){const r=old.apply(this,arguments);if(key!=='go'||arguments[0]==='dashboard')refresh();return r;};}
 g.addEventListener?.('holistica:action-recorded',refresh);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
 g.HolisticaPremiersJours={render:refresh,days:DAYS};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',refresh);else refresh();
})(globalThis);
