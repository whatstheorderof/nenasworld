// Nena's letters. Through the week she notes the things that mattered; at the end of it she writes to you about them.
// Her first letter comes after her first full day, so a new visitor doesn't wait a week to hear from her.
// (Her real mind could write these in its own words later; this one is built from what actually happened.)
import { ACTIONS, CATS, SPECIES, WEATHER_WORDS } from './data.js';
import { voice } from './voice.js';

const DULL = new Set(['sleep', 'wander', 'rest', 'idle', 'walk', 'pay_home', 'save_up', 'read_mail', 'greet_visitors', 'drink_cocoa', 'eat', 'buy_cookie', 'ice_lolly']);
const MAX_NOTES = 40, KEEP = 12;
const inMuseum = s => Object.values(s.museum || {}).reduce((t, a) => t + a.length, 0);
const pickFrom = (list, seed) => list[Math.abs(Math.floor(seed)) % list.length];

// a fresh page for the week
export function newWeek(s, day) {
  return { start: day, notes: [], n: {}, wx: {}, coins: s.coins || 0, museum: inMuseum(s), stamps: (s.stamps || []).length };
}

// called after each thing she does: note it, and write the letter when the week is up
export function noteForLetter(s, action, r, w) {
  const day = w.day ?? 0;
  const k = s.wk ||= newWeek(s, day);
  k.n[action] = (k.n[action] || 0) + 1;
  if (w.weather) k.wx[w.weather] = (k.wx[w.weather] || 0) + 1;
  const text = r?.text?.split('. ')[0].split(/[:;]/)[0].trim();   // the first clause is enough for a letter
  if (text && (r.remember || (r.lift || 0) >= 0.3 || /stamp|rare|never|first|museum|donat/.test(r.text))) {
    k.notes.push({ day, text, lift: r.lift || 0, remember: r.remember || '' }); if (k.notes.length > MAX_NOTES) k.notes.shift(); }
  const first = !(s.letters && s.letters.length);
  if (day >= k.start + (first ? 1 : 7)) {
    (s.letters ||= []).push(writeLetter(s, k, day, first)); if (s.letters.length > KEEP) s.letters.shift();
    s.wk = newWeek(s, day);
    return true;
  }
  return false;
}

function list(parts) {   // 'caught a trout, caught a ray, flew' reads better as 'caught a trout and a ray, and flew'
  const and = xs => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
  const groups = [];
  for (const p of parts) { const v = p.split(' ')[0], g = groups.find(x => x.v === v); if (g) g.rest.push(p.slice(v.length + 1)); else groups.push({ v, first: p, rest: [] }); }
  const phrases = groups.map(g => (g.rest.length ? `${g.v} ${and([g.first.slice(g.v.length + 1), ...g.rest])}` : g.first));
  return phrases.length < 2 ? phrases.join('') : `${phrases.slice(0, -1).join(', ')}${phrases.length > 2 || groups.some(g => g.rest.length) ? ',' : ''} and ${phrases[phrases.length - 1]}`;
}
const firstBits = t => { const ss = t.split(/(?<=[.!?])\s+/); return ss[0].length < 70 && ss[1] && ss[1].length < 45 ? `${ss[0]} ${ss[1]}` : ss[0]; };

export function writeLetter(s, k, day, first) {
  const seed = (s.letters || []).length;   // each letter a different opening and P.S.
  const notes = [...k.notes].sort((a, b) => (b.remember ? 1 : 0) - (a.remember ? 1 : 0) || b.lift - a.lift);
  const seen = new Set(), best = [];
  for (const n of notes) { const t = n.text.replace(/\s*\(.*?\)\s*/g, ' ').replace(/ for the first time$/, '').trim(); if (t.length < 70 && !seen.has(t) && best.length < 3) { seen.add(t); best.push(t); } }
  const busy = Object.entries(k.n).filter(([a]) => !DULL.has(a) && ACTIONS[a]).sort((a, b) => b[1] - a[1])[0];
  const memory = notes.find(n => n.remember)?.remember;
  const wx = Object.entries(k.wx).sort((a, b) => b[1] - a[1])[0]?.[0];
  const gave = inMuseum(s) - k.museum, stamps = (s.stamps || []).length - k.stamps, coins = (s.coins || 0) - k.coins;
  const total = Object.keys(SPECIES).length;

  const lines = [];
  if (first) lines.push('Hello! This is my first letter from the island. I wanted you to know how my first day went.');
  else lines.push(pickFrom(['Another week on the island is done, so I am writing to tell you about it.', 'It is the end of the week, and I saved some things up to tell you.', 'Here is my week. I wrote it all down so I would not forget.'], seed));
  if (best.length) lines.push(`${first ? 'Today' : 'This week'} I ${list(best)}.`);
  if (busy && busy[1] > 1) lines.push(`I spent a lot of time ${ACTIONS[busy[0]].label}${busy[1] > 3 && busy[1] <= 12 ? ` (${busy[1]} times!)` : ''}.`);
  if (memory) lines.push(`The bit I keep thinking about: ${firstBits(memory).replace(/[.!]*$/, '').replace(/: /g, ', ')}.`);
  if (gave > 0) lines.push(`I gave the museum ${gave === 1 ? 'one new thing' : `${gave} new things`}. It has ${inMuseum(s)} of ${total} now.`);
  if (stamps > 0) lines.push(stamps === 1 ? 'I earned a new stamp for my book.' : `I earned ${stamps} new stamps for my book.`);
  if (coins > 5000) lines.push('My coin jar is a LOT heavier.'); else if (coins > 150) lines.push(`My coin jar is ${coins} coins heavier.`); else if (coins < -150) lines.push('I spent quite a lot of coins. It was worth it.');
  if (wx && WEATHER_WORDS[wx]) lines.push(`The weather was mostly ${WEATHER_WORDS[wx]}.`);
  // what she wants next: the part of the museum with the most gaps, or the open sea
  const gaps = Object.keys(CATS).map(cat => [cat, Object.keys(SPECIES).filter(x => SPECIES[x].cat === cat && !(s.museum?.[cat] || []).includes(x)).length]).sort((a, b) => b[1] - a[1])[0];
  lines.push(gaps && gaps[1] ? `${first ? 'Tomorrow' : 'Next week'} I want to find more ${CATS[gaps[0]].toLowerCase()} for the museum.` : `${first ? 'Tomorrow' : 'Next week'} I want to see what the sea brings me.`);
  if (first) lines.push('I will write again at the end of the week.');
  const ps = pickFrom(['The snow by the igloo is still the packing kind.', 'The balloon says hello. (It does not, but it looks like it would.)', 'I counted the lamps on the square. I lost count.', 'If you visit, the cocoa is on me.', 'I think the clock tower is a minute slow. I like it that way.'], seed);
  const body = lines.map(l => voice(l)).join(' ');
  return { day, week: first ? 0 : Math.max(1, Math.round(day / 7)), title: first ? 'My first letter' : `Week ${Math.max(1, Math.round(day / 7))}`, text: `Dear friend,\n\n${body}\n\nLove,\nNena\n\nP.S. ${ps}` };
}
