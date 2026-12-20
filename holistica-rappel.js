/* Rappel quotidien par notification (20/12/2026).
   Web Push : navigateur, app Android, et iPhone quand l'app est ajoutée à l'écran d'accueil depuis Safari.
   Jamais de demande automatique : la personne active elle-même son rappel et choisit l'heure.
   L'envoi est fait chaque heure par la fonction Netlify send-daily-reminders. */
(function(g){'use strict';
 const VAPID='BH_6lmQyhVGVPDrQcdD7Sw1vvQPjBquronnkLT_-gdWiov8sLO7LQiKf9ZJr8mvqUxqYbvHW-MDAQWGw6Hn2whM';
 const HOURS=[7,8,9,12,18,20];
 let row=null,loadedFor=null,busy=false;
 const native=()=>window.Capacitor?.isNativePlatform?.()===true;
 const paid=()=>typeof currentUser!=='undefined'&&currentUser&&typeof isFreeDemo==='function'&&!isFreeDemo();
 function supported(){return !native()&&'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;}
 const iosBrowser=()=>/iPhone|iPad|iPod/.test(navigator.userAgent)&&!native()&&!window.matchMedia('(display-mode: standalone)').matches&&!navigator.standalone;
 function key(){const s=VAPID.replace(/-/g,'+').replace(/_/g,'/'),b=atob(s+'='.repeat((4-s.length%4)%4));return Uint8Array.from(b,c=>c.charCodeAt(0));}
 function installation(){let id=localStorage.getItem('holistica_rappel_installation');if(!id){id=crypto.randomUUID();localStorage.setItem('holistica_rappel_installation',id);}return id;}
 const table=()=>typeof appTable==='function'?appTable('holistica_daily_reminders'):sb.from('holistica_daily_reminders');
 async function load(){
  if(!paid()||!supported())return null;
  if(loadedFor===currentUser.id)return row;
  loadedFor=currentUser.id;
  const {data}=await table().select('id,enabled,reminder_hour').eq('installation_id',installation()).maybeSingle();
  row=data&&Notification.permission==='granted'?data:null;
  return row;
 }
 function isOn(){return !!row?.enabled;}
 async function enable(hour){
  if(busy||!paid())return false;
  if(!supported()){toast(iosBrowser()?'Sur iPhone, ajoute d’abord Holistica à ton écran d’accueil depuis Safari (bouton Partager), puis active ton rappel.':'Les notifications ne sont pas disponibles sur cet appareil.');return false;}
  busy=true;paint();
  try{
   const perm=await Notification.requestPermission();
   if(perm!=='granted')throw new Error('Autorise les notifications Holistica dans les réglages de ton téléphone, puis réessaie.');
   const reg=await navigator.serviceWorker.ready;
   let sub=await reg.pushManager.getSubscription();
   if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key()});
   const payload={user_id:currentUser.id,installation_id:installation(),subscription:sub.toJSON(),endpoint:sub.endpoint,reminder_hour:hour??row?.reminder_hour??8,tz:Intl.DateTimeFormat().resolvedOptions().timeZone||'Europe/Paris',enabled:true,updated_at:new Date().toISOString()};
   const {data,error}=await table().upsert(payload,{onConflict:'installation_id'}).select('id,enabled,reminder_hour').single();
   if(error)throw error;
   row=data;toast('💜 Ton rappel est activé : chaque jour à '+row.reminder_hour+' h.');return true;
  }catch(e){toast(e.message||'Activation impossible pour le moment. Réessaie dans un instant.');return false;}
  finally{busy=false;paint();}
 }
 async function disable(){
  if(busy||!row)return;busy=true;paint();
  try{await table().update({enabled:false,updated_at:new Date().toISOString()}).eq('id',row.id);row={...row,enabled:false};toast('Ton rappel est désactivé.');}
  catch{toast('Désactivation impossible pour le moment.');}
  finally{busy=false;paint();}
 }
 async function setHour(h){if(!row?.enabled)return;const {error}=await table().update({reminder_hour:h,updated_at:new Date().toISOString()}).eq('id',row.id);if(!error){row={...row,reminder_hour:h};toast('C’est noté : ton rappel arrivera à '+h+' h.');}paint();}
 function paint(){
  const card=document.getElementById('hcRappelCard');if(!card)return;
  if(!paid()){card.hidden=true;return;}
  card.hidden=false;
  const on=isOn(),h=row?.reminder_hour??8;
  card.innerHTML='<div class="hr7-head"><span class="hr7-ic" aria-hidden="true">🔔</span><div><h3>Mon rappel du jour</h3><p>'+(on?'Une notification chaque jour à '+h+' h, avec ton moment du jour.':'Une notification par jour pour penser à ton moment. Tu choisis l’heure.')+'</p></div></div>'
   +(on?'<label class="hr7-hour">Heure du rappel <select data-hr7-hour>'+HOURS.map(x=>'<option value="'+x+'"'+(x===h?' selected':'')+'>'+x+' h</option>').join('')+'</select></label><button type="button" class="hs7-link" data-hr7-off>'+(busy?'…':'Désactiver mon rappel')+'</button>'
   :supported()?'<button type="button" class="hs7-primary" data-hr7-on>'+(busy?'Activation…':'Activer mon rappel')+'</button>'
   :'<p class="hs7-note">'+(native()?'Les rappels par notification arrivent bientôt dans l’app iPhone.':iosBrowser()?'Sur iPhone : dans Safari, touche Partager puis « Sur l’écran d’accueil ». Ouvre Holistica depuis cette icône pour activer ton rappel.':'Les notifications ne sont pas disponibles sur cet appareil.')+'</p>');
  card.querySelector('[data-hr7-on]')?.addEventListener('click',()=>enable());
  card.querySelector('[data-hr7-off]')?.addEventListener('click',disable);
  card.querySelector('[data-hr7-hour]')?.addEventListener('change',e=>setHour(+e.target.value));
 }
 function mount(){
  const anchor=document.querySelector('#profil .pf-acts');
  if(anchor&&!document.getElementById('hcRappelCard')){const c=document.createElement('section');c.id='hcRappelCard';c.className='hr7-card';c.hidden=true;anchor.after(c);}
 }
 async function sync(){mount();try{await load();}catch{}paint();g.HolisticaPremiersJours?.render();}
 const old=g.go;if(typeof old==='function')g.go=function(id){const r=old.apply(this,arguments);if(id==='profil'||id==='dashboard')void sync();return r;};
 g.HolisticaRappel={supported,isOn,enable,disable,sync};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>void sync());else void sync();
})(globalThis);
