(function(root){
'use strict';
// A monotonic clock prevents drift; hidden tabs pause instead of skipping movements.
class RoutineClock{
 constructor(callbacks={},now=()=>performance.now(),options={}){this.options=options;this.cb=callbacks;this.now=now;this.running=false;this.phase='idle';this.index=0;this.total=0;this.lastSecond=null;}
 start(total,index=0,prepare=true){this.total=total;this.index=index;this.running=true;this.paused=false;this.enter(prepare?'prepare':'work');}
 enter(phase){this.phase=phase;this.duration=phase==='work'?(this.options.work||45):phase==='rest'?(this.options.rest||15):3;this.remaining=this.duration;this.deadline=this.now()+this.duration*1000;this.lastSecond=null;this.cb.phase?.(this.snapshot());this.tick();}
 snapshot(){return {phase:this.phase,index:this.index,total:this.total,remaining:this.remaining,duration:this.duration,paused:!!this.paused};}
 tick(){if(!this.running||this.paused)return;this.remaining=Math.max(0,(this.deadline-this.now())/1000);const n=Math.ceil(this.remaining);if(n!==this.lastSecond){this.lastSecond=n;this.cb.tick?.(this.snapshot());if(n>0&&n<=3)this.cb.beep?.(n,this.phase);}
 if(this.remaining>0)return;
 if(this.phase==='prepare'){this.enter('work');return;}
 if(this.phase==='work'){if(this.index>=this.total-1&&!this.options.finalRest){this.running=false;this.phase='done';this.cb.done?.();}else this.enter('rest');return;}
 if(this.phase==='rest'){if(this.index>=this.total-1){this.running=false;this.phase='done';this.cb.done?.();return;}this.index++;this.enter('work');}
 }
 pause(){if(!this.running||this.paused)return;this.remaining=Math.max(0,(this.deadline-this.now())/1000);this.paused=true;this.cb.pause?.(this.snapshot());}
 resume(){if(!this.running||!this.paused)return;this.deadline=this.now()+this.remaining*1000;this.paused=false;this.lastSecond=Math.ceil(this.remaining);this.cb.resume?.(this.snapshot());this.cb.tick?.(this.snapshot());}
 stop(){this.running=false;this.phase='idle';this.cb.stop?.();}
}
if(typeof module==='object'&&module.exports){module.exports={RoutineClock};return;}
root.HolisticaRoutineClock=RoutineClock;
if(!document.getElementById('routinePlayer'))return;
const css=document.createElement('style');css.textContent=`
.rpi-hud{position:absolute;bottom:18px;right:18px;z-index:8;pointer-events:none;color:white;text-align:center;filter:drop-shadow(0 3px 10px #251b4a66)}.rpi-ring{position:relative;width:116px;height:116px}.rpi-ring svg{width:100%;height:100%;transform:rotate(-90deg)}.rpi-ring circle{fill:#30264d99;stroke:#ffffff35;stroke-width:9}.rpi-ring .rpi-progress{fill:none;stroke:url(#rpiGradient);stroke-linecap:round;stroke-dasharray:553;transition:stroke-dashoffset .2s linear}.rpi-time{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;font:800 34px/1 'League Spartan',sans-serif}.rpi-time small{font-size:12px;font-weight:600;letter-spacing:1px;margin-top:7px}.rpi-rest{height:100%;box-sizing:border-box;padding:24px 24px 100px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;background:radial-gradient(circle at 90% 15%,#ffffff18 0 90px,transparent 91px),linear-gradient(140deg,#5B4EA8,#9B6EC8 65%,#C890C8);color:white;overflow:auto}.rpi-rest h2{font:800 28px/1.1 'League Spartan',sans-serif;margin:12px 0;color:#FFD39A}.rpi-rest p{font-size:16px;line-height:1.5;max-width:450px;margin:10px 0}.rpi-rest .rpi-ring{width:174px;height:174px;flex-shrink:0}.rpi-rest .rpi-time{font-size:50px}.rpi-next{font-size:12px;letter-spacing:1.5px;font-weight:700;text-transform:uppercase;opacity:.85}.rpi-sound{border:1px solid #ffffff55;background:#ffffff20;border-radius:24px;color:white;padding:10px 16px;font:600 14px 'League Spartan',sans-serif;margin-top:14px;cursor:pointer}.rpi-tip{font-size:12px!important;opacity:.85}.rpi-prepare{font-size:16px;margin-bottom:12px}.rp-intro-intervals{color:#FFD39A;font-size:15px;margin:14px 0}.rp-intro-sound{color:white;background:#ffffff20;border:1px solid #ffffff55;padding:10px 15px;border-radius:22px;font:600 14px 'League Spartan',sans-serif;margin-bottom:14px;cursor:pointer}@media(prefers-reduced-motion:reduce){.rpi-progress{transition:none!important}}`;
document.head.append(css);
const esc=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let clock=null,timer=null,audio=null,sound=true;
try{sound=localStorage.getItem('holistica-routine-guidance')!=='off';}catch(e){}
const originalClear=clearRoutineAutoTimer,originalIntro=showIntroSlide,originalEnd=showRoutineEndScreen;
function stage(html){const el=document.getElementById('rpStage');el.querySelectorAll('video').forEach(v=>v.pause());el.innerHTML='';appendStageSlide(html,false);}
function stopSpeech(){if(root.speechSynthesis)root.speechSynthesis.cancel();}
function unlockAudio(){try{const AC=root.AudioContext||root.webkitAudioContext;if(!audio&&AC)audio=new AC();audio?.resume().catch(()=>{});}catch(e){}}
function beep(){if(!sound||!audio||audio.state!=='running')return;try{const osc=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime;osc.type='sine';osc.frequency.value=clock?.phase==='prepare'?700:880;gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.13,t+.012);gain.gain.exponentialRampToValueAtTime(.0001,t+.14);osc.connect(gain);gain.connect(audio.destination);osc.start(t);osc.stop(t+.16);}catch(e){}}
function cue(clip){const name=String(clip?.nom||'le mouvement suivant');const description=String(clip?.description||'Observe la démonstration et garde une amplitude confortable.').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();const words=description.split(' ');let short=words.slice(0,Math.max(10,28-name.split(' ').length)).join(' ');if(words.length>28-name.split(' ').length)short=short.replace(/[,;:]?\s+\S*$/,'')+'.';return 'À suivre : '+name+'. '+short;}
function speakNext(){if(!sound||!root.speechSynthesis||clock?.paused||clock?.phase!=='rest'||clock.remaining<=3)return;stopSpeech();const u=new SpeechSynthesisUtterance(cue(routineQueue[clock.index+1]));u.lang='fr-FR';u.rate=1.08;const voice=speechSynthesis.getVoices().find(v=>v.lang.startsWith('fr'));if(voice)u.voice=voice;speechSynthesis.speak(u);}
function ring(label){return `<div class="rpi-ring"><svg viewBox="0 0 200 200" aria-hidden="true"><defs><linearGradient id="rpiGradient"><stop stop-color="#9B8ED8"/><stop offset="1" stop-color="#F6B66F"/></linearGradient></defs><circle cx="100" cy="100" r="88"/><circle class="rpi-progress" cx="100" cy="100" r="88"/></svg><div class="rpi-time"><span data-rpi-seconds>45</span><small>${label}</small></div></div>`;}
function syncSound(){document.querySelectorAll('.rp-music-control').forEach(b=>b.remove());root.HolisticaRoutineMusic?.setEnabled(sound);document.getElementById('rpMuteIconOn').style.display=sound?'block':'none';document.getElementById('rpMuteIconOff').style.display=sound?'none':'block';const b=document.getElementById('rpMuteBtn');b.setAttribute('aria-label',sound?'Couper le son':'Activer le son');b.setAttribute('aria-pressed',String(sound));}

function stop(){root.HolisticaRoutineMusic?.pause();document.querySelectorAll('#rpStage video').forEach(v=>v.pause());if(timer)clearInterval(timer);timer=null;if(clock){clock.running=false;clock=null;}stopSpeech();document.querySelector('.rpi-hud')?.remove();}
root.rpiToggleSound=function(){sound=!sound;try{localStorage.setItem('holistica-routine-guidance',sound?'on':'off');}catch(e){}if(sound){unlockAudio();if(clock?.phase==='rest')speakNext();else if(root.speechSynthesis){stopSpeech();const u=new SpeechSynthesisUtterance('Guidage activé.');u.lang='fr-FR';speechSynthesis.speak(u);}}else stopSpeech();syncSound();};
toggleRoutineMute=root.rpiToggleSound;rpSyncMuteIcons=syncSound;
clearRoutineAutoTimer=function(){originalClear();stop();_bunnyEndedCallback=null;};
recordWatchedTime=function(){if(!clipStartTimestamp)return;totalWatchedSec+=Math.min(45,Math.max(0,(Date.now()-clipStartTimestamp)/1000));clipStartTimestamp=null;};
getTotalRoutineDurationSec=function(){return routineQueue.length*45;};
showIntroSlide=function(animate){document.querySelectorAll('#rpStage video').forEach(v=>v.pause());document.getElementById('rpStage').innerHTML='';originalIntro(false);const intro=document.querySelector('#rpStage .rp-clip:last-child .rp-intro');if(intro){const info=document.createElement('div');info.className='rp-intro-intervals';info.textContent='45 s de mouvement · 15 s pour souffler';const start=intro.querySelector('.rp-intro-start');intro.insertBefore(info,start);const duration=intro.querySelector('.rp-intro-duree');if(duration)duration.textContent=Math.ceil((routineQueue.length*45+Math.max(0,routineQueue.length-1)*15+3)/60)+' min · '+routineQueue.length+' mouvements';syncSound();}};
showRoutineEndScreen=function(natural){if(natural)stop();else if(clock?.running&&!clock.paused)rpTogglePause();stopSpeech();originalEnd(natural);};
const originalDismiss=dismissExitConfirm,originalWarning=closeNotCountedWarning;
dismissExitConfirm=function(){document.getElementById('rpExitConfirm').classList.remove('open');if(clock?.paused)rpTogglePause();else if(!clock)originalDismiss();};
closeNotCountedWarning=function(quit){originalWarning(quit);if(!quit&&clock?.paused)rpTogglePause();};
const originalIframe=bunnyIframeHtml;bunnyIframeHtml=clip=>originalIframe(clip).replace('loop=false','loop=true').replace('muted=false','muted=true');
openRoutineClip=function(animate){originalClear();stop();if(!routineQueue[routineIndex])return;unlockAudio();rpIsMuted=true;rpSetPaused(false);document.getElementById('routinePlayer').classList.remove('rp-intro-mode');document.getElementById('rpCountdown').classList.remove('open');document.getElementById('rpMuteBtn').style.display='flex';document.getElementById('rpDureeBadge').style.display='flex';document.getElementById('rpPrevBtn').style.visibility='visible';updateTopLeftButtonIcon();syncSound();
 clock=new RoutineClock({phase:s=>{
 routineIndex=s.index;const clip=routineQueue[s.index];document.querySelector('.rpi-hud')?.remove();document.getElementById('rpCounter').textContent='Mouvement '+(s.index+1)+'/'+s.total;document.getElementById('rpProgressFill').style.width=((s.index+(s.phase==='rest'?1:0))/s.total*100)+'%';
 if(s.phase==='work'){
  stopSpeech();document.getElementById('rpTitle').textContent=capitalizeFirst(clip.nom);document.getElementById('rpDureeTxt').textContent='45 s';stage(bunnyVideoHtml(clip));_bunnyEndedCallback=null;rpAttachVideo(clip,()=>{});const media=rpCurrentMedia();if(media?.tagName==='VIDEO'){media.loop=true;media.muted=true;}const hud=document.createElement('div');hud.className='rpi-hud';hud.innerHTML=ring('SECONDES');document.getElementById('rpVideoArea').append(hud);clipStartTimestamp=Date.now();
 }else{
  if(s.phase==='rest')recordWatchedTime(clip);const media=rpCurrentMedia();media?.pause?.();document.getElementById('rpTitle').textContent=s.phase==='rest'?'Récupération':'';document.getElementById('rpDureeTxt').textContent=s.phase==='rest'?'15 s':'3 s';
  const next=s.phase==='rest'?routineQueue[s.index+1]:clip;
  stage(`<div class="rpi-rest-scene">${bunnyVideoHtml(next)}<div class="rpi-rest"><span class="rpi-next">${s.phase==='rest'?'Prochain mouvement':'Installe-toi'}</span>${ring(s.phase==='rest'?'PAUSE':'PRÊTE ?')}<h2>${esc(next.nom)}</h2><p>${esc(cue(next).replace(/^À suivre : [^.]+\. /,''))}</p></div></div>`);syncSound();rpAttachVideo(next,()=>{});const preview=rpCurrentMedia();if(preview?.tagName==='VIDEO'){preview.loop=true;preview.muted=true;}if(s.phase==='rest')speakNext();
 }
 },tick:s=>{document.querySelectorAll('[data-rpi-seconds]').forEach(x=>x.textContent=Math.ceil(s.remaining));const circle=document.querySelector('.rpi-progress');if(circle)circle.style.strokeDashoffset=553*(1-s.remaining/s.duration);if(s.phase==='rest'&&s.remaining<=3)stopSpeech();},beep:()=>beep(),done:()=>{recordWatchedTime();showRoutineEndScreen(true);}});
 root.HolisticaRoutineMusic?.resume();
 clock.start(routineQueue.length,routineIndex,routineIndex===0);timer=setInterval(()=>clock?.tick(),100);
};
rpTogglePause=function(){if(!clock?.running)return;const media=rpCurrentMedia();if(!clock.paused){if(clock.phase==='work')recordWatchedTime();clock.pause();root.HolisticaRoutineMusic?.pause();media?.pause?.();stopSpeech();rpSetPaused(true);}else{unlockAudio();clock.resume();root.HolisticaRoutineMusic?.resume();if(clock.phase==='work'){clipStartTimestamp=Date.now();media?.play?.().catch(()=>{});}else if(clock.phase==='rest')speakNext();rpSetPaused(false);}};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&clock?.running&&!clock.paused)rpTogglePause();});
root.addEventListener('pagehide',()=>{if(clock?.running&&!clock.paused)rpTogglePause();});
})(typeof window!=='undefined'?window:globalThis);
