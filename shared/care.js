// Looking after Nena. She runs her own life, but there are things she'd like from you: now and then she calls for
// something (a snack, a game, a cuddle, a wash, tucking in), she gets grubby, and if she's left grubby for too long
// she can come down with the sniffles. Answer her and the bond between you grows; leave her calls and it slips a
// little. She never dies, never leaves, and always gets better in the end, with or without you.
// Pure logic: the same code runs on her mind server and in the browser.
const HOUR = 3600e3, MIN = 60e3;
const pick = a => a[Math.floor(Math.random() * a.length)];
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = v => Math.max(0, Math.min(1, v));

export const BONDS = [
  { at: 0, name: 'Just met' }, { at: 15, name: 'Friends' }, { at: 60, name: 'Good friends' },
  { at: 160, name: 'Close friends' }, { at: 350, name: 'Best friends' }, { at: 700, name: 'Family' },
];
export const bondLevel = p => BONDS.reduce((l, b, i) => (p >= b.at ? i : l), 0);
export const FOODS = {
  fish: { name: 'Fish', fill: 0.24 }, cookie: { name: 'Cookie', fill: 0.12 }, berries: { name: 'Berries', fill: 0.14 },
  soup: { name: 'Hot soup', fill: 0.2 }, sprout: { name: 'Sprouts', fill: 0.16 },
};
const FAVES = ['fish', 'cookie', 'berries', 'soup'];
export const faveOn = day => FAVES[(day * 7 + 3) % FAVES.length];   // what she fancies changes every day (never sprouts)
export const WANTS = {
  snack: { do: 'feed', label: 'a snack', says: ['Is there anything to eat?', 'My tummy made a noise.', 'I could manage a snack.'] },
  play: { do: 'play', label: 'a game', says: ['Do you want to play something?', 'I am bored. Play with me?', 'Game? Game. Please.'] },
  cuddle: { do: 'pet', label: 'a cuddle', says: ['Can I have a cuddle?', 'Could you sit with me a bit?', 'I would like a cuddle, please.'] },
  wash: { do: 'wash', label: 'a wash', says: ['I am all sticky.', 'I think I need a wash.', 'There is mud in my feathers.'] },
  tuck: { do: 'tuck', label: 'tucking in', says: ['(she has kicked her blanket off)'] },
  medicine: { do: 'medicine', label: 'medicine', says: ['Achoo. I do not feel right.', 'My head is full of fog.', 'I feel a bit poorly.'] },
};
const LETTERS = [null,
  ['We are friends', 'I have decided that we are friends. I hope that is all right with you. I do not decide it about everyone.\n\nThere is a new game in our Care menu. I have been practising.'],
  ['Good friends', 'You come when I call. I noticed that. I put something out on the island for you, so you can find your way back.'],
  ['A secret', 'I am going to tell you a secret, because we are close friends now. When nobody is looking I practise flying. It is mostly falling. Do not tell Pip.'],
  ['My best friend', 'I wrote a list of my best friends and it only had one name on it. I underlined it twice.'],
  ['Family', 'I looked up the word family in the library. It said: the ones you come home to. So that is you.\n\nThank you for looking after me.'],
];

export class Care {
  constructor(life) {
    this.life = life;
    const c = life.s.care || {};
    life.s.care = { bond: 0, tidy: 0.85, ill: 0, want: null, nextWant: 0, wants: 0, answered: 0, missed: 0, n: {}, streak: 0, streakDay: 0, lostDay: 0, lost: 0, tuckedDay: 0, petAt: [], ...c };
    if (life.s.care.want && !Object.hasOwn(WANTS, life.s.care.want.kind)) life.s.care.want = null;   // an odd save
  }
  get c() { return this.life.s.care; }
  get level() { return bondLevel(this.c.bond); }
  // what she's doing decides what can be done for her just now
  status(w) {
    const a = w.activity, doing = a?.phase === 'doing';
    if (doing && ['voyage', 'sail'].includes(a.anim)) return 'away';
    if (doing && a.action === 'sleep') return 'asleep';
    return 'here';
  }

  wantsYou(w) { const c = this.c, n = this.life.s.n; return !!c.ill || (!!c.want && c.want.kind !== 'tuck' && w.clock() - c.want.at < 6 * MIN) || (!!c.lastGain && w.clock() - c.lastGain < 3 * MIN) || Object.values(n).reduce((a, b) => a + b, 0) < 8; }

  // called from the world's tick
  tick(w, dt) {
    const c = this.c, t = w.clock(), st = this.status(w), busy = w.activity?.phase === 'doing' ? w.activity.anim : '';
    c.tidy = clamp(c.tidy - dt / (20 * 3600) * (['dig', 'jump', 'flap'].includes(busy) ? 1.6 : ['swim', 'dive'].includes(busy) ? -6 : 1));   // about a day and a half to get properly grubby; a swim helps
    if (c.ill) { if (t - c.ill > 9 * HOUR) { c.ill = 0; c.tidy = Math.max(c.tidy, 0.5); if (c.want?.kind === 'medicine') c.want = null; } }   // slept it off
    else if (c.tidy < 0.18 && Math.random() < dt / (6 * 3600)) { c.ill = t; c.want = null; c.nextWant = 0; }
    if (!c.nextWant) c.nextWant = t + rand(2, 5) * MIN;
    if (c.want) {
      if (st === 'away') { c.want.until += dt * 1000; }   // no fair expecting you to reach her out there
      if (c.want.kind === 'tuck' ? st !== 'asleep' : st === 'asleep' && c.want.kind !== 'medicine' && c.want.kind !== 'cuddle') this.#clear(t);   // morning came, or she nodded off: no harm done
      else if (t > c.want.until) { this.#clear(t); c.missed++; this.#lose(w, 1); w.bump(-0.12); }
      return;
    }
    if (t < c.nextWant || st === 'away') return;
    const kind = c.ill ? 'medicine' : st === 'asleep' ? (c.tuckedDay !== w.day && w.isNight ? 'tuck' : null) : c.tidy < 0.42 ? 'wash' : w.needs.fullness < 0.62 && Math.random() < 0.7 ? 'snack' : pick(['play', 'cuddle', 'snack']);
    if (!kind) { c.nextWant = t + 5 * MIN; return; }
    if (kind === 'snack' && w.needs.fullness > 0.9) { c.nextWant = t + 2 * MIN; return; }
    c.wants++; c.want = { id: c.wants, kind, at: t, until: t + (kind === 'medicine' || kind === 'tuck' ? 9 * HOUR : 20 * MIN), say: pick(WANTS[kind].says) };
  }
  #clear(t) { this.c.want = null; this.c.nextWant = t + rand(12, 30) * MIN; }
  #lose(w, n) {   // at most two a day, and never down past the level you've reached
    const c = this.c; if (c.lostDay !== w.day) { c.lostDay = w.day; c.lost = 0; }
    if (c.lost >= 2) return; c.lost += n; c.bond = Math.max(BONDS[this.level].at, c.bond - n);
  }
  // you've just come back after a while: she has something to say soon, rather than in half an hour
  welcome(w, awayMs) { const c = this.c; if (awayMs < 15 * MIN) return; if (c.want && !['medicine', 'tuck'].includes(c.want.kind)) c.want = null; if (!c.want) c.nextWant = w.clock() + 9000; }

  // you do something for her. Returns { ok, say, feel, fx, bond, up }
  act(what, arg, w) {
    const c = this.c, n = w.needs, t = w.clock(), st = this.status(w), no = (say, feel = 'curious') => ({ ok: false, do: what, say, feel });
    if (st === 'away') return no('She is away on a trip. You can look after her when she is back.', null);
    if (st === 'asleep' && ['feed', 'play', 'wash'].includes(what)) return no('Shh. She is fast asleep.', null);
    let r = null, gain = 1;
    if (what === 'feed') {
      const f = FOODS[arg]; if (!Object.hasOwn(FOODS, String(arg)) || !f) return no('She looks for the snack.');
      if (n.fullness > 0.96 && c.want?.kind !== 'snack') return no(pick(['I am full. Look how round I am.', 'No more. I will roll away.']), 'content');
      n.fullness = clamp(n.fullness + f.fill);
      if (arg === 'sprout') { n.joy = clamp(n.joy - 0.05); c.tidy = clamp(c.tidy + 0.03); r = { say: pick(['Sprouts. You did this on purpose.', 'It tastes green.']), feel: 'cross', fx: 'food' }; gain = 0; }
      else if (arg === faveOn(w.day)) { n.joy = clamp(n.joy + 0.15); gain = 2; r = { say: pick(['That is exactly what I wanted!', 'My favourite! How did you know?']), feel: 'delighted', fx: 'food' }; }
      else { n.joy = clamp(n.joy + 0.05); r = { say: pick(['Mmm. Thank you.', 'That was good.', 'Crumbs. Good crumbs.']), feel: 'happy', fx: 'food' }; }
      if (arg !== 'fish') c.tidy = clamp(c.tidy - 0.04);
    } else if (what === 'pet') {
      c.petAt = c.petAt.filter(x => t - x < 40000); c.petAt.push(t);
      if (st === 'asleep') return { ok: true, do: what, say: '(she smiles in her sleep)', feel: null, fx: 'heart', bond: 0 };
      if (c.petAt.length > 6) return no(pick(['Hee! That tickles! Stop!', 'My feathers are all backwards now.']), 'delighted');
      n.calm = clamp(n.calm + 0.06); n.joy = clamp(n.joy + 0.04); gain = c.petAt.length === 1 ? 1 : 0;
      r = { say: pick(['That is nice.', 'A bit to the left. Yes.', 'You have warm hands.']), feel: 'love', fx: 'heart' };
    } else if (what === 'play') {
      if (c.ill) return no('I am too poorly to play.', 'sad');
      if (n.energy < 0.12) return no('I am too sleepy to play.', 'sleepy');
      const won = arg === 'won';
      n.joy = clamp(n.joy + (won ? 0.25 : 0.15)); n.wonder = clamp(n.wonder + 0.08); n.energy = clamp(n.energy - 0.04); gain = won ? 3 : 1;
      r = won ? { say: pick(['You are good at this!', 'Again! Again!']), feel: 'delighted', fx: 'star' } : { say: pick(['Ha! I win. Again?', 'That was fun anyway.']), feel: 'happy', fx: 'star' };
    } else if (what === 'wash') {
      if (c.tidy > 0.93) return no('I am already squeaky clean.', 'content');
      gain = c.tidy < 0.5 ? 2 : 1; c.tidy = 1; n.calm = clamp(n.calm + 0.05);
      r = { say: pick(['Bubbles!', 'I am so shiny now.', 'You missed a bit. No, you did not.']), feel: 'delighted', fx: 'bubble' };
    } else if (what === 'tuck') {
      if (st !== 'asleep') return no(w.isNight ? 'Not yet. Nearly.' : 'It is not bedtime!');
      if (c.tuckedDay === w.day) return no('She is already snug.', null);
      c.tuckedDay = w.day; n.calm = clamp(n.calm + 0.2); n.energy = clamp(n.energy + 0.1); gain = 2;
      r = { say: '(she snuggles down under the blanket)', feel: null, fx: 'moon' };
    } else if (what === 'medicine') {
      if (!c.ill) return no('Bleh! I am not even poorly.', 'cross');
      c.ill = 0; c.tidy = Math.max(c.tidy, 0.45); gain = 3; r = { say: 'It tastes of socks. But I feel better.', feel: 'happy', fx: 'heart' };
    } else return no('She tilts her head.');

    c.n[what] = (c.n[what] || 0) + 1;
    const wanted = c.want && WANTS[c.want.kind].do === what;
    if (wanted) { gain += 3; c.answered++; this.#clear(t); w.bump(0.3); } else w.bump(0.08);
    const near = c.lastGain && t - c.lastGain < 20000 && !wanted; if (near) gain = Math.min(gain, what === 'play' ? 3 : 0);   // tapping over and over doesn't count
    if (gain > 0 && c.streakDay !== w.day) { c.streak = c.streakDay && w.day - c.streakDay <= 3 ? c.streak + 1 : 1; c.streakDay = w.day; gain += Math.min(3, c.streak - 1); }   // first care of the day; a real day is two of hers, so a few days' grace
    if (c.gainDay !== w.day) { c.gainDay = w.day; c.gained = 0; }
    gain = Math.max(0, Math.min(gain, 30 - c.gained)); c.gained += gain;   // friendship takes time: only so much in one of her days
    const was = this.level; if (gain > 0) { c.bond += gain; c.lastGain = t; }
    const up = this.level > was ? this.#levelUp(w) : null;
    this.life.s.version++;
    return { ok: true, do: what, ...r, bond: gain, wanted: !!wanted, up };
  }
  #levelUp(w) {
    const L = this.level, s = this.life.s, l = LETTERS[L];
    if (l) { (s.letters ||= []).push({ day: w.day, k: L, title: l[0], text: `Dear friend,\n\n${l[1]}\n\nLove,\nNena` }); if (s.letters.length > 12) s.letters.shift(); }
    if (L === 2) { const at = this.life.freeSpot(); if (at) this.life.place('flowers', at, w.day, 'pink'); }
    s.coins += L * 100;
    return { level: L, name: BONDS[L].name };
  }
  view(w) {
    const c = this.c, L = this.level;
    return { bond: Math.round(c.bond), level: L, name: BONDS[L].name, next: BONDS[L + 1]?.at ?? null, from: BONDS[L].at, tidy: Math.round(c.tidy * 100) / 100, ill: !!c.ill,
      want: c.want ? { id: c.want.id, kind: c.want.kind, say: c.want.say } : null, streak: c.streak, status: this.status(w), tucked: c.tuckedDay === w.day };
  }
}
