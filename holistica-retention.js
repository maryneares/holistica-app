(function(g){'use strict';
const C=g.HolisticaRetentionCore;
const E=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let period='week';
// Lightweight entrance motion, scoped to the pathway and its recap.
// No scroll listener, network request, or change to progression state.
let motionObserver=null;
const motionPending=new Set(),motionSeen=new WeakSet();
const motionPreference=typeof g.matchMedia==='function'?g.matchMedia('(prefers-reduced-motion: reduce)'):null;
function revealMotion(el){
 motionObserver?.unobserve(el);motionPending.delete(el);
 el.classList.remove('hr-motion-wait');
 if(!motionPreference?.matches)el.classList.add('hr-motion-in');
}
function mountMotion(root,signature){
 if(!root||root.dataset.motion===signature)return;
 root.dataset.motion=signature;
 if(motionPreference?.matches||typeof g.IntersectionObserver!=='function')return;
 for(const el of motionPending){if(!el.isConnected){motionObserver?.unobserve(el);motionPending.delete(el);}}
 if(!motionObserver)motionObserver=new g.IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting)revealMotion(entry.target);},{threshold:.08,rootMargin:'0px 0px -10px 0px'});
 const targets=[...root.querySelectorAll(':scope > h2,:scope > h3,:scope > .hr-meta,:scope > .hr-journey,:scope > .hr-photo,:scope > [data-hr-start],:scope > .hr-review,:scope > details,.hr-counts > div,.hr-community')];
 targets.forEach((el,i)=>{if(motionSeen.has(el))return;motionSeen.add(el);el.style.setProperty('--hr-motion-delay',Math.min(i*45,180)+'ms');el.classList.add('hr-motion-wait');motionPending.add(el);motionObserver.observe(el);});
}
if(motionPreference){const change=()=>{if(motionPreference.matches){for(const el of [...motionPending])revealMotion(el);motionObserver?.disconnect();motionObserver=null;}};if(typeof motionPreference.addEventListener==='function')motionPreference.addEventListener('change',change);else if(typeof motionPreference.addListener==='function')motionPreference.addListener(change);}
document.addEventListener('focusin',e=>{let el=e.target;while(el){if(el.classList?.contains('hr-motion-wait'))revealMotion(el);el=el.parentElement;}},true);

const events=()=>routineState._dayLog?.events||[];
function state(){
 let changed=false;
 if(!routineState._retention){const goal=routineState._pathway?.draft?.primary;routineState._retention={version:3,goal:C.goals[goal]?goal:'energy',done:[],seen:events().map(e=>e.key),roundStart:0,reviews:[]};changed=true;}
 const s=routineState._retention;
 if(C.normalise(s))changed=true;
 if(C.advance(s,events()))changed=true;
 const date=localDateStr();
 if(C.visit(s,date))changed=true;
 if(!s.metrics.firstActionOn&&s.done.length){s.metrics.firstActionOn=s.done[0].date;changed=true;}
 if(changed)saveProfile();
 return s;
}
function need(){return C.position(state()).step.kind;}
function selectVideo(day,selection={}){
 const s=state(),a=day.answers||{},feedback=routineState._useful?.feedback||[],last=feedback.at(-1),draft=routineState._pathway?.draft||{};
 if(a.mood==='sick'||a.intensity==='rest')return null;
 let max=+a.minutes||+draft.minutes||10;
 if(s.preferences?.minutesCap&&!a.minutes)max=Math.min(max,s.preferences.minutesCap);
 if(last?.value==='long'){const previous=(typeof VIDEOS!=='undefined'?VIDEOS:[]).find(v=>v.id===last.id),duration=g.HolisticaUsefulCore.minutes(previous?.dur||'');if(duration)max=Math.min(max,Math.max(1,duration-1));}
 const previous=s.done.filter(x=>x.type==='session').slice(-3).map(x=>x.id).filter(Boolean);
 const opts={need:a.mood==='tense'||need()==='pause'?'pause':'move',max,constraint:['tired','tense'].includes(a.mood)||a.intensity==='gentle'?'Une pratique douce':draft.constraint,feedback,favorites:routineState._useful?.favorites?.videos||[],completed:typeof completedVids!=='undefined'?[...completedVids]:[],vary:s.preferences?.adjust==='vary',previous,goal:s.goal,explicitTime:true};
 const vids=(typeof VIDEOS!=='undefined'?VIDEOS:[]).filter(x=>!(selection.exclude||[]).includes(x.id)),pick=C.select(vids,opts,g.HolisticaQualityCore,g.HolisticaUsefulCore);
 const old=vids.find(v=>v.id===s.videoId);
 if(old&&C.select([old],opts,g.HolisticaQualityCore,g.HolisticaUsefulCore))return old;
 if(pick&&s.videoId!==pick.id){s.videoId=pick.id;saveProfile();}
 return pick;
}
function currentMeal(s,selection={}){
 const target=g.HolisticaWeeklyMeal?.forPathway?.({optionId:s.mealOption,favoriteIds:routineState._useful?.favorites?.recipes||[],avoidIds:s.done.filter(x=>x.type==='meal_prepared').slice(-3).map(x=>x.id),vary:s.preferences?.adjust==='vary',excludeIds:selection.excludeIds||[],maxMinutes:selection.maxMinutes,ingredients:selection.ingredients||'',mealType:selection.mealType});
 if(target&&s.mealOption!==target.optionId){s.mealOption=target.optionId;saveProfile();}
 return target;
}
let pendingMeal=null,successRecord=null,reminderHandled=false;
const reminderArrival=typeof g.location!=='undefined'&&typeof URLSearchParams!=='undefined'&&new URLSearchParams(g.location.search).get('rendezvous')==='mon-moment';
const ownerId=()=>typeof currentUser!=='undefined'?currentUser?.id:null;
function care(s){const target=C.careTarget(s,routineState._careBilans||{},routineState._pathway?.draft||{});if(s.careType!==target.type){s.careType=target.type;saveProfile();}return target;}
function routineTarget(kind){const id=kind==='morning'?'matin_reveil':'soir_ralentir',r=typeof ROUTINE_TYPES!=='undefined'?ROUTINE_TYPES.find(x=>x.id===id):null;return {id,title:r?.titre||(kind==='morning'?'Ma routine du matin':'Ma routine du soir'),duration:r?.dureeMin||null,image:r?.img||null};}
function openMeal(optionId){
 pendingMeal=null;go('dietPlan');
 if(g.HolisticaWeeklyMeal?.startPathwayMeal?.(optionId))return;
 if(!g.HolisticaSimpleEntry?.needsNutrition())pendingMeal={owner:ownerId(),optionId};
}
function alternative(){
 const s=state(),p=C.position(s);if(p.review)return;
 const before=s.done.length,n=p.step.kind;let changed=false;
 if(['move','pause'].includes(n)){const current=selectVideo(g.HolisticaDay.today());if(current)changed=!!selectVideo(g.HolisticaDay.today(),{exclude:[current.id]});}
 else if(n==='food'){swapMeal(s.mealFilter||{});return;}
 else if(n==='care'){const target=care(s),other=target.type==='hair'?'face':'hair';if(routineState._careBilans?.[other]?.complete){s.careType=other;changed=true;}}
 else if(['morning','evening'].includes(n)){const other=n==='morning'?'evening':'morning',target=routineTarget(other);if(typeof ROUTINE_TYPES!=='undefined'&&ROUTINE_TYPES.some(x=>x.id===target.id)){s.steps=p.steps.map((x,i)=>i===p.index?{kind:other,title:target.title,description:'Une autre routine disponible, avec tes recommandations enregistrées.'}:x);changed=true;}}
 s.alternativeNotice=changed?'Une autre proposition est prête. Ta progression reste intacte.':'Aucune autre proposition compatible n’est disponible pour ce rendez-vous. Tu peux le garder ou le retrouver plus tard.';
 // Changing a suggestion never confirms an action or moves the gauge.
 if(s.done.length!==before)throw new Error('Une alternative ne doit pas valider un rendez-vous.');
 saveProfile();renderDay();
}
function deferToday(){const s=state();if(C.defer(s,localDateStr())){saveProfile();renderDay();}}
function resumeActivity(){
 const r=interrupted();if(!r)return;
 if(r.kind==='video')openVD(r.id);
 else if(r.kind==='meal')openMeal(r.optionId);
 else if(typeof openRC==='function')openRC(r.id);
}
function interrupted(){
 const r=routineState._clientExperience?.resume;if(!r)return null;
 const completed=(types,id)=>events().some(e=>types.includes(e.type)&&String(e.id)===String(id)&&e.date>=(r.date||''));
 if(r.kind==='video'){const v=(typeof VIDEOS!=='undefined'?VIDEOS:[]).find(v=>v.id===r.id);if(v&&!completed(['session'],r.id))return {kind:'video',id:r.id,title:v.title,label:'Continuer ma séance',note:'Retrouve la séance commencée'+(r.seconds>10?' et son bouton de reprise vers '+Math.floor(r.seconds/60)+' min.':'.')};}
 if(r.kind==='recipe'){const recipe=typeof availableRecipes==='function'?availableRecipes().find(x=>x.id===r.id):null;if(recipe&&!completed(['recipe'],r.id))return {kind:'recipe',id:r.id,title:recipe.n,label:'Reprendre ma recette',note:'Retrouve la recette que tu consultais.'};}
 if(r.kind==='meal'&&!completed(['meal_prepared'],r.optionId)){const recipe=typeof availableRecipes==='function'?availableRecipes().find(x=>x.id===r.recipeId):null;return {kind:'meal',optionId:r.optionId,title:recipe?.n||'Ma préparation commencée',label:'Reprendre mon plat',note:'Les quantités seront celles de ton plan actuel.'};}
 return null;
}
function resumeMarkup(){const r=interrupted();return r?'<aside class="hr-resume"><small>REPRENDRE MON ACTIVITÉ</small><strong>'+E(r.title)+'</strong><p>'+E(r.note)+'</p><button class="hr-secondary" data-hr-resume>'+E(r.label)+'</button></aside>':'';}
function confirmationMarkup(s,el){if(!successRecord||successRecord.owner!==ownerId()||s.acknowledgedKey===successRecord.key)return '';const fresh=el.dataset.successKey!==successRecord.key;el.dataset.successKey=successRecord.key;const label=successRecord.type==='recipe'?'Ta recette est ajoutée au journal.':'Ton moment est enregistré.';return '<div class="hr-confirmation'+(fresh?' hr-confirmation-animate':'')+'" role="status"><span class="hr-success-check" aria-hidden="true">✓</span><div><strong>'+label+'</strong><p>La suite est prête, quand tu le souhaites.</p></div><button class="hr-confirm-close" data-hr-ack aria-label="Masquer la confirmation">×</button></div>';}
function summaryShell(el){
 // Keep the recap available without making the home screen a long dashboard.
 let details=el.querySelector('.hr-summary-fold');
 if(!details&&typeof document.createElement==='function'){
  const title=el.querySelector('h2'),community=el.querySelector('.hr-community');
  if(title&&community&&el.firstChild){
   details=document.createElement('details');details.className='hr-summary-fold';details.open=el.dataset.bilanOpen==='true';const summary=document.createElement('summary');summary.textContent='Mon bilan · jour, semaine et mois';details.append(summary);
   for(const node of [...el.childNodes])if(node!==title&&node!==community)details.append(node);
   title.after(details);title.remove();details.addEventListener('toggle',()=>{el.dataset.bilanOpen=String(details.open);});
  }
 }
}
function openAction(){
 const s=state(),d=g.HolisticaDay.today(),n=need();
 if(C.position(s).review||(d.answers.mood==='sick'||d.answers.intensity==='rest'))return;
 delete s.deferredOn;delete s.alternativeNotice;saveProfile();
 if(n==='food'){const meal=currentMeal(s);if(meal)openMeal(meal.optionId);else go('dietPlan');return;}
 if(n==='care'){const target=care(s);go('soins');const open=target.type==='hair'?g.openHolisticaHairQuestionnaire:g.openHolisticaFaceQuestionnaire;if(typeof open==='function')open();return;}
 if(n==='morning'||n==='evening')return g.HolisticaDay.routine(n==='morning'?'matin_reveil':'soir_ralentir');
 const v=selectVideo(d);if(v)openVD(v.id);else go('mouvement');
}
function firstWeekMarkup(s){const start=typeof userProfile!=='undefined'&&C.validDay(String(userProfile.journeyStartDate||'').slice(0,10))?String(userProfile.journeyStartDate).slice(0,10):s.metrics.startedOn,week=C.firstWeek(events(),start,localDateStr());if(!week.visible)return '';return '<details class="hr-startup"><summary>Mes premiers repères · '+week.total+' / 3</summary><p>Trois idées pour découvrir ce qui te convient. Aucun jour imposé, rien à rattraper.</p>'+[['practice','Une pratique terminée','mouvement'],['meal','Un plat préparé','dietPlan'],['ritual','Une routine ou un soin essayé','soins']].map(([key,label,route])=>'<button class="hr-secondary" data-hr-startup="'+route+'">'+(week.checks[key]?'✓ ':'')+label+'</button>').join('')+'<small>Les coches correspondent seulement à tes confirmations enregistrées.</small></details>';}
function returnMarkup(s){if(s.returnPrompt?.date!==localDateStr()||s.returnPrompt.dismissed)return resumeMarkup();const r=interrupted();return '<aside class="hr-resume hr-return"><small>HEUREUSE DE TE RETROUVER</small><strong>On reprend à ton rythme ?</strong><p>Ton parcours est conservé. Tu peux retrouver ton dernier moment ou choisir plus simple.</p><button class="hr-secondary" data-hr-return>'+(r?'Reprendre mon dernier moment':'Retrouver ma proposition')+'</button><button class="hr-secondary" data-hr-return-simple>Quelque chose de plus simple</button><button class="hr-link-small" data-hr-return-later>Je découvre mon espace</button></aside>';}
function dismissReturn(){const s=state();if(s.returnPrompt){s.returnPrompt.dismissed=true;saveProfile();}}
function restartSimple(){const s=state();dismissReturn();s.preferences={...s.preferences,adjust:'simplify',minutesCap:5};delete s.videoId;delete s.deferredOn;saveProfile();if(need()==='food')swapMeal({maxMinutes:30,ingredients:''});else renderDay();}
function mealFilterMarkup(s){if(need()!=='food'||C.position(s).review)return '';const filter=s.mealFilter||{};return '<details class="hr-meal-filter"><summary>Adapter ce repas à ma journée</summary><p>Choisis une autre option de ton plan, pour le même repas. Les portions de cette option restent inchangées.</p><label>Temps total disponible<select data-hr-meal-time>'+[['','Sans limite choisie'],['20','20 minutes maximum'],['30','30 minutes maximum'],['45','45 minutes maximum']].map(([v,l])=>'<option value="'+v+'" '+(String(filter.maxMinutes||'')===v?'selected':'')+'>'+l+'</option>').join('')+'</select></label><label>Ingrédients à retrouver dans la recette<input data-hr-meal-ingredients maxlength="160" value="'+E(filter.ingredients||'')+'" placeholder="Par exemple : riz, courgette"></label><small>Tu devras disposer des autres ingrédients indiqués dans la recette.</small><button class="hr-secondary" data-hr-swap-meal>Trouver une autre option</button></details>';}
function swapMeal(criteria={}){const s=state(),current=currentMeal(s);s.mealFilter={maxMinutes:String(criteria.maxMinutes||''),ingredients:String(criteria.ingredients||'').trim().slice(0,160)};if(!current){s.alternativeNotice='Ouvre ton plan alimentaire pour charger tes options personnalisées.';saveProfile();renderDay();return;}const target=currentMeal(s,{excludeIds:[current.optionId],mealType:current.type,...s.mealFilter});s.alternativeNotice=target?'Une autre option de ton plan est prête, avec ses propres portions.':'Aucune autre option du même repas ne correspond à ces critères. Ton plat actuel est conservé : tu peux élargir la recherche.';saveProfile();renderDay();}
function learningMarkup(){const s=state(),learning=C.recipeLearning(events(),s.recipeFeedback||[],localDateStr());if(!learning)return '';const r=typeof availableRecipes==='function'?availableRecipes().find(x=>x.id===learning.recipeId):null;if(!r)return '';const favorite=(routineState._useful?.favorites?.recipes||[]).includes(r.id);return '<section class="hr-learning"><h3>Une recette qui trouve sa place</h3><strong>'+E(r.n)+'</strong><p>Tu as confirmé l’avoir préparée sur '+learning.count+' jours différents et indiqué qu’elle était facile à refaire.</p>'+(favorite?'<p>Elle est déjà dans tes favoris.</p>':'<button class="hr-secondary" data-hr-keep-recipe="'+E(r.id)+'">Garder parmi mes recettes favorites</button>')+'</section>';}
function reminderMarkup(s){const saved=s.agenda||{};return '<details class="hr-agenda"><summary>Mon rappel facultatif dans l’agenda</summary><p>Choisis un moment pour toi. Télécharge ensuite le fichier et ajoute-le à ton agenda.</p><label>Date<input type="date" data-hr-agenda-date min="'+localDateStr()+'" value="'+E(saved.date&&saved.date>=localDateStr()?saved.date:localDateStr())+'"></label><label>Heure<input type="time" data-hr-agenda-time value="'+E(saved.time||'18:00')+'"></label><label class="hr-check-label"><input type="checkbox" data-hr-agenda-repeat '+(saved.repeat?'checked':'')+'> Répéter chaque semaine</label><label class="hr-check-label"><input type="checkbox" data-hr-agenda-alarm '+(saved.alarm?'checked':'')+'> Me rappeler 10 minutes avant</label><button class="hr-secondary" data-hr-agenda-download>Ajouter ce moment à mon agenda</button><p class="hr-meta" data-hr-agenda-status role="status">Le rappel dépend de ton agenda et de ses autorisations. Tu pourras le modifier ou le supprimer dans celui-ci.</p></details>';}
function downloadReminder(el){const s=state(),settings={date:el.querySelector('[data-hr-agenda-date]').value,time:el.querySelector('[data-hr-agenda-time]').value,repeat:el.querySelector('[data-hr-agenda-repeat]').checked,alarm:el.querySelector('[data-hr-agenda-alarm]').checked},uid=typeof crypto!=='undefined'&&crypto.randomUUID?crypto.randomUUID():'holistica-'+Date.now(),content=C.calendar({...settings,uid});const message=el.querySelector('[data-hr-agenda-status]');if(!content){message.textContent='Choisis une date et une heure valides à venir.';return;}if(typeof Blob==='undefined'||typeof URL==='undefined'||typeof URL.createObjectURL!=='function'){message.textContent='Le téléchargement de l’agenda n’est pas disponible dans ce navigateur.';return;}const url=URL.createObjectURL(new Blob([content],{type:'text/calendar;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='mon-moment-holistica.ics';document.body.append(a);a.click();a.remove();if(typeof g.setTimeout==='function')g.setTimeout(()=>URL.revokeObjectURL(url),10000);s.agenda=settings;saveProfile();message.textContent='Le fichier est prêt. Ouvre-le puis confirme son ajout dans ton agenda.';}
function wireValue(el){const s=state();el.querySelectorAll('[data-hr-startup]').forEach(b=>b.onclick=()=>go(b.dataset.hrStartup));el.querySelector('[data-hr-return]')?.addEventListener('click',()=>{const r=interrupted();dismissReturn();if(r)resumeActivity();else{renderDay();document.getElementById('simpleDay')?.scrollIntoView({behavior:motionPreference?.matches?'auto':'smooth',block:'start'});}});el.querySelector('[data-hr-return-simple]')?.addEventListener('click',restartSimple);el.querySelector('[data-hr-return-later]')?.addEventListener('click',()=>{dismissReturn();renderDay();});el.querySelector('[data-hr-swap-meal]')?.addEventListener('click',()=>swapMeal({maxMinutes:el.querySelector('[data-hr-meal-time]').value,ingredients:el.querySelector('[data-hr-meal-ingredients]').value}));el.querySelector('[data-hr-agenda-download]')?.addEventListener('click',()=>downloadReminder(el));}

function stepsMarkup(s,animate){
 const p=C.position(s),count=p.index,labels={pause:'Ma pause',move:'Ma séance',food:'Mon plat',care:'Mon soin',morning:'Mon matin',evening:'Mon soir'};
 return '<section class="hr-journey'+(animate?' hr-journey-animate':'')+'" aria-label="Mes trois prochains rendez-vous"><div class="hr-journey-heading"><span>Mes prochains moments</span><span>'+(p.review?'Trois moments réalisés':'Étape '+(count+1)+' / 3')+'</span></div><div class="hr-stepper"><div class="hr-track" role="progressbar" aria-label="Rendez-vous confirmés" aria-valuemin="0" aria-valuemax="3" aria-valuenow="'+count+'" aria-valuetext="'+count+' moment(s) terminé(s) sur 3"><span style="--hr-progress:'+count/3+'"></span></div><ol>'+p.steps.map((step,i)=>'<li class="'+(i<count?'is-done':i===count?'is-current':'is-next')+'"'+(i===count?' aria-current="step"':'')+'><span class="hr-step-dot" aria-hidden="true">'+(i<count?'✓':i+1)+'</span><span class="hr-step-label">'+E(labels[step.kind])+'</span><span class="hr-step-status">'+(i<count?'Terminé':i===count?'À ton rythme':'Ensuite')+'</span></li>').join('')+'</ol></div><p class="hr-step-caption">'+(p.review?'Un petit point pour préparer la suite, sans repartir de zéro.':'Une seule chose à la fois. Aucun retard à rattraper.')+'</p></section>';
}
function renew(answers){const s=state();if(C.renew(s,{...answers,date:localDateStr()})){saveProfile();renderDay();renderSummary();}}
function reviewMarkup(s){return '<div class="hr-review" aria-label="Mon point facultatif"><h3>Qu’est-ce qui t’a le plus aidée ?</h3><p>Tes trois moments sont enregistrés. Quelques secondes pour choisir la suite, si tu le souhaites.</p><fieldset><legend>Mon moment utile</legend><div class="hr-review-options">'+[['movement','Bouger'],['cooking','Cuisiner'],['ritual','Mon rituel'],['none','Pas encore trouvé']].map(([value,label])=>'<label><input type="radio" name="hr-helpful" value="'+value+'" '+(s.reviewDraft?.helpful===value?'checked':'')+'><span>'+label+'</span></label>').join('')+'</div></fieldset><fieldset><legend>Pour les prochaines propositions</legend><div class="hr-review-options">'+[['keep','Garder mon rythme'],['simplify','Faire plus simple'],['vary','Varier un peu']].map(([value,label])=>'<label><input type="radio" name="hr-adjust" value="'+value+'" '+(value===(s.reviewDraft?.adjust||'keep')?'checked':'')+'><span>'+label+'</span></label>').join('')+'</div></fieldset><button data-hr-renew>Préparer mes prochains moments</button><button class="hr-secondary" data-hr-skip>Continuer sans répondre</button></div>';}
function seasonMarkup(date){const season=C.season(date);return '<details class="hr-season"><summary>'+E(season.label)+' · Mes repères de saison</summary><p>'+E(season.copy)+'</p><button class="hr-secondary" data-hr-season>Retrouver mes aliments de saison</button><button class="hr-secondary" data-hr-tips>Mes conseils santé et ayurvédiques</button><p class="hr-meta">Tes favoris, ton plan et tes protocoles restent accessibles.</p></details>';}
function renderDay(){
 if(g.HolisticaHomeFlow)return g.HolisticaHomeFlow.render();
 g.HolisticaDay.clean();
 const parent=document.querySelector('#dashboard > .scroll');if(!parent)return;
 const s=state(),p=C.position(s),day=g.HolisticaDay.today(),n=p.step.kind,rest=day.answers.mood==='sick'||day.answers.intensity==='rest',done=s.lastDone===localDateStr(),v=['pause','move'].includes(n)&&!p.review?selectVideo(day):null,meal=n==='food'&&!p.review?currentMeal(s):null,careItem=n==='care'&&!p.review?care(s):null,routine=['morning','evening'].includes(n)?routineTarget(n):null,deferred=s.deferredOn===localDateStr();
 let el=document.getElementById('simpleDay');if(!el){el=document.createElement('section');el.id='simpleDay';parent.prepend(el);}
 el.className='hs-card hr-card';el.hidden=false;el.style?.removeProperty?.('display');delete el.dataset.question;parent.prepend(el);
 const signature=s.goal+'|'+s.roundStart+'|'+s.done.length,animate=el.dataset.journey!==signature;el.dataset.journey=signature;
 const last=routineState._useful?.feedback?.at(-1),reason=s.preferences?.minutesCap===5&&(!day.answers.minutes||+day.answers.minutes<=5)?'Tu as choisi plus simple : une séance de cinq minutes au maximum est privilégiée.':last?.value==='long'?'Tu as préféré plus court : cette proposition respecte une durée réduite.':last?.value==='hard'?'Tu as trouvé la dernière séance intense : place à une pratique identifiée comme douce.':last?.value==='not_for_me'?'La séance qui ne te convenait pas est écartée.':s.preferences?.adjust==='vary'?'Tu as choisi de varier : une autre pratique compatible est privilégiée lorsqu’elle est disponible.':'';
 const season=C.season(localDateStr()),photo=v&&/^[\w-]{11}$/.test(v.ytId||'')?'https://img.youtube.com/vi/'+v.ytId+'/mqdefault.jpg':v?.thumbnail||meal?.image||careItem?.image||routine?.image||(n==='food'?'assets/face/seasons/'+season.key+'-recipes-small.webp':n==='morning'?'assets/face/seasons/'+season.key+'-morning-small.webp':n==='evening'?'assets/face/seasons/'+season.key+'-evening-small.webp':'');
 const button=n==='food'?(meal?'Je commence à préparer mon plat':'Retrouver mon plan alimentaire'):n==='care'?(careItem?.complete?'Ouvrir mon protocole '+(careItem.type==='hair'?'cheveux':'visage'):'Personnaliser mon rituel'):n==='morning'?'Commencer ma routine du matin':n==='evening'?'Commencer ma routine du soir':v?'Commencer ma séance':'Choisir dans mon studio';
 const actualDescription=meal?(meal.type==='midi'?'Mon déjeuner':'Mon dîner')+' · quantités de mon plan':v?[v.dur,v.cat].filter(Boolean).join(' · '):routine?.duration?'Environ '+routine.duration+' min':null;
 const unavailable=['move','pause'].includes(n)&&!v;
 const title=n==='food'&&g.HolisticaSimpleEntry?.needsNutrition()?'Personnaliser mon alimentation':meal?.title||v?.title||careItem?.title||routine?.title||p.step.title;
 const why=v?(reason||((routineState._useful?.favorites?.videos||[]).includes(v.id)?'Tu as ajouté cette séance à tes favoris.':'Cette séance respecte le temps et les critères disponibles dans ton profil.')):meal?'Ce plat fait partie de ton plan personnalisé ; ses portions sont conservées.':careItem?.complete?'Ton bilan est déjà validé : tu retrouves directement ton protocole enregistré.':null;
 const choices=C.visibleGoals.includes(s.goal)?C.visibleGoals:[...C.visibleGoals,s.goal];
 el.innerHTML='<small>MON ÉQUILIBRE AU FIL DES SAISONS</small><h2>'+E(C.goals[s.goal][0])+'</h2><p class="hr-meta">Trois rendez-vous à ton rythme. La suite évolue avec toi, sans date de fin.</p>'+confirmationMarkup(s,el)+returnMarkup(s)+stepsMarkup(s,animate)+(p.review?reviewMarkup(s):'<h3>'+E(deferred?'Ton rendez-vous est gardé pour plus tard':rest?'Aujourd’hui, tu choisis le repos':title)+'</h3>'+(photo&&!rest&&!deferred?'<img class="hr-photo" src="'+E(photo)+'" alt="" decoding="async">':'')+'<p>'+E(deferred?'Tu peux continuer à explorer ton espace et reprendre ce rendez-vous quand tu le souhaites. Ta progression est conservée.':rest?'Ton prochain rendez-vous reste disponible. Rien n’est perdu.':unavailable?'Aucune séance ne correspond actuellement à tous tes critères. Retrouve librement ton studio ou adapte tes préférences.':p.step.description)+'</p>'+(actualDescription&&!rest&&!deferred?'<p><strong>'+E(actualDescription)+'</strong></p>':'')+(why&&!rest&&!deferred?'<p class="hr-meta hr-why">'+E(why)+'</p>':'')+(!rest?'<button data-hr-start>'+E(deferred?'Reprendre ce rendez-vous':button)+'</button>':'')+(!rest&&!deferred?'<div class="hr-utilities"><button class="hr-secondary" data-hr-alternative>Une autre proposition</button><button class="hr-secondary" data-hr-defer>Pas aujourd’hui</button></div>':'')+(s.alternativeNotice&&!deferred?'<p class="hr-meta" role="status">'+E(s.alternativeNotice)+'</p>':'')+(['morning','evening'].includes(n)&&!deferred?'<button class="hr-secondary" data-hr-guide>Voir mes recommandations complètes</button>':'')+'<button class="hr-secondary" data-hr-mood>Adapter à mon humeur du jour</button>')+mealFilterMarkup(s)+firstWeekMarkup(s)+'<details><summary>Le fil de mes prochains rendez-vous</summary><ol class="hr-upcoming">'+p.steps.map((x,i)=>'<li><strong>'+E(x.title)+'</strong><p>'+E(x.description)+'</p>'+(i<p.index?'<span>✓ Réalisé</span>':'')+'</li>').join('')+'</ol></details>'+seasonMarkup(localDateStr())+'<details data-hr-settings><summary>Changer ma priorité</summary><label>Ce dont j’ai besoin<select data-hr-goal>'+choices.map(k=>'<option value="'+k+'" '+(k===s.goal?'selected':'')+'>'+E(C.goals[k][0])+'</option>').join('')+'</select></label><p class="hr-meta">Ton historique, tes favoris et tes protocoles sont conservés.</p>'+reminderMarkup(s)+'</details>';
 wireValue(el);
 el.querySelector('[data-hr-start]')?.addEventListener('click',openAction);
 el.querySelector('[data-hr-alternative]')?.addEventListener('click',alternative);el.querySelector('[data-hr-defer]')?.addEventListener('click',deferToday);el.querySelector('[data-hr-resume]')?.addEventListener('click',resumeActivity);el.querySelector('[data-hr-ack]')?.addEventListener('click',()=>{s.acknowledgedKey=successRecord?.key;saveProfile();renderDay();});
 el.querySelector('[data-hr-mood]')?.addEventListener('click',()=>{day.editing=true;day.complete=false;day.answers={};saveProfile();g.HolisticaDay.render();});
 el.querySelector('[data-hr-guide]')?.addEventListener('click',()=>g.HolisticaDay.recommendations(n==='morning'?'matin':'soir'));
 el.querySelector('[data-hr-renew]')?.addEventListener('click',()=>renew({helpful:el.querySelector('[name="hr-helpful"]:checked')?.value||'skip',adjust:el.querySelector('[name="hr-adjust"]:checked')?.value||'keep'}));
 el.querySelector('[data-hr-skip]')?.addEventListener('click',()=>renew({helpful:'skip',adjust:'keep'}));
 el.querySelectorAll('[name="hr-helpful"],[name="hr-adjust"]').forEach(input=>input.addEventListener('change',()=>{s.reviewDraft={helpful:el.querySelector('[name="hr-helpful"]:checked')?.value||'skip',adjust:el.querySelector('[name="hr-adjust"]:checked')?.value||'keep'};saveProfile();}));
 el.querySelector('[data-hr-goal]').onchange=e=>{if(C.changeGoal(s,e.target.value,events())){saveProfile();renderDay();}};
 for(const [selector,tab] of [['[data-hr-season]','Season'],['[data-hr-tips]','Tips']])el.querySelector(selector)?.addEventListener('click',()=>{go('dietPlan');if(!g.HolisticaSimpleEntry?.needsNutrition()&&typeof switchDietTab==='function')switchDietTab(tab);});
 mountMotion(el,signature+'|'+(v?.id||meal?.optionId||careItem?.type||routine?.id||'')+'|'+deferred);
 g.HolisticaDay.sessionCard(day);
 if(reminderArrival&&!reminderHandled&&ownerId()){reminderHandled=true;go('dashboard');const show=()=>document.getElementById('simpleDay')?.scrollIntoView?.({behavior:motionPreference?.matches?'auto':'smooth',block:'start'});if(typeof g.requestAnimationFrame==='function')g.requestAnimationFrame(show);else show();}
}
function renderSummary(){const parent=document.querySelector('#dashboard > .scroll');if(!parent)return;state();let el=document.getElementById('dayLogSummary');if(!el){el=document.createElement('section');el.id='dayLogSummary';}parent.append(el);el.className='hr-summary hr-card';const date=localDateStr(),d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));const from=period==='day'?date:period==='month'?date.slice(0,7)+'-01':d.toISOString().slice(0,10),t=g.HolisticaDayLog.totals(events(),from,date),count=t.counts,month=g.HolisticaDayLog.totals(events(),date.slice(0,7)+'-01',date).counts;const sportSeconds=(routineState._sport?.completed||[]).filter(x=>{const d=new Date(x.at);const key=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');return key>=from&&key<=date;}).reduce((sum,x)=>sum+Math.floor(x.seconds??x.minutes*60),0);const sportTime=Math.floor(sportSeconds/60)+' min '+sportSeconds%60+' s';const domains=[['mouvement',(count.session||0)+(count.morning||0)+(count.evening||0)],['cuisine',count.meal_prepared||0],['soins',(count.hair||0)+(count.face||0)]].sort((a,b)=>b[1]-a[1]);const highlight=domains[0][1]?' Ton repère le plus utilisé : '+domains[0][0]+'.':'';el.innerHTML='<h2>Mon bilan <em>à mon rythme</em></h2><div class="hr-tabs">'+[['day','Jour'],['week','Semaine'],['month','Mois']].map(([k,l])=>'<button data-period="'+k+'" aria-pressed="'+(period===k)+'">'+l+'</button>').join('')+'</div><div class="hr-counts"><div><span aria-hidden="true">♧</span><strong>'+(count.session||0)+'</strong>séances terminées</div><div><strong>'+(count.meal_prepared||0)+'</strong>plats préparés</div><div><strong>'+((count.hair||0)+(count.face||0))+'</strong>soins réalisés</div></div><p>'+E(t.days?'Tu as pris un moment pour toi sur '+t.days+' jour(s). Garde ce qui te convient.'+highlight:'Ton premier moment compte : choisis une seule proposition, sans tout faire.')+'</p>'+learningMarkup()+'<button data-hr-next>Retrouver mon prochain moment</button><button class="hr-secondary" data-hr-feeling>Faire le point sur mon ressenti</button><details><summary>Mes autres actions et mes points</summary><p>Temps de sport réalisé : '+sportTime+'</p><p>Routine du matin : '+(count.morning||0)+'</p><p>Routine du soir : '+(count.evening||0)+'</p><p>Recettes au journal : '+(count.recipe||0)+'</p><p>Activités : '+(count.activity||0)+'</p><p>'+t.points+' points issus de confirmations. Ils ne mesurent pas un résultat de santé.</p><button class="hr-secondary" data-hr-activity>Ajouter une activité à ma journée</button></details><div class="hr-community"><h3>Rejoindre le groupe Facebook</h3><p>« Débuter le yoga et l’Ayurveda »<br>by Maryne Arès</p></div>';el.querySelectorAll('[data-period]').forEach(b=>b.onclick=()=>{period=b.dataset.period;renderSummary();});el.querySelector('[data-hr-next]').onclick=()=>document.getElementById('simpleDay')?.scrollIntoView({behavior:'smooth',block:'center'});el.querySelector('[data-hr-feeling]').onclick=()=>g.HolisticaContinuity?.feeling();el.querySelector('[data-hr-activity]').onclick=()=>g.HolisticaDayLog.record('activity','activite-libre');el.querySelector('[data-hr-keep-recipe]')?.addEventListener('click',e=>{const id=e.currentTarget.dataset.hrKeepRecipe;if(!(routineState._useful?.favorites?.recipes||[]).includes(id))g.HolisticaUseful?.toggleFavorite('recipes',id);renderSummary();});summaryShell(el);mountMotion(el,period+'|'+date+'|'+events().length);}
g.HolisticaRetention={renderDay,renderSummary,selectVideo,renew,alternative,deferToday,resumeActivity,swapMeal,restartSimple};
// Optional check-in: mood, suitable intensity, available time.
g.HolisticaDay.questions[1]={key:'intensity',title:'Quel rythme te convient ?',choices:[['gentle','Très doux'],['usual','Mon rythme habituel'],['rest','Du repos']]};
g.addEventListener('holistica:action-recorded',()=>{const last=events().at(-1);if(last)successRecord={owner:ownerId(),key:last.key,type:last.type};g.HolisticaDay.render();});
g.addEventListener('holistica:meal-plan-ready',()=>{const pending=pendingMeal;pendingMeal=null;const panel=document.getElementById('dietPlan'),visible=panel&&(panel.classList?.contains('active')||(panel.classList?.contains('preview-screen')&&panel.hidden===false));if(pending&&pending.owner===ownerId()&&visible)g.HolisticaWeeklyMeal?.startPathwayMeal?.(pending.optionId);g.HolisticaDay.render();});
g.addEventListener('holistica:recipe-feedback',()=>renderSummary());
document.addEventListener('click',e=>{if(e.target.closest('[data-hu-feedback]'))g.HolisticaDay.render();});
g.HolisticaDay.render();g.HolisticaDayLog.render();
})(globalThis);
