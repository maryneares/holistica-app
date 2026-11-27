(function(g){'use strict';
const hash=s=>{let n=2166136261;for(const c of String(s))n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0;};
const names={full:'Full body',core:'Abdos',glutes:'Fessiers',upper:'Haut du corps',hiit:'HIIT'};
function matches(e,focus){const text=(e.nom+' '+e.description+' '+(e.targets||'')).toLowerCase();return focus==='core'?e.group==='core':focus==='upper'?e.group==='upper'&&!/battements de jambes/.test(e.nom.toLowerCase()):focus==='glutes'?/fessier|abduction|pont|squat|fente|kick.?back/.test(text):focus==='hiit'?/cardio/.test(e.categorie):true;}
function build(catalog,{level=0,minutes=15,band=false,support=false,impact=false,focus='full',seed=1,recent=[]}={}){
 level=Math.max(0,Math.min(2,Number(level)||0));minutes=[10,15,20,25,30].includes(Number(minutes))?Number(minutes):15;const count=minutes*60/75;
 const eligible=catalog.filter(e=>!e.review&&e.minLevel<=level&&(!e.impact||(impact&&level>0))&&(e.equipment!=='band'||band)&&(e.equipment!=='support'||support)&&matches(e,focus));
 const queue=[],used=new Set(),groups=focus==='full'?['legs','upper','core','cardio']:[null];let turn=0,round=0;
 while(queue.length<count){const group=groups[turn++%groups.length];
 const candidates=eligible.filter(e=>(!group||e.group===group)&&!used.has(e.id)).sort((a,b)=>(recent.includes(a.id)?100:0)-(recent.includes(b.id)?100:0)||(band?Number(b.equipment==='band')-Number(a.equipment==='band'):0)||hash(seed+':'+round+a.id)-hash(seed+':'+round+b.id));
 let chosen=null;for(const e of candidates){const unit=e.pair?eligible.filter(x=>x.pair===e.pair):[e];if(e.pair&&unit.length!==2)continue;if(unit.some(x=>used.has(x.id))||queue.length+unit.length>count)continue;chosen=unit.sort((a,b)=>Number(/droite?/i.test(b.nom))-Number(/droite?/i.test(a.nom)));break;}
 if(chosen){queue.push(...chosen);chosen.forEach(e=>used.add(e.id));}
 if(turn%Math.max(4,eligible.length*2)===0){used.clear();round++;}
 if(turn>count*100)throw Error('Pas assez de mouvements pour ces options. Essaie une autre séance.');
 }
 return queue.map(e=>({...e,stage:names[focus]||names.full}));
}
const api={build,hash,matches,names,duration:queue=>queue.length*75,formatTime:s=>{s=Math.max(0,Math.floor(s||0));return Math.floor(s/60)+' min'+(s%60?' '+s%60+' s':'');}};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else g.HolisticaSportCore=api;
})(globalThis);
