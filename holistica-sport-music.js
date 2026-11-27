(function(g){'use strict';
const tracks=["atlasaudio-action-sport-606212", "bombinsound-fitness-motivation-perfect-587710", "bombinsound-fitness-motivation-version-5-perfect-587705", "electroanimals-pilates-flow-585882", "os_music-pilates-emotion-dream-royalty-free-music-551486", "soundsurfer-fitness-457844", "bombinsound-vlog-music-countless-583020", "energysound-powerful-percussion-513717", "energysound-stomp-drum-percussion-513744", "kornevmusic-upbeat-happy-corporate-487426", "miromaxmusic-synthwave-no-copyright-630654", "poorartistt-zouk-amp-hypnosis-music-no-copyright-370487", "rockot-powerful-emotional-epic-174136"];
let player=null,chosen=false,enabled=true,wanted=false,failed=false;
try{enabled=localStorage.getItem('holistica-sport-music-enabled')!=='off';}catch(e){}
function sync(){document.querySelectorAll('[data-sport-music]').forEach(b=>{const on=enabled&&!failed;b.innerHTML='<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/>'+(on?'<path d="M15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>':'<path d="m15 9 6 6m0-6-6 6"/>')+'</svg>';b.setAttribute('aria-label',on?'Couper le son':'Activer le son');b.setAttribute('aria-pressed',String(on));});}
function setEnabled(value){if(enabled!==value)toggle();}

function choose(){if(chosen)return;let last=-1;try{last=Number(localStorage.getItem('holistica-sport-music-last')??-1);}catch(e){}if(!Number.isInteger(last)||last< -1||last>=tracks.length)last=-1;const next=(last+1)%tracks.length;player=new Audio('assets/sport-music/'+tracks[next]+'.mp3');player.preload='none';player.loop=true;player.volume=.22;chosen=true;try{localStorage.setItem('holistica-sport-music-last',String(next));}catch(e){} }
function resume(){wanted=true;if(!enabled)return;choose();failed=false;const current=player;current.play()?.then(()=>{if(!wanted||!enabled||current!==player)current.pause();sync();}).catch(()=>{failed=true;sync();});sync();}
function pause(){wanted=false;player?.pause();}
function reset(){pause();if(player){player.removeAttribute('src');player.load();}player=null;chosen=false;failed=false;}
function toggle(){if(failed){enabled=true;if(wanted)resume();else failed=false;}else{enabled=!enabled;if(enabled&&wanted)resume();else player?.pause();}try{localStorage.setItem('holistica-sport-music-enabled',enabled?'on':'off');}catch(e){}sync();}
function button(){const b=document.createElement('button');b.type='button';b.className='rp-intro-sound';b.dataset.sportMusic='';b.onclick=e=>{e.stopPropagation();toggle();};return b;}
g.HolisticaSportMusic={resume,pause,reset,toggle,button,sync,setEnabled};
})(globalThis);
