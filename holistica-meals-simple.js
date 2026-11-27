(function(g){
function fold(nodes,label,cls){const list=nodes.filter(Boolean);if(!list.length)return;const d=document.createElement('details');d.className=cls;const s=document.createElement('summary');s.textContent=label;d.append(s);list[0].before(d);list.forEach(n=>d.append(n));return d;}
g.HolisticaMealsSimple={week(el){
 el.querySelector('h2').innerHTML='Mes repas, <em>simplement</em>';
 const intro=el.querySelector(':scope > p');if(intro)intro.textContent='Choisis un repas. Ouvre sa recette. Cuisine à ton rythme.';
 const pref=el.querySelector('[data-week-pref]')?.closest('label');if(pref)fold([pref],'Ajuster mon dîner','hms-options');
 const nav=el.querySelector('.hwm-weeknav');if(nav){const d=fold([nav],'Voir les autres jours','hms-days');d.open=!!g.hmsWeekOpen;d.addEventListener('toggle',()=>g.hmsWeekOpen=d.open);}
 const checks=el.querySelector('.hwm-weekdetails');if(checks)checks.querySelector('summary').textContent='Plus faim, fatiguée ou très active ?';
 const notes=[...el.querySelectorAll(':scope > small')];fold(notes,'Comment ces propositions sont adaptées','hms-notes');
},month(el){
 const heading=el.querySelector('h2');if(heading)heading.remove();
 const outer=fold([...el.children],'Comprendre mon alimentation et mon cycle','hms-month');
 const option=el.querySelector('.hnm-dinner-box');if(option){fold([option],'Choisir un dîner sans féculents','hms-dinner');}
 el.querySelectorAll('.hnm-week').forEach(x=>x.open=false);
}};
})(globalThis);
