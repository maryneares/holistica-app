(function(g){'use strict';const n=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
function shared(a,b){const core=g.HolisticaUsefulCore,names=r=>(r.ing||[]).map(x=>{const v=core.ingredient(x);return {key:n(v.name||x),name:v.name||x};}).filter(x=>x.key&&!/^(eau|sel|poivre|epices|huile|vinaigre)/.test(x.key));const second=new Set(names(b).map(x=>x.key));return [...new Map(names(a).filter(x=>second.has(x.key)).map(x=>[x.key,x.name])).values()];}
function compare(records,key){const rows=records.filter(x=>Number.isInteger(x[key])&&x[key]>=1&&x[key]<=5).sort((a,b)=>a.date.localeCompare(b.date));if(rows.length<2||rows[0].date===rows.at(-1).date)return null;return {first:rows[0][key],last:rows.at(-1)[key],from:rows[0].date,to:rows.at(-1).date};}
g.HolisticaContinuityCore={shared,compare};
})(globalThis);
