(function(g){'use strict';
const norm=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function source(v){return v._videoAudit||g.HolisticaVideoData?.[v.ytId]||null;}
function durationText(seconds){const m=Math.floor(seconds/60),s=seconds%60;return Math.max(1,m)+' min';}
function apply(v){const a=source(v);if(!a)return {...v,_videoAudit:null};return {...v,title:a.title,dur:durationText(a.seconds),cat:a.category,style:/yin/i.test(a.title)?'Yin':/vinyasa/i.test(a.title)?'Vinyasa':/hatha/i.test(a.title)?'Hatha':a.category,_videoAudit:a};}
function metadata(v){const a=source(v);return {id:v.id,title:a?.title||v.title,duration:a?.seconds?a.seconds/60:null,seconds:a?.seconds||null,intensity:a?.intensity||null,position:a?.position||null,jumps:a?false:null,equipment:a?.equipment??null,optionalEquipment:a?.optionalEquipment||[],level:a?.level||null,format:a?.format||null,purposes:a?.purposes||[],category:a?.category||v.cat,verified:!!a};}
function compatible(v,criteria={}){const m=metadata(v),max=+criteria.minutes||+criteria.maxMinutes||null;if(max&&(!m.seconds||m.seconds>max*60))return false;if(criteria.constraint==='Une pratique douce'&&m.intensity!=='douce')return false;if(criteria.constraint==='Pas d’exercice au sol'&&m.position!=='debout_chaise')return false;if(criteria.constraint==='Éviter les sauts'&&m.jumps!==false)return false;if(criteria.level&&!(m.level===criteria.level||m.level==='tous'))return false;if(criteria.intensity&&m.intensity!==criteria.intensity)return false;if(criteria.format&&m.format!==criteria.format)return false;if(criteria.category&&m.category!==criteria.category)return false;return true;}
function dedupe(videos){const seen=new Set();return videos.filter(v=>{const key=v.ytId||v.id;if(seen.has(key))return false;seen.add(key);return true;});}
function eligible(videos,{completed=[],feedback=[],need='move',includePrograms=true}={}){
 const done=new Set(completed),doneYt=new Set(videos.filter(v=>done.has(v.id)).map(v=>v.ytId));
 const last=new Map();for(const f of feedback)last.set(f.id,f);const rejectedYt=new Set([...last.values()].filter(f=>['long','hard','not_for_me'].includes(f.value)).map(f=>g.HolisticaVideoIds?.[f.id]||videos.find(v=>v.id===f.id)?.ytId).filter(Boolean));
 const groups=new Map();for(const v of videos)if(v.program_id){if(!groups.has(v.program_id))groups.set(v.program_id,[]);groups.get(v.program_id).push(v);}
 const next=new Set();for(const group of groups.values()){const ordered=group.filter(v=>Number.isFinite(+v.session_number)&&+v.session_number>0).sort((a,b)=>a.session_number-b.session_number),entry=ordered.find(v=>!done.has(v.id)&&!doneYt.has(v.ytId));if(entry)next.add(entry.id);}
 return dedupe(videos.filter(v=>{const m=metadata(v);if(!m.verified||!m.seconds||m.format!=='practice'||rejectedYt.has(v.ytId))return false;if(v.program_id&&(!includePrograms||!next.has(v.id)&&!done.has(v.id)))return false;const pause=['Méditation','Respiration'].includes(m.category)||m.purposes.includes('calm')&&m.intensity==='douce';return need==='pause'?pause:!['Méditation','Respiration'].includes(m.category);}));
}
function filter(videos,criteria){return dedupe(videos.filter(v=>compatible(v,criteria)));}
function fit(v,goal){const names={energy:'energy',natural:'mobility',calm:'calm',mobility:'mobility',strength:'strength',cycle:'calm',consistency:'calm'},target=names[goal];return target&&metadata(v).purposes.includes(target)?12:0;}
g.HolisticaVideoCore={source,apply,metadata,durationText,compatible,eligible,filter,dedupe,fit};
})(globalThis);
