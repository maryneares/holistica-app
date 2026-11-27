/* Menus are suggestions from the person's existing plan, never an automatic prescription. */
(function(g){'use strict';
const norm=x=>String(x??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const labels=['Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi','Dimanche'];
function shift(date,n){const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
function monday(date){const d=new Date(date+'T12:00:00Z');return shift(date,-((d.getUTCDay()+6)%7));}
function hasCereal(o){return /\b(riz|quinoa|millet|sarrasin|avoine|pates|semoule|polenta|pain|pomme[s]? de terre|patate[s]? douce[s]?|amarante|boulgour|couscous)\b/.test(norm((o.ingredients||[]).join(' ')));}
function dinnerAdvice({activity='usual',hunger='usual',energy='usual',cycle=null}={}){
 const recovery=activity==='high'||hunger==='high'||energy==='low';
 return {recovery,phase:cycle?.phase||null,text:recovery?'Ta dépense, ta faim ou ta fatigue invitent à garder un dîner complet, avec une portion de féculents adaptée à ton plan.':'Tu peux choisir un dîner à dominante de légumes avec une source de protéines. Les féculents restent possibles selon ta faim.',cycleText:cycle?.phase==='Lutéale'||cycle?.phase==='Menstruelle'?'Avant ou pendant les règles, adapte les repas à ton appétit et à ton confort. La phase estimée ne déclenche aucune suppression de glucides.':''};
}
function schedule({date,plan={},saved={},preference='balanced',cycle=null,dailyContext={}}={}){
 const start=monday(date),seed=Array.from(start).reduce((s,c)=>s+c.charCodeAt(0),0);
 return labels.map((label,i)=>{const day=shift(start,i),entry=saved[day]||{},live=day===date?dailyContext:{},advice=dinnerAdvice({...entry,energy:live.lowEnergy||live.rest?'low':entry.energy,hunger:live.hungry?'high':entry.hunger,activity:live.highActivity?'high':entry.activity,cycle:day===date?cycle:null});const meals={};
 for(const type of ['pdj','midi','collation','diner']){const all=plan[type]||[];let pool=all;if(type==='diner'&&preference==='vegetables'&&!advice.recovery){const lighter=all.filter(o=>!hasCereal(o));if(lighter.length)pool=lighter;}const chosen=pool.find(o=>String(o.id)===String(entry.meals?.[type]))||pool[(seed+i)%Math.max(1,pool.length)];meals[type]=chosen||null;}
 return {date:day,label,entry,meals,advice,vegetableOptionUnavailable:preference==='vegetables'&&!advice.recovery&&!(plan.diner||[]).some(o=>!hasCereal(o))};});
}
g.HolisticaWeekMenuCore={norm,shift,monday,hasCereal,dinnerAdvice,schedule,labels};
})(globalThis);
