(function(g){'use strict';
const tracks=['sunrise-flow','sunrise-stretch','yoga','meditation'];
let player=null,chosen=false,enabled=true,wanted=false,failed=false;
try{enabled=localStorage.getItem('holistica-music-enabled')!=='off';}catch(e){}
function sync(){document.querySelectorAll('[data-routine-music]').forEach(b=>{b.textContent=failed?'♫ Relancer la musique':enabled?'♫ Musique activée':'♫ Activer la musique';b.setAttribute('aria-pressed',String(enabled&&!failed));});}
function choose(){if(chosen)return;let last=-1;try{last=Number(localStorage.getItem('holistica-music-last')??-1);}catch(e){}if(!Number.isInteger(last)||last< -1||last>=tracks.length)last=-1;const next=(last+1)%tracks.length;player=new Audio('assets/routine-music/'+tracks[next]+'.mp3');player.preload='none';player.loop=true;player.volume=.18;chosen=true;try{localStorage.setItem('holistica-music-last',String(next));}catch(e){} }
function resume(){wanted=true;if(!enabled)return;choose();failed=false;const current=player;current.play()?.then(()=>{if(!wanted||!enabled||current!==player)current.pause();sync();}).catch(()=>{failed=true;sync();});sync();}
function pause(){wanted=false;player?.pause();}
function reset(){pause();if(player){player.removeAttribute('src');player.load();}player=null;chosen=false;failed=false;}
function toggle(){if(failed){enabled=true;if(wanted)resume();else failed=false;}else{enabled=!enabled;if(enabled&&wanted)resume();else player?.pause();}try{localStorage.setItem('holistica-music-enabled',enabled?'on':'off');}catch(e){}sync();}
// Utilisée par le lecteur de routines (holistica-routine-intervals.js) pour aligner la musique sur le bouton son.
function setEnabled(on){on=!!on;if(on===enabled&&!failed){sync();return;}enabled=on;failed=false;if(enabled&&wanted)resume();else player?.pause();try{localStorage.setItem('holistica-music-enabled',enabled?'on':'off');}catch(e){}sync();}
function button(){const b=document.createElement('button');b.type='button';b.className='rp-intro-sound';b.dataset.routineMusic='';b.onclick=e=>{e.stopPropagation();toggle();};return b;}
g.HolisticaRoutineMusic={resume,pause,reset,toggle,setEnabled,button,sync};
})(globalThis);
