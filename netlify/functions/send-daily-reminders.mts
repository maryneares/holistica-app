// Rappel quotidien Holistica (20/12/2026).
// Toutes les heures : envoie une notification aux abonnées dont c'est l'heure de rappel
// (dans leur fuseau horaire), une seule fois par jour. Message personnalisé :
// jour en cours des « 7 jours pour bien démarrer », sinon phase du cycle, sinon saison et dosha.
// Pas d'envoi si l'abonnement n'est plus actif, ni le soir si elle a déjà fait son moment.
// Variables : SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT.
import webpush from 'web-push';
import { createClient } from '@supabase/supabase-js';

const env = (n: string) => Netlify.env.get(n);

const DAYS = [
  'Ta routine du matin t’attend : 7 minutes pour te réveiller en douceur.',
  'Prends une minute pour ton point bien-être : l’app s’adapte à ton énergie.',
  'Ta première séance t’attend, courte et à ton niveau.',
  'Aujourd’hui, un plat simple de ton plan, choisi selon ton dosha.',
  'Ta routine du soir t’attend pour relâcher les tensions.',
  'Découvre ton soin naturel, cheveux ou visage.',
  'Dernière marche : ta séance de fin de semaine.'
];
const PHASES: Record<string, string> = {
  regles: 'Tu es en phase de règles : une séance douce ou une pause guidée te fera du bien aujourd’hui.',
  folliculaire: 'Ton énergie remonte après tes règles : c’est le bon moment pour une séance un peu plus tonique.',
  ovulatoire: 'Tu es au pic de ton énergie : profite-en pour bouger, ta séance du jour t’attend.',
  luteale: 'Phase avant les règles : ralentis un peu, une routine du soir t’aidera à mieux dormir.'
};
const SEASONS = [
  'En hiver, l’Ayurveda conseille de garder le corps au chaud : une routine du matin et un repas chaud.',
  'Au printemps, on allège : bouge un peu plus et choisis une recette légère de ton plan.',
  'En été, on rafraîchit : une séance douce le matin et des repas frais.',
  'En automne, on s’ancre : un rythme régulier, une routine du soir et des plats réconfortants.'
];

function localParts(tz: string, now: Date) {
  const f = new Intl.DateTimeFormat('fr-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' });
  const p = Object.fromEntries(f.formatToParts(now).map(x => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) };
}
function safeTz(tz: string) { try { new Intl.DateTimeFormat('fr', { timeZone: tz }); return tz; } catch { return 'Europe/Paris'; } }
function season(date: string) { const m = Number(date.slice(5, 7)); return [12, 1, 2].includes(m) ? 0 : [3, 4, 5].includes(m) ? 1 : [6, 7, 8].includes(m) ? 2 : 3; }
function phase(p: any, date: string) {
  if (!p.has_period || p.menopause || !p.last_period_start) return null;
  const len = Math.min(45, Math.max(21, Number(p.cycle_length) || 28));
  const diff = Math.floor((Date.parse(date + 'T12:00:00Z') - Date.parse(p.last_period_start + 'T12:00:00Z')) / 86400000);
  if (!Number.isFinite(diff) || diff < 0) return null;
  const d = (diff % len) + 1;
  if (d <= 5) return 'regles';
  if (d < len - 16) return 'folliculaire';
  if (d <= len - 12) return 'ovulatoire';
  return 'luteale';
}
function starterDay(rs: any, date: string) {
  const s = rs?._starter7;
  const recent = (rs?._dayLog?.events || []).filter((e: any) => ['session', 'morning', 'evening', 'meal_prepared', 'hair', 'face'].includes(e.type)).length;
  if (s?.hidden || s?.finishedOn) return null;
  if (!s && recent >= 10) return null;
  const done = s?.done || {};
  if (Object.values(done).includes(date)) return 0; // déjà fait aujourd'hui
  for (let i = 1; i <= 7; i++) if (!done[i]) return i;
  return null;
}
function message(p: any, date: string, hour: number) {
  const name = String(p.name || '').trim().split(/\s+/)[0];
  const rs = p.routine_state || {};
  const day = starterDay(rs, date);
  const activeToday = (rs._dayLog?.events || []).some((e: any) => e.date === date);
  if (day === 0 || (hour >= 17 && activeToday)) return null;
  if (day) { const t = DAYS[day - 1]; return { title: `Jour ${day} de tes 7 jours 🌿`, body: name ? `${name}, ${t.charAt(0).toLowerCase()}${t.slice(1)}` : t, tag: 'holistica-starter' }; }
  const ph = phase(p, date);
  const body = ph ? PHASES[ph] : SEASONS[season(date)];
  return { title: name ? `Ton moment du jour, ${name} 💜` : 'Ton moment du jour 💜', body, tag: 'holistica-rappel' };
}

export default async () => {
  const pub = env('VAPID_PUBLIC_KEY'), priv = env('VAPID_PRIVATE_KEY');
  if (!pub || !priv) return new Response(JSON.stringify({ error: 'VAPID manquant' }), { status: 500 });
  webpush.setVapidDetails(env('VAPID_SUBJECT') || 'mailto:info@maryneares.fr', pub, priv);
  const db = createClient(env('SUPABASE_URL')!, env('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false, autoRefreshToken: false } });
  const now = new Date();
  const { data: rows, error } = await db.from('holistica_daily_reminders').select('id,user_id,subscription,reminder_hour,tz,last_sent_on').eq('enabled', true);
  if (error) return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  const due = (rows || []).map(r => ({ r, l: localParts(safeTz(r.tz), now) })).filter(({ r, l }) => l.hour === r.reminder_hour && r.last_sent_on !== l.date);
  if (!due.length) return new Response(JSON.stringify({ sent: 0 }));
  const ids = [...new Set(due.map(x => x.r.user_id))];
  const { data: profiles } = await db.from('profiles').select('id,name,subscription_status,has_period,menopause,last_period_start,cycle_length,routine_state').in('id', ids);
  const byId = new Map((profiles || []).map(p => [p.id, p]));
  let sent = 0, skipped = 0, removed = 0;
  for (const { r, l } of due) {
    const p = byId.get(r.user_id);
    if (!p || !['active', 'trialing'].includes(p.subscription_status)) { skipped++; continue; }
    const msg = message(p, l.date, l.hour);
    // On marque le jour comme traité même sans envoi, pour ne pas réessayer toute la journée.
    await db.from('holistica_daily_reminders').update({ last_sent_on: l.date }).eq('id', r.id);
    if (!msg) { skipped++; continue; }
    try {
      await webpush.sendNotification(r.subscription, JSON.stringify({ ...msg, url: '/index.html?rappel=1' }), { TTL: 6 * 3600, urgency: 'normal' });
      sent++;
    } catch (e: any) {
      if (e?.statusCode === 404 || e?.statusCode === 410) { await db.from('holistica_daily_reminders').update({ enabled: false }).eq('id', r.id); removed++; }
      else console.warn('Rappel non envoyé', r.id, e?.statusCode || e?.message);
    }
  }
  return new Response(JSON.stringify({ sent, skipped, removed }), { headers: { 'Content-Type': 'application/json' } });
};

export const config = { schedule: '0 * * * *' };
