/* One subscription, progressive nutrition onboarding. Existing membership checks remain authoritative. */
(function(){
'use strict';
const oldAccountPlan=accountPlan;accountPlan=function(){const p=oldAccountPlan();return p==='immersion'?'equilibre':p;};
const paid=()=>!isFreeDemo()&&['equilibre','immersion'].includes(accountPlan());
const state=()=>routineState._nutritionSetup;
const needs=()=>paid()&&state()?.complete===false;
let nutritionMode=false;
const originalGo=go,originalOB=renderOB,originalNext=obNext,originalBack=obPrev;
function saveDraft(){
 if(!nutritionMode)return;
 routineState._nutritionSetup={...(state()||{}),complete:retakeDoshaMode&&state()?.complete===true,step:obStep,answers:{...doshaAnswers},page:doshaPage};saveProfile();
}
function finishEntry(){
 routineState._nutritionSetup={complete:false,step:OB_STEPS.findIndex(s=>s.type==='dosha'),page:0,answers:{}};
 routineState._simpleEntry={version:2,firstActionStarted:false};
 saveProfile();enterApp();
}
function startNutrition(){
 if(!paid())return;
 nutritionMode=true;retakeDoshaMode=false;
 const s=state()||{};obStep=OB_STEPS.findIndex(step=>step.type==='dosha');doshaPage=s.page||0;doshaAnswers={...(s.answers||{})};obChoiceIdx=-1;
 originalGo('onboarding');renderOB();
}
function showNutritionGate(){
 const wrap=document.getElementById('dietScroll');if(!wrap)return;
 document.getElementById('dietTabsBar').hidden=true;
 document.getElementById('dietHomeGuide').hidden=true;
 wrap.innerHTML='<section class="simple-nutrition"><span class="simple-kicker">Avant de commencer</span><h2>Personnalisons ton plan alimentaire.</h2><p>Selon ton profil ayurvédique, ta propre constitution et tes habitudes alimentaires.</p><p>Retrouve ici ton questionnaire ayurvédique complet. Tes réponses permettent de préparer ton plan personnalisé.</p><button class="simple-primary" id="simpleNutritionStart">'+(state()?.answers&&Object.keys(state().answers).length?'Reprendre mon bilan':'Commencer mon bilan ayurvédique')+'</button><button class="simple-link" id="simpleNutritionLater">Je découvre les séances d’abord</button></section>';
 wrap.querySelector('#simpleNutritionStart').onclick=startNutrition;
 wrap.querySelector('#simpleNutritionLater').onclick=()=>go('mouvement');
}
renderOB=function(){
 if(!nutritionMode&&OB_STEPS[obStep]?.type==='dosha'){finishEntry();return;}
 originalOB();
 if(!nutritionMode){const count=OB_STEPS.findIndex(step=>step.type==='dosha');document.getElementById('obFill').style.width=Math.round((obStep+1)/count*100)+'%';document.getElementById('obBtn').textContent=obStep===count-1?'Entrer dans mon app':'Continuer';document.getElementById('obBtn').onclick=obNext;return;}
 document.getElementById('obBtn').onclick=obNext;
 document.getElementById('obBackBtn').style.visibility='visible';
 if(!document.getElementById('simpleNutritionExit')){
 const exit=document.createElement('button');exit.id='simpleNutritionExit';exit.className='simple-exit';exit.textContent='Enregistrer et reprendre plus tard';exit.onclick=()=>{saveDraft();nutritionMode=false;go('dietPlan');};document.getElementById('obContent').append(exit);
 }
};
obNext=function(){
 const s=OB_STEPS[obStep];
 if(!nutritionMode){if(s.type==='input'&&!document.getElementById('obName')?.value.trim()){toast('Indique ton prénom pour continuer.');return;}if(s.type==='choice'&&obChoiceIdx<0){toast('Choisis une réponse pour continuer.');return;}return originalNext();}
 if(s.type==='choice'&&obChoiceIdx<0){toast('Choisis une réponse pour continuer.');return;}
 if(s.type==='dosha'){
 const start=doshaPage*DOSHA_PER_PAGE,end=Math.min(start+DOSHA_PER_PAGE,DOSHA_QUESTIONS.length);
 if(Array.from({length:end-start},(_,i)=>start+i).some(i=>!['v','p','k'].includes(doshaAnswers[i]))){toast('Réponds à chaque question de cette page pour continuer.');return;}
 if(end===DOSHA_QUESTIONS.length){
  if(DOSHA_QUESTIONS.some((_,i)=>!['v','p','k'].includes(doshaAnswers[i]))){toast('Ton bilan doit être complet pour personnaliser ton plan.');return;}
  routineState._nutritionSetup={complete:true,completedAt:new Date().toISOString()};
  nutritionMode=false;originalNext();saveProfile();go('dietPlan');return;
 }
 }
 originalNext();saveDraft();
};
obPrev=function(){if(nutritionMode&&doshaPage===0){saveDraft();nutritionMode=false;go('dietPlan');return;}originalBack();};
const originalRetake=retakeDoshaQuiz;retakeDoshaQuiz=function(){nutritionMode=true;return originalRetake.apply(this,arguments);};
const originalSelectDosha=selectDosha;
selectDosha=function(){const r=originalSelectDosha.apply(this,arguments);saveDraft();return r;};
const originalCalcNutrition=calcNutrition;calcNutrition=function(){if(needs()){for(const id of ['pfMeta','dBmr','dCalGoal','dMacroP','dMacroG','dMacroL']){const e=document.getElementById(id);if(e)e.textContent='À personnaliser';}return;}return originalCalcNutrition.apply(this,arguments);};
const originalSwitchDiet=switchDietTab;switchDietTab=function(){if(needs()){showNutritionGate();return;}return originalSwitchDiet.apply(this,arguments);};
const originalDiet=renderDietPlan;
renderDietPlan=async function(){
 if(needs()){showNutritionGate();return;}
 document.getElementById('dietTabsBar').hidden=false;document.getElementById('dietHomeGuide').hidden=false;
 return originalDiet.apply(this,arguments);
};
function sync(){
 const nav=document.getElementById('ni-challenge');if(nav){nav.hidden=false;window.syncHolisticaCareNavigation?.();}
 document.querySelectorAll('#profileChallenge,#hjImmersion,.hj-collective').forEach(e=>e.hidden=true);
 if(paid()){
  for(const id of ['accountLabel','pfSubscription']){const e=document.getElementById(id);if(e)e.textContent='Holistica · Accès complet';}
  const info=document.getElementById('accountInfoText');if(info)info.textContent='Pour gérer ton abonnement, retrouve les informations dans tes e-mails et dans ton espace membre Holistica. La gestion ne se fait pas dans l’app.';
 }
 if(needs()){
  document.getElementById('dPill').hidden=true;
  document.getElementById('pfDosha').textContent='Ton bilan ayurvédique t’attend dans Diététique';
  document.getElementById('pfDoshaDetail').textContent='À compléter : personnalise ton plan alimentaire';
  document.querySelector('#dashboard .meta-card')?.setAttribute('hidden','');
 }else {document.querySelector('#dashboard .meta-card')?.removeAttribute('hidden');document.getElementById('dPill').hidden=false;}
 document.getElementById('simpleFirstExperience')?.remove();

}
const originalEnter=enterApp;enterApp=function(){if(needs()&&!routineState._simpleEntry){routineState._simpleEntry={version:1,firstActionStarted:false};saveProfile();}return originalEnter.apply(this,arguments);};
const originalSync=syncAccountUI;syncAccountUI=function(){const r=originalSync.apply(this,arguments);sync();return r;};
go=function(id){if(id==='challenge')id='dashboard';if(id==='doshaProfile'&&needs())id='dietPlan';const r=originalGo.call(this,id);sync();return r;};
const originalLock=isContentLocked;isContentLocked=function(item){return paid()?false:originalLock(item);};
WT_STEPS.splice(0,WT_STEPS.length,
 {icon:'yoga',title:'Ton studio en ligne',desc:'Découvre tes séances et choisis une première pratique à ton rythme.'},
 {icon:'food',title:'Ton alimentation personnalisée',desc:'Dans Diététique, complète ton bilan ayurvédique pour préparer ton plan alimentaire.'},
 {icon:'naturo',title:'Tes soins et tes repères',desc:'Retrouve les soins cheveux et visage et les dossiers de naturopathie.'});
window.HolisticaSimpleEntry={startNutrition,needsNutrition:needs};
sync();
})();
