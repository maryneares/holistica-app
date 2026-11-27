(function(g){'use strict';
const date=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
function start(runs,id,now=Date.now()){let r=runs.find(x=>x.challenge===id&&!x.finished);if(r)return r;r={id:id+'-'+now,challenge:id,started:now,done:{},moods:{},finished:null};runs.push(r);return r;}
function complete(run,day,mood='',now=Date.now()){if(!Number.isInteger(day)||day<1||day>7)throw Error('Jour invalide');run.done[day]??=now;run.moods[day]=mood;if(Object.keys(run.done).length===7)run.finished??=now;return run;}
function visible(c,today){return c.status==='published'||c.status==='archived'||c.status==='scheduled'&&c.date<=today;}
function validate(c){if(!c.title.trim()||!c.description.trim()||c.days.length!==7||c.days.some(d=>!d.title.trim()||!d.instructions.trim()))throw Error('Renseigne le titre, la présentation et les sept journées.');if(c.status==='scheduled'&&!/^\d{4}-\d{2}-(01|15)$/.test(c.date))throw Error('Choisis une publication le 1er ou le 15 du mois.');return c;}
const api={date,start,complete,visible,validate};if(typeof module!=='undefined')module.exports=api;else g.ChallengeCore=api;
})(globalThis);
