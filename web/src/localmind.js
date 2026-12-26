// A stand-in mind that runs in the visitor's browser when Nena's real mind server
// cannot be reached. Same world rules and the same scripted chooser; state is kept
// in this browser only, so every visitor gets their own copy and nobody shares her.
import { World } from '../../mind/src/world.js';
import { Life } from '../../shared/life.js';
import { chooseFallback } from '../../shared/choose.js';
import { scriptedReply } from '../../shared/chat.js';
import { WorldLog } from '../../shared/worldlog.js';
import { guidanceFrom, paced } from '../../shared/guidance.js';
import { voice } from '../../shared/voice.js';

const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

export function startLocalMind(onFeed, onChat = () => {}) {
  const life = new Life({ load: () => load('nena-life', null), save: v => { if (!catching) save('nena-life', v); } });
  const saved = load('nena-world', null), world = new World(saved, 43200, life);   // a 12-hour day
  const log = new WorldLog({ load: () => load('nena-worldlog', null), save: v => save('nena-worldlog', v) });   // the world diary
  const recent = [], feed = load('nena-feed', []), chat = load('nena-chat', []);
  const addChat = item => { item = { id: Math.random().toString(36).slice(2, 9), at: Date.now(), day: world.day, hour: world.hour, ...item }; chat.push(item); if (chat.length > 120) chat.shift(); save('nena-chat', chat); log.chat(item, world.view()); onChat(item); };
  let guide = null, guideAt = 0;
  let thought = 'just woke up.', say = null, sayUntil = 0, nextThink = 0, last = Date.now();
  let clock = () => Date.now(), catching = false;   // wound forward while catching up
  world.clock = () => clock();
  const push = item => { feed.push(item); if (feed.length > 80) feed.shift(); log.feed(item, world.view()); if (!catching) onFeed(item); };

  // She lives on whether you're watching or not. When you come back (or the tab wakes up), the time she had to herself is
  // played through quickly, with the same rules and choices, so there are things in her diary, her museum and her letters.
  function catchUp(from) {
    const end = Date.now(), DAY = 43200e3, before = { letter: life.s.letters?.at(-1)?.day || 0, museum: life.museumCount(), stamps: life.s.stamps.length };
    let t = Math.max(from, end - 14 * DAY); const budget = performance.now() + 1500; let best = null;
    catching = (seen => { if (seen.lift > (best?.lift || 0.2)) best = seen; }); clock = () => t; nextThink = 0;
    try { while (t < end && performance.now() < budget) { t = Math.min(end, t + 1000); world.tick(1); beatOnce(); } }
    catch (e) { console.warn('[catch-up]', e); }
    catching = false; clock = () => Date.now(); last = Date.now(); nextThink = Math.min(nextThink, last + 5000); sayUntil = 0; for (const n of world.npcs) n.hold = 0;
    life.care.welcome(world, end - from);
    life.save(); save('nena-world', world.snapshot()); save('nena-feed', feed); log.flush();
    return { hours: (end - from) / 3600e3, days: Math.round((end - from) / DAY), letter: (life.s.letters?.at(-1)?.day || 0) > before.letter, found: life.museumCount() - before.museum, stamps: life.s.stamps.length - before.stamps, best: best?.label || '' };
  }
  const tick = setInterval(() => { const t = Date.now(); if (t - last > 3000) { catchUp(last); return; } world.tick(Math.min(0.25, (t - last) / 1000)); last = t; }, 50);
  const beat = setInterval(() => beatOnce(), 1000);
  function beatOnce() {
    log.sample(world.view(), world.activity?.place);
    while (world.finished.length) {
      const a = world.finished.shift(), r = life.finish(a.action, a, world);
      if (!r) continue;
      life.save(); if (r.lift) world.bump(r.lift); if (r.say) { say = voice(r.say); sayUntil = Date.now() + 9000; }
      catching && catching({ lift: r.lift || 0, label: r.text });
      push({ at: clock(), day: world.day, hour: world.hour, action: a.action, label: r.text, reason: '', source: 'world', result: true, lift: r.lift || 0 });
    }
    if (world.activity || clock() < nextThink) return;
    if (!guide || Date.now() - guideAt > 60000) { guide = guidanceFrom(load('nena-world-feedback', {})); guideAt = Date.now(); }   // feedback left on the world diary in this browser
    const c = chooseFallback(world.options(0), world.needs, recent, [], guide);
    if (!world.start(c.action, c.detail)) { nextThink = clock() + 3000; return; }
    recent.push(c.action); if (recent.length > 8) recent.shift();
    thought = voice(c.reason); if (c.say) { say = voice(c.say); sayUntil = Date.now() + 9000; }
    push({ at: clock(), day: world.day, hour: world.hour, action: c.action, label: world.activity.label, detail: c.detail || null, reason: c.reason, source: 'stand-in' });
    nextThink = clock() + paced(world.mood().heartbeat, guide) * 1000;
  }
  const keep = setInterval(() => { save('nena-world', world.snapshot()); save('nena-feed', feed); log.flush(); }, 10000);

  function talk(name, text) {
    addChat({ kind: 'visitor', name, text });
    setTimeout(() => {
      const a = world.activity, asleep = a?.action === 'sleep' && a.phase === 'doing';
      const reply = scriptedReply(text, name, { doing: a ? a.label : 'thinking', mood: world.mood().label, weather: world.weather, night: world.isNight, known: chat.filter(c => c.name === name).length - 1, asleep });
      addChat({ kind: 'nena', text: reply, to: [name] }); if (!asleep) { sayText = reply; sayUntil2 = Date.now() + 9000; const st = life.chatted(name, world.day); if (st.length) life.save(); }
    }, 1500 + Math.random() * 2000);
  }
  let sayText = null, sayUntil2 = 0;
  const care = (what, arg) => { const r = life.care.act(what, arg, world); life.save(); if (r.up) push({ at: Date.now(), day: world.day, hour: world.hour, action: 'care', label: `felt closer to you: ${r.up.name.toLowerCase()}`, reason: '', source: 'world', result: true, lift: 0.5 }); return r; };
  const away = saved?.savedAt && Date.now() - saved.savedAt > 60000 ? catchUp(saved.savedAt) : null;
  return {
    feed, chat, say: talk, away, care,
    now: () => ({ name: 'Nena', ...world.view(), thought, say: Date.now() < sayUntil2 ? sayText : Date.now() < sayUntil ? say : null, mail: 0, mind: { source: 'stand-in', model: null, local: true } }),
    life: () => ({ ...life.summary(), decorList: life.s.decor }),
    stop: () => { clearInterval(tick); clearInterval(beat); clearInterval(keep); },
  };
}
