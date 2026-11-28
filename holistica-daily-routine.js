/* Ma routine du jour (28/11/2026) : 7 actions à cocher, choisies selon le profil
   ayurvédique, le mois en cours et la situation hormonale (réglée, préménopause,
   ménopause). Données : assets/data/routines-du-jour.json (Google Sheet de Maryne).
   Placée sur l'accueil juste avant « Rejoindre le groupe Facebook ». */
(function(g){'use strict';
 const MONTHS=['janvier','fevrier','mars','avril','mai','juin','juillet','aout','septembre','octobre','novembre','decembre'];
 const MONTH_LABEL=['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];
 const DOSHA_LABEL={vata:'Vata',pitta:'Pitta',kapha:'Kapha',tridoshique:'Tridoshique'};
 const STAGE_LABEL={reglee:'Femme active',premenopause:'Préménopause',menopause:'Ménopause'};
 let data=null,loading=null,card=null;
 const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function paid(){try{return !!currentUser&&typeof personalDataMode!=='undefined'&&personalDataMode==='paid';}catch(e){return false;}}
 function today(){return typeof localDateStr==='function'?localDateStr():new Date().toISOString().slice(0,10);}
 function profile(){return typeof userProfile!=='undefined'&&userProfile?userProfile:{};}
 function dosha(){try{const k=typeof getProfileDoshaKey==='function'?getProfileDoshaKey():profile().dosha;return DOSHA_LABEL[k]?k:'tridoshique';}catch(e){return 'tridoshique';}}
 // Situation hormonale : réponses du profil d'abord, puis l'âge en repli.
 function stage(){const p=profile(),age=Number(p.age)||0;
  if(p.menopause===true)return 'menopause';
  if(p.perimenopause===true)return 'premenopause';
  if(p.hasPeriod===false&&!p.contraception){if(age>=52)return 'menopause';if(age>=45)return 'premenopause';}
  return 'reglee';}
 function key(){const m=new Date().getMonth();return {id:stage()+'|'+dosha()+'|'+MONTHS[m],month:m};}
 function state(){const day=today(),k=key().id;let s=routineState._dailyRoutine;if(!s||s.date!==day||s.key!==k){s=routineState._dailyRoutine={date:day,key:k,done:[]};}return s;}
 function load(){if(data||loading)return loading;loading=fetch('assets/data/routines-du-jour.json').then(r=>{if(!r.ok)throw Error('routines '+r.status);return r.json();}).then(j=>{data=j.routines||{};render();}).catch(e=>{console.warn('Routine du jour indisponible',e);loading=null;});return loading;}
 function html(){const k=key(),steps=data[k.id];if(!steps)return '';const s=state(),done=new Set(s.done),n=steps.filter((_,i)=>done.has(i)).length,all=n===steps.length;
  const [st,dk]=k.id.split('|');
  return '<div class="hdr-head"><div><span class="hdr-kicker">Ma routine du jour</span><h3>'+(all?'Routine complète, bravo !':'7 gestes pour prendre soin de toi')+'</h3><small>'+E(STAGE_LABEL[st]+' · Profil '+DOSHA_LABEL[dk]+' · '+MONTH_LABEL[k.month])+'</small></div><div class="hdr-ring" style="--p:'+(n/steps.length)+'" aria-hidden="true"><span>'+n+'/'+steps.length+'</span></div></div>'+
   '<ul class="hdr-list">'+steps.map(([label,text],i)=>'<li class="'+(done.has(i)?'hdr-done':'')+'"><label><input type="checkbox" data-hdr="'+i+'"'+(done.has(i)?' checked':'')+'><span class="hdr-box" aria-hidden="true"></span><span class="hdr-text"><strong>'+E(label)+'</strong>'+E(text)+'</span></label></li>').join('')+'</ul>'+
   '<p class="hdr-note">Choisis les gestes qui te font du bien aujourd’hui, sans chercher à tout faire.</p>';}
 function bind(){card.querySelectorAll('[data-hdr]').forEach(input=>input.onchange=()=>{const s=state(),i=Number(input.dataset.hdr),set=new Set(s.done);if(input.checked)set.add(i);else set.delete(i);s.done=[...set].sort((a,b)=>a-b);try{saveProfile();}catch(e){}render();if(input.checked&&s.done.length===7&&typeof toast==='function')toast('Ta routine du jour est complète. Bravo !');});}
 function place(){const community=document.querySelector('#dayLogSummary .hr-community');if(!community||!card)return false;if(community.previousElementSibling!==card)community.before(card);return true;}
 function render(){
  if(!paid()||profile().sexe==='homme'){card?.remove();return;}
  if(!data){load();return;}
  const content=html();if(!content){card?.remove();return;}
  if(!card){card=document.createElement('section');card.id='hcDailyRoutine';card.className='hdr-card';card.setAttribute('aria-label','Ma routine du jour');}
  const sig=key().id+'|'+state().done.join(',');if(card.dataset.sig!==sig){card.innerHTML=content;card.dataset.sig=sig;bind();}
  place();
 }
 const scroll=document.querySelector('#dashboard > .scroll');
 if(scroll)new MutationObserver(()=>{if(card&&!place())return;if(!card&&data)render();}).observe(scroll,{childList:true,subtree:true});
 for(const name of ['go','refreshDash']){const old=g[name];if(typeof old==='function')g[name]=function(){const r=old.apply(this,arguments);if(name==='refreshDash'||arguments[0]==='dashboard')render();return r;};}
 g.HolisticaDailyRoutine={render,stage,key};
 render();
})(globalThis);
