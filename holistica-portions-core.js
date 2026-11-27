/* Quantities are culinary measurements; nutrition values are per person. */
(function(g){'use strict';
const fractions={'½':'1/2','¼':'1/4','¾':'3/4','⅓':'1/3','⅔':'2/3','⅛':'1/8','⅜':'3/8','⅝':'5/8','⅞':'7/8'};
function clean(s){return String(s??'').replace(/[\u200b-\u200d\ufeff]/g,'').replace(/(\d)([½¼¾⅓⅔⅛⅜⅝⅞])/g,'$1 $2').replace(/[½¼¾⅓⅔⅛⅜⅝⅞]/g,x=>fractions[x]).replace(/’/g,"'").trim();}
const numberSource='(?:\\d+\\s+\\d+\\s*\\/\\s*\\d+|\\d+\\s*\\/\\s*\\d+|\\d+(?:[.,]\\d+)?)';
function numeric(s){s=s.trim().replace(',','.');if(/^\d+\s+\d+\s*\//.test(s)){const m=s.match(/^(\d+)\s+(\d+)\s*\/\s*(\d+)$/);return m&&+m[3]?+m[1]+(+m[2])/(+m[3]):null;}if(s.includes('/')){const [a,b]=s.split('/').map(Number);return b?a/b:null;}const n=Number(s);return Number.isFinite(n)?n:null;}
function parse(text){const raw=clean(text),m=raw.match(new RegExp('^('+numberSource+')(?:\\s*(?:à|a|–|—|-)\\s*('+numberSource+'))?\\s*(.*)$','i'));if(!m)return null;const q=numeric(m[1]),end=m[2]?numeric(m[2]):null;if(q===null||q<0||end!==null&&end<q)return null;const rest=m[3],unit=rest.match(/^(kg|mg|g|ml|cl|l)\b\s*(.*)$/i);return {quantity:q,max:end,unit:unit?unit[1].toLowerCase():'count',name:unit?unit[2]:rest,raw};}
function decimal(n){return String(Math.round(n*10)/10).replace('.',',');}
function count(n){const nearest=Math.round(n*24)/24;if(Math.abs(n-nearest)<.002){const whole=Math.floor(nearest),part=nearest-whole,known=[[.125,'⅛'],[.25,'¼'],[1/3,'⅓'],[.5,'½'],[2/3,'⅔'],[.75,'¾']].find(([x])=>Math.abs(x-part)<.002);if(known)return (whole?whole+' ':'')+known[1];}return decimal(n);}
function scale(text,factor){if(!Number.isFinite(factor)||factor<=0)return String(text??'');const p=parse(text);if(!p)return String(text??'');const f=p.unit==='count'?count:decimal,q=f(p.quantity*factor),range=p.max!==null?' à '+f(p.max*factor):'';let name=p.name;
// Parenthetical total weights follow the ingredient; per-item weights and % never scale.
if(p.unit==='count'&&!/chacun|chaque|par\s+(?:pièce|fruit|oeuf)/i.test(name))name=name.replace(/\(([^()]*)\)/g,(all,inside)=>{if(/%/.test(inside))return all;return '('+inside.replace(new RegExp('('+numberSource+')\\s*(g|ml|kg|l)\\b','gi'),(_,n,u)=>decimal(numeric(n)*factor)+' '+u)+')';});
return q+range+(p.unit==='count'?' ':' '+p.unit+' ')+name;}
function practical(text){const p=parse(text);if(!p)return text;
 let unit=p.unit,mult=unit==='kg'?1000:unit==='l'?1000:unit==='cl'?10:1;if(mult!==1)unit=unit==='kg'?'g':'ml';
 const format=n=>{n*=mult;if(unit==='g'||unit==='ml')return n>=5?String(Math.max(5,Math.round(n/5)*5)):count(n);if(unit==='count'&&/œuf|oeuf|pomme|poire|fruit/.test(p.name))return String(Math.max(1,Math.round(n)));return count(n);};
 return format(p.quantity)+(p.max!==null?' à '+format(p.max):'')+(unit==='count'?' ':' '+unit+' ')+p.name;
}
function baseServings(recipe){const n=Number(String(recipe?.servings||'1').replace(',','.'));return Number.isFinite(n)&&n>0?n:1;}
function portion(recipe,people=1){people=Number(people);if(!Number.isFinite(people)||people<=0||people>24)people=1;const factor=people/baseServings(recipe);return {people,factor,ingredients:(recipe.ing||[]).map(x=>practical(scale(x,factor))),nutrition:{cal:Number(recipe.cal)*people,p:Number(recipe.p)*people,g:Number(recipe.g)*people,l:Number(recipe.l)*people}};}
g.HolisticaPortions={clean,numeric,parse,scale,practical,baseServings,portion};
})(globalThis);
