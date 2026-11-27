/* Holistica: one opt-in weekly Immersion reminder, no automatic permission prompt. */
(function(){
 'use strict';
 const endpoint='https://lsoddhgahdfcpmuydmbt.supabase.co/functions/v1/holistica-push';
 let installation,ready=false,busy=false,enabled=false,pendingOpen=false,statusOwner=null,hours={monday_hour:8,friday_hour:18};
 const native=()=>window.Capacitor?.isNativePlatform?.()===true;
 const plugin=()=>native()&&window.Capacitor?.isPluginAvailable?.('PushNotifications')&&window.Capacitor?.Plugins?.PushNotifications;
 const eligible=()=>typeof currentUser!=='undefined'&&currentUser&&typeof userProfile!=='undefined'&&userProfile.subscriptionPlan==='immersion'&&userProfile.subscriptionStatus==='active'&&typeof personalDataMode!=='undefined'&&personalDataMode==='paid';
 async function installationId(){
  if(installation)return installation;
  const prefs=window.Capacitor?.Plugins?.Preferences;
  const value=prefs?(await prefs.get({key:'holistica_push_installation'})).value:localStorage.getItem('holistica_push_installation');
  installation=value||crypto.randomUUID();
  if(!value){if(prefs)await prefs.set({key:'holistica_push_installation',value:installation});else localStorage.setItem('holistica_push_installation',installation);}
  return installation;
 }
 async function api(action,data={}){
  const {data:sessionData}=await sb.auth.getSession();
  if(!sessionData.session)throw new Error('Connecte-toi à ton compte.');
  const res=await fetch(endpoint,{method:'POST',signal:AbortSignal.timeout(15000),headers:{'content-type':'application/json',authorization:'Bearer '+sessionData.session.access_token},body:JSON.stringify({action,installation_id:await installationId(),...data})});
  const json=await res.json();if(!res.ok)throw new Error(json.error||'Notifications indisponibles.');return json;
 }
 function paint(){
  const card=document.getElementById('holistica-push-card');if(!card)return;
  card.hidden=!eligible();
  const btn=card.querySelector('button');btn.disabled=busy;
  card.querySelector('[data-reminder-hours]').textContent=`Lundi à ${hours.monday_hour} h : ton défi. Vendredi à ${hours.friday_hour} h : partage dans le groupe WhatsApp. Heure de Paris.`;
  btn.textContent=busy?'Enregistrement…':enabled?'Désactiver les rappels':'Activer les rappels';
  card.querySelector('[role="status"]').textContent=!native()?'Disponible dans l’application installée sur ton téléphone.':!plugin()?'Une mise à jour de l’application est nécessaire pour activer les notifications.':enabled?'Rappel activé sur cet appareil.':'Tu choisis de recevoir ce rappel. Tu peux le désactiver à tout moment.';
  if(!plugin())btn.disabled=true;
 }
 async function sync(){
  paint();
  if(pendingOpen&&eligible()){const target=pendingOpen;pendingOpen=false;go('challenge');if(target==='whatsapp')openImmersionGroup();}
  if(!plugin()||!eligible()||busy)return;
  const owner=currentUser.id;if(statusOwner===owner)return;
  statusOwner=owner;
  try{const result=await api('status');if(currentUser?.id!==owner)return;enabled=result.enabled;if(result.hours)hours=result.hours;
   const perm=await plugin().checkPermissions();
   if(enabled&&perm.receive!=='granted'){await api('disable');enabled=false;}
   else if(enabled){await listeners();const token=await register();if(currentUser?.id===owner)await api('register',{token,platform:window.Capacitor.getPlatform()});}
  }catch{statusOwner=null;enabled=false;}
  paint();
 }
 async function listeners(){
  if(ready||!plugin())return;
  await plugin().addListener('pushNotificationActionPerformed',event=>{
   if(event.notification?.data?.screen!=='challenge')return;
   pendingOpen=event.notification?.data?.target==='whatsapp'?'whatsapp':'app';void sync();
  });
  ready=true;
 }
 async function register(){
  const p=plugin();
  return new Promise(async(resolve,reject)=>{
   let success,error;const timer=setTimeout(()=>finish(new Error('Activation trop longue. Réessaie.')),20000);
   async function finish(problem,value){clearTimeout(timer);await success?.remove();await error?.remove();problem?reject(problem):resolve(value);}
   try{
    success=await p.addListener('registration',token=>void finish(null,token.value));
    error=await p.addListener('registrationError',()=>void finish(new Error('Le téléphone ne peut pas activer les notifications pour le moment.')));
    await p.register();
   }catch(e){void finish(e);}
  });
 }
 async function toggle(){
  if(busy||!eligible()||!plugin())return;
  busy=true;paint();const owner=currentUser.id;
  try{
   if(enabled){await api('disable');enabled=false;await plugin().unregister();}
   else{
    let perm=await plugin().checkPermissions();
    if(perm.receive==='prompt'||perm.receive==='prompt-with-rationale')perm=await plugin().requestPermissions();
    if(perm.receive!=='granted')throw new Error('Autorise les notifications Holistica dans les réglages de ton téléphone.');
    await listeners();
    if(window.Capacitor.getPlatform()==='android')await plugin().createChannel({id:'holistica-challenges',name:'Défis Immersion',description:'Ton rappel du défi de la semaine',importance:4});
    const token=await register();
    if(currentUser?.id!==owner)throw new Error('Le compte a changé. Recommence depuis ton profil.');
    await api('register',{token,platform:window.Capacitor.getPlatform()});enabled=true;
   }
   toast(enabled?'💜 Ton rappel est activé.':'Ton rappel est désactivé.');
  }catch(e){toast(e.message||'Activation impossible pour le moment.');}
  finally{busy=false;paint();}
 }
 window.hcPushBeforeSignOut=async()=>{
  if(!native())return;
  // A server-side check catches consent even after the app is reopened.
  const result=await api('status');
  if(result.enabled)await api('disable');
  enabled=false;statusOwner=null;
  if(plugin())await plugin().unregister().catch(()=>{}); // The server has already disabled delivery.
 };
 window.hcPushSync=sync;
 function mount(){return; // Legacy Immersion reminder controls removed from the app.

  const anchor=document.getElementById('profileChallenge');if(!anchor||document.getElementById('holistica-push-card'))return;
  const card=document.createElement('section');card.id='holistica-push-card';card.hidden=true;card.className='diet-info-card';card.style.cssText='margin:20px 0;padding:22px;border:1px solid #ded3f1;border-radius:22px;background:linear-gradient(135deg,#f6f1fc,#fff5ed)';
  card.innerHTML='<h3 style="margin:0 0 10px;color:#7052a0;font-size:19px">💜 Mes rappels Immersion</h3><p style="line-height:1.6;margin:0 0 16px"><span data-reminder-hours>Lundi à 8 h : ton défi. Vendredi à 18 h : partage dans le groupe WhatsApp. Heure de Paris.</span><br><small>Uniquement pendant les semaines de défi.</small></p><button class="btn-ob purple" type="button">Activer les rappels</button><p role="status" aria-live="polite" style="font-size:12px;line-height:1.5;margin:12px 0 0"></p>';
  card.querySelector('button').addEventListener('click',toggle);anchor.after(card);
  void listeners();void sync();
  const profile=document.getElementById('profil');new MutationObserver(()=>{if(profile.classList.contains('active'))void sync();}).observe(profile,{attributes:true,attributeFilter:['class']});
  sb.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT'){enabled=false;statusOwner=null;paint();}});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){statusOwner=null;void sync();}});
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();
