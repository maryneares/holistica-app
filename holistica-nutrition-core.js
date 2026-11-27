/* Estimated adult reference needs, not a weight-loss prescription. */
(function(g){'use strict';
const activity={'sédentaire':1.2,'légère':1.375,'modérée':1.55,'active':1.725,'très active':1.9};
const protein={'sédentaire':1.2,'légère':1.4,'modérée':1.6,'active':1.8,'très active':2};
const norm=x=>String(x??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function calculate(p={}){
 const age=Number(p.age),weight=Number(p.weight),height=Number(p.height),mult=activity[p.activity];
 const empty={valid:false,bmr:0,maintenanceCal:0,kcal:0,proteinG:0,carbG:0,fatG:0,deficitPercent:0,reviewRequired:true,reason:'Complète ton âge, ton poids, ta taille et ton activité pour obtenir un repère.'};
 if(![age,weight,height].every(Number.isFinite)||age<=0||weight<=0||height<=0||!mult||!['homme','femme'].includes(p.sexe))return empty;
 if(age<18||p.pregnant===true||p.breastfeeding===true)return {...empty,reason:'Un repère nutritionnel adapté à ta situation est à établir dans ton suivi de santé.'};
 const bmr=Math.round(p.sexe==='homme'?88.362+13.397*weight+4.799*height-5.677*age:447.593+9.247*weight+3.098*height-4.33*age);
 if(bmr<=0)return empty;
 const maintenanceCal=Math.round(bmr*mult),bmi=weight/((height/100)**2),loss=/perte|perdre|maigr|weight.loss|fat.loss/.test(norm(p.nutritionGoal||p.goal));
 // No invented validation flag or universal deficit. A numerical reduction requires individual review.
 const reviewRequired=age<18||p.pregnant===true||p.breastfeeding===true||p.eatingDisorder===true||p.medicalNutrition===true||bmi<18.5||loss;
 const kcal=maintenanceCal,proteinG=Math.round(weight*protein[p.activity]),fatG=Math.round(kcal*.30/9),carbG=Math.max(0,Math.round((kcal-proteinG*4-fatG*9)/4));
 return {valid:true,bmr,maintenanceCal,kcal,proteinG,carbG,fatG,deficitPercent:0,reviewRequired,goal:loss?'loss':'balance',reason:reviewRequired?'Repère de maintien estimé. Un objectif calorique adapté à ta situation est à valider dans ton suivi nutritionnel.':'Repère de maintien estimé selon tes informations et ton activité. Ajuste selon ton ressenti et ton évolution.'};
}
g.HolisticaNutritionCore={calculate,activity,protein};
})(globalThis);
