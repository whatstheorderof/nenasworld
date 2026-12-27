// Nena's belongings and what comes of the things she does: pockets, coins, the museum,
// what she has built and where she put it, her house, her scarves, her friendships.
// Pure logic with an injected store, so the same code runs on the server and in the browser.
import { SPECIES, MATERIAL_VALUE, RECIPES, SHOP, SCARVES, HOUSE_LOOKS, HOUSE_LOAN, GOALS, CABIN_ISLET, SEASON_FIND, SONGS, STAMPS, STAMP_PROGRESS, FLAGS, BLOOMS, HATS, CLOTHES_PRICE, SKY, SKY_RARE, GLASSES, crossBloom, catchOne, calendar, isleBugs } from './data.js';
import { noteForLetter } from './letters.js';
import { Care } from './care.js';
import { NEIGHBOURS, CAMPERS, ISLETS, SKY_ISLANDS, TRIP_ISLES, FORAGE, WORLD, K, LAYOUT_K, SQUARE, freeSpot, freeNear, blocked } from './world.js';

const pick = a => a[Math.floor(Math.random() * a.length)];
const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const an = w => (/^[aeiou]/.test(w) ? `an ${w}` : `a ${w}`);
const DEFAULT = () => ({
  coins: 0, items: {}, museum: { fish: [], bug: [], sea: [], fossil: [], art: [] }, decor: [], songs: [], stamps: [], n: {}, golden: {}, fakes: {}, cosy: 0, crops: 0, rides: 0, tune: null, hot: 'shell', blooms: [], camper: null, metCampers: [], islets: [], drawings: [], photoLog: [], dishes: [],
  look: { scarf: 0, scarves: [0], house: 0, hat: 0, hats: [0], glasses: 0, glasses_owned: [0] }, sky: [], house: { level: 1, paid: 0 },
  friends: Object.fromEntries(NEIGHBOURS.map(n => [n.name, 0])),
  turnips: { n: 0, paid: 0 }, turnipPrice: 100, shaken: 0, photos: 0, version: 0,
});

export class Life {
  constructor(store) { this.store = store; const d = DEFAULT(), l = store.load() || {}; this.s = { ...d, ...l, museum: { ...d.museum, ...l.museum }, look: { ...d.look, ...l.look } };
    const was = this.s.layout || 1;
    const grow = K / (LAYOUT_K[was] || 1);
    if (grow !== 1) for (const x of [...this.s.decor, ...(this.s.photoLog || [])]) { x.x = Math.round(x.x * grow * 10) / 10; x.z = Math.round(x.z * grow * 10) / 10; }   // the island grew: move her things out with it
    if (was < WORLD.layout) for (const x of this.s.decor) if (blocked(x.x, x.z, 0.6) || Math.hypot(x.x, x.z) < SQUARE + 0.8) { const at = freeSpot(this.s.decor); if (at) { x.x = at.x; x.z = at.z; } }   // something new was built where it stood
    this.s.layout = WORLD.layout;
    this.care = new Care(this);
  }
  // ---- saving up -----------------------------------------------------------
  owns(id) { return !!this.s.owned?.[id]; }
  goal() { return this.s.house.level < HOUSE_LOAN.length ? null : GOALS.find(g => g.again || !this.owns(g.id)) || null; }
  save() { this.s.version++; this.store.save(this.s); }

  // ---- pockets -----------------------------------------------------------
  count(k) { return this.s.items[k] || 0; }
  add(k, n = 1) { this.s.items[k] = this.count(k) + n; if (this.s.items[k] <= 0) delete this.s.items[k]; }
  food() { return this.count('fruit') + this.count('veg') + FORAGE.reduce((n, k) => n + this.count(k), 0) + Object.keys(this.s.items).filter(k => SPECIES[k]?.cat === 'fish').length; }
  sticker(name, day) { const b = (this.s.bugbook ||= {}); b[name] ||= { day, n: 0 }; b[name].n++; }   // her bug book: first day she caught each one, and how many
  has(species) { return this.s.museum[SPECIES[species].cat].includes(species); }
  newFinds() { return Object.keys(this.s.items).filter(k => SPECIES[k] && !this.has(k)); }
  museumCount() { return Object.values(this.s.museum).reduce((t, a) => t + a.length, 0); }
  // spare finds (museum already has one) plus spare materials
  spare() {
    const out = [];
    for (const [k, n] of Object.entries(this.s.items)) {
      if (SPECIES[k]) { const keep = this.has(k) ? 0 : 1; if (n > keep) out.push([k, n - keep, SPECIES[k].v]); }
      else if (k === 'shell' && n > 4) out.push([k, n - 4, MATERIAL_VALUE.shell]);
      else if (k === 'fruit' && n > 3) out.push([k, n - 3, MATERIAL_VALUE.fruit]);
      else if (k === 'weeds' && n > 2) out.push([k, n - 2, MATERIAL_VALUE.weeds]);
      else if (k === 'ore' && n > 3) out.push([k, n - 3, MATERIAL_VALUE.ore]);
      else if (MATERIAL_VALUE[k] && !['shell', 'fruit', 'weeds', 'ore', 'wood', 'stone'].includes(k) && n > 4) out.push([k, n - 4, MATERIAL_VALUE[k]]);
    }
    return out.map(([k, n, v]) => [k, n, k === this.s.hot ? v * 2 : v]);   // today's hot item sells for double
  }
  // the shop pays full price for the first two of a thing, then a quarter: it only needs so many trout
  sellable() { return Math.round(this.spare().reduce((t, [, n, v]) => t + v * (Math.min(n, 2) + Math.max(0, n - 2) * 0.25), 0)); }
  craftable() { return Object.entries(RECIPES).filter(([, need]) => Object.entries(need).every(([k, n]) => this.count(k) >= n)).map(([k]) => k); }
  decorHeld() { return Object.keys(RECIPES).filter(k => this.count(k) > 0); }
  today(action, day) { const d = this.s.daily; return d && d.day === day ? d.n[action] || 0 : 0; }
  craftsOn(day) { const c = this.s.crafted; return c && c.day === day ? c.n : 0; }   // a few builds a day, so what she puts out stays put a while
  giftable() { return this.count('gift') > 0 || this.count('fruit') > 0 || this.count('shell') > 0; }
  fruitReady(day) { return this.s.shaken !== day; }
  unownedClothes() { const l = this.s.look; return (SCARVES.length - l.scarves.length) + (HATS.length - (l.hats || [0]).length) + (GLASSES.length - (l.glasses_owned || [0]).length); }
  patches() { return this.s.decor.filter(d => d.kind === 'flowers'); }
  ripe(day) { return this.s.decor.find(d => d.kind === 'coin tree' && day - d.day >= 3) || null; }
  newDay(day) { this.s.turnipPrice = rint(45, 190); this.s.hot = pick(['shell', 'fruit', 'ore', 'clay', 'veg', 'mushroom', 'sea glass']);
    const gone = this.s.camper, last = gone?.name;
    if (gone && this.s.campDay != null && this.s.campDay >= (this.s.campSince ?? 0)) {   // a traveller she sat with leaves her a postcard
      const pc = (this.s.postcards ||= []); if (!pc.some(p => p.name === gone.name)) pc.push({ name: gone.name, kind: gone.kind, from: gone.from.split(',')[0], day }); this.add('postcard'); }
    this.s.camper = Math.random() < 0.6 ? pick(CAMPERS.filter(c => c.name !== last)) : null; if (this.s.camper) this.s.campSince = day; if (calendar(day).weekday === 0 && this.s.turnips.n) { this.s.turnips = { n: 0, paid: 0 }; } this.save(); }
  place(kind, at, day, color) { this.s.decor.push({ kind, x: at.x, z: at.z, day, ...(color ? { color } : {}) }); if (this.s.decor.length > 45) this.s.decor.shift(); }

  // ---- what comes of an action. Returns { text, say?, remember?, lift? } or null -----------
  finish(action, a, w) {
    const s = this.s, r = this.outcome(action, a, w);
    s.n[action] = (s.n[action] || 0) + 1;
    if (s.daily?.day !== w.day) s.daily = { day: w.day, n: {} }; s.daily.n[action] = (s.daily.n[action] || 0) + 1;   // today's count of each thing
    if (a.ride) s.rides++;
    const extra = this.checkStamps(w.day);
    for (const [name, v] of Object.entries(s.friends)) if (v >= 10 && !this.count(`photo of ${name}`)) { this.add(`photo of ${name}`); s.cosy++; extra.push(`${name} gave her a framed photo`); }
    const out = extra.length ? { ...(r || {}), text: [r?.text, ...extra].filter(Boolean).join('. '), lift: (r?.lift || 0) + 0.3, say: r?.say || 'a stamp!' } : r;
    for (const x of extra) noteForLetter(s, 'stamp', { text: x, lift: 0.5 }, { day: w.day });   // stamps and gifts are worth a line
    if (noteForLetter(s, action, out, w) && out) out.letter = true;   // the week is up: she has written you a letter
    return out;
  }
  // Any stamps she has just earned. Returns lines for the diary.
  checkStamps(day) {
    const s = this.s, out = []; s.stampDays ||= {};
    for (const st of STAMPS) if (!s.stamps.includes(st.id) && st.test(s)) { s.stamps.push(st.id); s.stampDays[st.id] = day; s.coins += st.coins; if (st.gold) s.golden[st.gold] = true; out.push(`earned the stamp "${st.name}" (+${st.coins} coins${st.gold ? `, and a golden ${st.gold}` : ''})`); }
    return out;
  }
  // She talked with a visitor.
  chatted(name, day) { const s = this.s; s.n.visitor_chat = (s.n.visitor_chat || 0) + 1; s.chatNames ||= []; if (!s.chatNames.includes(name)) { s.chatNames.push(name); if (s.chatNames.length > 200) s.chatNames.shift(); } return this.checkStamps(day); }
  outcome(action, a, w) {
    const r = this.outcome2(action, a, w);
    if (action === 'cook' && r?.text) { (this.s.dishes ||= []).push({ name: r.text.replace(/^(cooked|made) (the )?/, ''), day: w.day }); if (this.s.dishes.length > 30) this.s.dishes.shift(); }
    return r;
  }
  outcome2(action, a, w) {
    const s = this.s, day = w.day, season = calendar(day).season;
    const caught = (cat, where) => {
      const name = catchOne(cat, where, season, cat === 'fish' ? s.golden.rod : cat === 'bug' ? s.golden.net : false, Math.random, !!w?.isNight), first = !this.has(name) && !this.count(name);
      this.add(name); if (cat === 'bug') this.sticker(name, day);
      return { text: `caught ${an(name)}${SPECIES[name].rare ? ' (rare!)' : ''}`, say: first ? `${an(name)}! never seen one before.` : null, remember: SPECIES[name].rare ? `i caught ${an(name)}. they are very rare.` : null, lift: SPECIES[name].rare ? 0.5 : first ? 0.25 : 0.08 };
    };
    switch (action) {
      case 'go_fishing': return Math.random() < 0.8 ? caught('fish', 'river') : { text: 'caught nothing. the fish won today', lift: -0.05 };
      case 'sea_fishing': return Math.random() < 0.75 ? caught('fish', 'sea') : { text: 'something big took the bait and left', lift: -0.05 };
      case 'dive': return Math.random() < 0.85 ? caught('sea') : { text: 'dived and found only sand' };
      case 'catch_bugs': return Math.random() < 0.8 ? caught('bug') : { text: 'chased a bug. it was faster' };
      case 'beachcomb': { const n = rint(1, 3); this.add('shell', n); return { text: `picked up ${n} shell${n > 1 ? 's' : ''}` }; }
      case 'shake_tree': { s.shaken = day; if (Math.random() < 0.12) return { text: 'shook a tree and bees came out. ran', say: 'bees. bees!', lift: -0.3 };
        const n = rint(2, 4); this.add('fruit', n); if (Math.random() < 0.6) this.add('stick', rint(1, 2)); const coins = Math.random() < 0.2 ? rint(20, 80) : 0; s.coins += coins; return { text: `shook down ${n} fruit${coins ? ` and ${coins} coins` : ''}`, lift: 0.1 }; }
      case 'chop_wood': { const n = rint(2, 3); this.add('wood', n); this.add('stick'); return { text: `chopped ${n} wood` }; }
      case 'mine_rock': { const st = rint(1, 3), ore = Math.random() < 0.45 ? 1 : 0, coins = Math.random() < 0.15 ? rint(50, 200) : 0; this.add('stone', st); if (ore) this.add('ore'); s.coins += coins; if (Math.random() < 0.5) this.add('clay'); if (Math.random() < 0.04) { this.add('gold nugget'); return { text: 'chipped a gold nugget out of the rock', say: 'gold. actual gold.', remember: 'i found a gold nugget in the big rock', lift: 0.5 }; }
        return { text: `chipped off ${st} stone${ore ? ' and a lump of ore' : ''}${coins ? ` and ${coins} coins fell out` : ''}`, lift: coins ? 0.3 : 0.05 }; }
      case 'dig_fossil': { w.takeSpot(a.ref); return caught('fossil'); }
      case 'pull_weeds': { w.takeSpot(a.ref); this.add('weeds'); return { text: 'pulled up a weed' }; }
      case 'open_bottle': { w.takeSpot(a.ref); if (Math.random() < 0.5) { const c = rint(40, 160); s.coins += c; return { text: `opened a bottle from the sea: ${c} coins inside`, lift: 0.3 }; }
        if (Math.random() < 0.4) { this.add('hum seed'); return { text: 'opened a bottle from the sea. inside, a seed that hums', remember: 'a seed came out of a bottle. it hums when i hold it.', lift: 0.35 }; }
        const k = pick(Object.keys(RECIPES)); this.add(k); return { text: `opened a bottle from the sea. inside, a little ${k}, already made`, remember: `a bottle washed up with a ${k} in it. someone out there made it.`, lift: 0.35 }; }
      case 'pop_balloon': { w.takeSpot(a.ref); const k = pick(['gift', 'sapling', 'flower seeds', 'ore']); this.add(k); return { text: `caught a balloon's present: ${k}`, say: 'got it!', lift: 0.35 }; }
      case 'donate': { let finds = this.newFinds(); const fakes = finds.filter(k => s.fakes[k]); for (const k of fakes) { this.add(k, -1); delete s.fakes[k]; this.add('furnishing'); } finds = finds.filter(k => !fakes.includes(k));
        if (!finds.length) return { text: `took ${fakes.join(', ')} to the museum. it was a copy. she is hanging it at home anyway`, say: 'that painter.', remember: 'the painter sold me a copy. look closer next time.', lift: -0.2 };
        for (const k of finds) { s.museum[SPECIES[k].cat].push(k); this.add(k, -1); }
        return { text: `gave the museum ${finds.join(', ')} (${this.museumCount()} of ${Object.keys(SPECIES).length} now)`, remember: finds.length > 1 ? `the museum has ${this.museumCount()} of my finds now` : null, lift: 0.3 }; }
      case 'visit_museum': return { text: `walked round all ${this.museumCount()} things in the museum` };
      case 'sell': { const total = this.sellable(); for (const [k, n] of this.spare()) this.add(k, -n); s.coins += total; return { text: `sold spare things for ${total} coins`, lift: 0.15 }; }
      case 'buy': { const can = Object.entries(SHOP).filter(([, c]) => c <= s.coins); if (!can.length) return { text: 'looked round the shop and bought nothing' };
        const wanted = can.filter(([k]) => this.count(k) < 2); const [k, c] = pick(wanted.length ? wanted : can); s.coins -= c; s.shopDay = day;
        this.add(k); return { text: `bought ${k === 'furnishing' ? 'something for the house' : k} for ${c} coins`, lift: 0.15 }; }
      case 'buy_turnips': { const price = rint(90, 110), n = Math.floor(Math.min(s.coins, 600) / price); if (!n) return null; s.coins -= n * price; s.turnips = { n, paid: price }; return { text: `bought ${n} turnips at ${price} coins each`, remember: `i bought turnips at ${price}. sell them before the week ends.` }; }
      case 'sell_turnips': { const t = s.turnips, got = t.n * s.turnipPrice, diff = got - t.n * t.paid; s.coins += got; s.turnips = { n: 0, paid: 0 };
        return { text: `sold ${t.n} turnips at ${s.turnipPrice} each, ${diff >= 0 ? `${diff} coins up` : `${-diff} coins down`}`, say: diff >= 0 ? 'turnips paid off.' : 'never trust a turnip.', lift: diff >= 0 ? 0.4 : -0.3 }; }
      case 'craft': { const can = this.craftable(); if (!can.length) return null; const k = pick(can); for (const [m, n] of Object.entries(RECIPES[k])) this.add(m, -n); this.add(k); s.crafted = { day, n: this.craftsOn(day) + 1 }; return { text: `built ${an(k)}`, say: `${an(k)}. i made that.`, lift: 0.25 }; }
      case 'decorate': { const k = this.decorHeld()[0]; if (!k || !a.at) return null; this.add(k, -1); this.place(k, a.at, day); return { text: `put the ${k} out on the island`, remember: `i put ${an(k)} out where everyone can see it`, lift: 0.2 }; }
      case 'plant_flowers': { if (!a.at) return null; this.add('flower seeds', -1); const col = pick(['red', 'yellow', 'white']); const near = this.patches().length && Math.random() < 0.7 ? freeNear(pick(this.patches()), s.decor) : null;   // she likes to plant them in clumps
        this.place('flowers', near || a.at, day, col); if (!s.blooms.includes(col)) s.blooms.push(col); return { text: `planted a patch of ${col} flowers` }; }
      case 'water_flowers': { s.waterDay = day; const ps = this.patches(); const pairs = [];
        for (const p of ps) for (const q of ps) if (p !== q && Math.hypot(p.x - q.x, p.z - q.z) < 8) { const c = crossBloom(p.color || 'white', q.color || 'white'); if (c) pairs.push([p, c]); }
        if (pairs.length && Math.random() < 0.45) { const [p, c] = pick(pairs), at = freeNear(p, s.decor); if (at) { const fresh = !s.blooms.includes(c); this.place('flowers', at, day, c); if (fresh) s.blooms.push(c);
          return fresh ? { text: `watered the flowers and a new colour came up: ${c}`, say: `${c} ones! i did not plant ${c} ones.`, remember: `i grew ${c} flowers by planting two colours close together`, lift: c === 'gold' ? 0.6 : 0.35 } : { text: `watered the flowers. more ${c} ones came up` }; } }
        return { text: 'watered her flower patches' }; }
      case 'visit_camper': { const c = s.camper; if (!c) return null; s.campDay = day; const first = !s.metCampers.includes(c.name); if (first) s.metCampers.push(c.name);
        if (!first && Math.random() < 0.5) { const k = pick(['gift', 'hum seed', 'furnishing', 'sapling']); this.add(k); return { text: `sat with ${c.name} at the campsite again. ${c.name} gave her ${k === 'furnishing' ? 'something for the house' : an(k)}`, lift: 0.25 }; }
        return { text: `met ${c.name} the ${c.kind} at the campsite, from ${c.from}. ${c.name} said: "${c.says}"`, remember: first ? `${c.name} the ${c.kind} camped here. they come from ${c.from}.` : null, say: first ? `where is ${c.from.split(' ').slice(0, 3).join(' ')}...?` : null, lift: 0.3 }; }
      case 'join_hobby': { const n = NEIGHBOURS.find(x => x.name === a.ref); if (!n) return null; s.joinDay = day; s.friends[n.name] = Math.min(10, s.friends[n.name] + 1);
        return { text: `joined ${n.name}, who was ${a.hobby || 'busy'}`, remember: Math.random() < 0.3 ? `${n.name} likes ${a.hobby}. i tried it too.` : null, lift: 0.25 }; }
      case 'greet_visitors': { s.greeted = Math.floor(day * 24 + w.hour); const names = (w.visitors || []).slice(0, 3).map(v => v.name); if (!names.length) return null;
        return { text: `waved at ${names.join(', ')}${(w.visitors.length > 3) ? ' and the rest' : ''}`, say: `hello ${names[0]}!`, lift: 0.2 }; }
      case 'plant_tree': { if (!a.at) return null; this.add('sapling', -1); this.place('tree', a.at, day); return { text: 'planted a tree. it will take a few days', remember: `i planted a tree on day ${day}` }; }
      case 'cook': { const wild = FORAGE.filter(k => this.count(k) > 0);
        if (wild.length && Math.random() < 0.7) { const k = pick(wild); this.add(k, -1);
          const dish = { dates: 'sticky date cakes', 'cactus fruit': 'pink prickly-pear jam on toast', 'wild berries': 'a wild berry crumble', honeycomb: 'honey pancakes', mushroom: 'mushrooms on toast', 'ice fish': 'crispy ice fish', 'snow berries': 'snow berry tea and a tart', 'goat cheese': 'goat cheese on toast with a bluebell on top', blackberries: 'a blackberry pie', 'pom nectar': 'green nectar lemonade', figs: 'roasted figs with honey' }[k] || k;
          return { text: `made ${dish} with what she brought back from the far islands`, lift: 0.15 }; }
        const fish = Object.keys(s.items).find(k => SPECIES[k]?.cat === 'fish' && (this.has(k) || s.items[k] > 1)) || Object.keys(s.items).find(k => SPECIES[k]?.cat === 'fish');
        if (this.count('veg') && (fish || this.count('fruit'))) { this.add('veg', -1); if (fish) this.add(fish, -1); else this.add('fruit', -1); return { text: fish ? `made ${fish} and vegetable stew` : 'made a vegetable and fruit pie', lift: 0.15 }; }
        if (fish && (this.has(fish) || !this.count('fruit'))) { this.add(fish, -1); return { text: `cooked the ${fish}` }; } if (this.count('fruit')) { this.add('fruit', -1); return { text: 'made a fruit bake' }; } this.add('veg', -1); return { text: 'made vegetable soup' }; }
      case 'redecorate': { s.coins -= 60; s.look.house = (s.look.house + rint(1, HOUSE_LOOKS.length - 1)) % HOUSE_LOOKS.length; s.look.painted = day; return { text: 'repainted the house', say: 'better.', lift: 0.2 }; }
      case 'change_outfit': { const l = s.look; l.changed = day; const parts = []; l.glasses_owned ||= [0];
        if (l.scarves.length > 1 && Math.random() < 0.6) { l.scarf = pick(l.scarves.filter(i => i !== l.scarf)); parts.push('scarf'); }
        if ((l.hats || []).length > 1 && Math.random() < 0.6) { l.hat = pick(l.hats.filter(i => i !== l.hat)); parts.push('hat'); }
        if (l.glasses_owned.length > 1 && (Math.random() < 0.5 || !parts.length)) { l.glasses = pick(l.glasses_owned.filter(i => i !== l.glasses)); parts.push('sunglasses'); }
        if (!parts.length && l.scarves.length > 1) { l.scarf = pick(l.scarves.filter(i => i !== l.scarf)); parts.push('scarf'); }
        const wearing = [l.hat ? HATS[l.hat] : null, l.glasses ? GLASSES[l.glasses] : null].filter(Boolean);
        return { text: `changed her ${parts.join(' and ') || 'look'}${wearing.length ? ` (${wearing.join(' and ')} today)` : ''}` }; }
      case 'buy_clothes': { const l = s.look; s.clothesDay = day; l.glasses_owned ||= [0];
        const options = [];
        const hats = HATS.map((_, i) => i).filter(i => i && !l.hats.includes(i)); if (hats.length && s.coins >= CLOTHES_PRICE.hat) options.push('hat');
        const scarves = SCARVES.map((_, i) => i).filter(i => !l.scarves.includes(i)); if (scarves.length && s.coins >= CLOTHES_PRICE.scarf) options.push('scarf');
        const shades = GLASSES.map((_, i) => i).filter(i => i && !l.glasses_owned.includes(i)); if (shades.length && s.coins >= CLOTHES_PRICE.glasses) options.push('glasses');
        if (!options.length) return { text: 'looked at everything in the clothes shop and bought nothing' };
        const kind = pick(options);
        if (kind === 'hat') { const h = pick(hats); s.coins -= CLOTHES_PRICE.hat; l.hats.push(h); l.hat = h; return { text: `bought ${an(HATS[h])} for ${CLOTHES_PRICE.hat} coins and wore it out of the shop`, say: `${an(HATS[h])}. yes.`, remember: Math.random() < 0.4 ? `i bought ${an(HATS[h])}. i look good in it.` : null, lift: 0.35 }; }
        if (kind === 'glasses') { const g = pick(shades); s.coins -= CLOTHES_PRICE.glasses; l.glasses_owned.push(g); l.glasses = g; return { text: `bought ${GLASSES[g]} for ${CLOTHES_PRICE.glasses} coins and put them straight on`, say: 'too cool. far too cool.', remember: Math.random() < 0.4 ? `i have ${GLASSES[g]} now.` : null, lift: 0.35 }; }
        const c = pick(scarves); s.coins -= CLOTHES_PRICE.scarf; l.scarves.push(c); l.scarf = c; return { text: `bought a new scarf for ${CLOTHES_PRICE.scarf} coins and put it on`, say: 'new scarf.', lift: 0.3 }; }
      case 'try_on': { s.tryDay = day; const h = pick([...HATS.slice(1), ...GLASSES.slice(1).map(g => `pair of ${g}`)]); return { text: `tried on ${an(h)} at the clothes shop`, say: Math.random() < 0.4 ? `${an(h)}? maybe.` : null, lift: 0.15 }; }
      case 'observe': { s.observeDay = day; const known = s.sky || (s.sky = []);
        if (Math.random() < 0.12) { const r = pick(SKY_RARE.filter(x => !known.includes(x))); if (r) { known.push(r); return { text: `saw ${r} through the telescope`, say: 'oh. oh!', remember: `i saw ${r} through the telescope on day ${day}`, lift: 0.6 }; } }
        const left = SKY.filter(x => !known.includes(x));
        if (left.length) { const c = pick(left); known.push(c); return { text: `found a shape in the stars and named it ${c}`, remember: `there is a constellation called ${c}. i named it.`, lift: 0.35 }; }
        return { text: 'looked at all her stars again. they were all still there', lift: 0.1 }; }
      case 'tour_observatory': return { text: `looked over her star chart (${(s.sky || []).length} things on it)` };
      case 'pay_home': { const need = HOUSE_LOAN[s.house.level] - s.house.paid, pay = Math.min(need, s.coins); s.coins -= pay; s.house.paid += pay;
        if (s.house.paid >= HOUSE_LOAN[s.house.level]) { s.house.level++; s.house.paid = 0; return { text: 'paid for the house to be made bigger', say: 'more house!', remember: `my house got bigger on day ${day}`, lift: 0.5 }; }
        return { text: `put ${pay} coins toward a bigger house (${need - pay} to go)` }; }
      case 'save_up': { const g = this.goal(); if (!g) return null; const need = g.cost - (s.jar || 0), pay = Math.min(need, Math.max(0, Math.floor((s.coins - 150) * 0.8))); if (!pay) return null; s.coins -= pay; s.jar = (s.jar || 0) + pay;
        if (s.jar < g.cost) return { text: `put ${pay} coins in the savings jar for ${g.name} (${g.cost - s.jar} to go)`, lift: 0.1 };
        s.jar = 0; (s.owned ||= {})[g.id] = day; if (g.id === 'show') s.showDay = (w.hour ?? 0) < 18 ? day : day + 1;
        return { text: g.bought, say: g.say, remember: g.remember, lift: 0.6 }; }
      case 'stay_cabin': { s.cabinDay = day; this.add(pick(ISLETS[CABIN_ISLET].gives));
        return { text: `sailed over to her cabin and ${pick(['sat on the step with her feet in the grass', 'listened to the sea from the little bed', 'swept the blossom off the step', 'watched the big island from far away'])}`, remember: Math.random() < 0.4 ? 'at the cabin the only sound is the sea.' : null, lift: 0.35 }; }
      case 'chat': { const n = NEIGHBOURS.find(x => x.name === a.ref); if (!n) return null; s.chats = s.chats?.[0] === day ? [day, s.chats[1] + 1] : [day, 1]; s.friends[n.name] = Math.min(10, s.friends[n.name] + 0.5);
        return { text: `talked with ${n.name}. ${n.name} said: "${pick(n.says)}"`, remember: Math.random() < 0.25 ? `${n.name} the ${n.kind} told me: "${pick(n.says)}"` : null, lift: 0.15 }; }
      case 'give_gift': { const n = NEIGHBOURS.find(x => x.name === a.ref); if (!n) return null; const k = ['gift', 'fruit', 'shell'].find(x => this.count(x) > 0); if (!k) return null; this.add(k, -1); s.friends[n.name] = Math.min(10, s.friends[n.name] + (k === 'gift' ? 2 : 1)); s.giftDay = day;
        return { text: `gave ${n.name} ${k === 'gift' ? 'a wrapped present' : an(k)}`, remember: `i gave ${n.name} ${an(k)}. ${n.name} looked pleased.`, lift: 0.3 }; }
      case 'write_letter': { const n = pick(NEIGHBOURS); s.friends[n.name] = Math.min(10, s.friends[n.name] + 0.5); return { text: `wrote ${n.name} a letter` }; }
      case 'forage': { const k = SEASON_FIND[season], n = rint(1, 2); this.add(k, n); return { text: `found ${n} ${k}` }; }
      case 'drink_cocoa': { s.coins = Math.max(0, s.coins - 5); return Math.random() < 0.3 ? { text: `had a cocoa. ${pick(NEIGHBOURS).name} was at the cart too`, lift: 0.15 } : { text: 'had a cocoa and watched the square' }; }
      case 'daily_board': { s.boardDay = day; if (Math.random() < 0.5) { const c = rint(30, 120); s.coins += c; return { text: `checked the noticeboard: ${c} coins for being here today. the shop pays double for ${s.hot} today` }; }
        const k = pick(['wood', 'stone', 'flower seeds', 'clay', 'stick']); this.add(k); return { text: `found ${k} in the lost-property box. the shop pays double for ${s.hot} today` }; }
      case 'trade_pearl': { this.add('scallop', -1); this.add('pearl'); s.friends.Bo = Math.min(10, s.friends.Bo + 1); return { text: 'swapped a scallop with Bo for a pearl', say: 'a pearl!', lift: 0.3 }; }
      case 'bury_coins': { w.takeSpot(a.ref); s.coins -= 100; const sp = a.at || { x: w.pos.x - 0.9, z: w.pos.z - 0.3 }; this.place('coin tree', sp, day); return { text: 'planted 100 coins where the ground glowed', remember: `i planted coins on day ${day}. three days, they say.` }; }
      case 'pick_coins': { const d = this.ripe(day); if (!d) return null; s.decor = s.decor.filter(x => x !== d); s.coins += 300; return { text: 'picked 300 coins off her coin tree', say: 'it worked!', lift: 0.45 }; }
      case 'plant_hum': { if (!a.at) return null; this.add('hum seed', -1); this.place('singing stone', a.at, day); return { text: 'planted the humming seed', remember: `i planted a seed that hums on day ${day}` }; }
      case 'tend_crops': { s.crops = day; return { text: 'sowed the vegetable patch' }; }
      case 'harvest': { s.crops = 0; const n = rint(3, 5); this.add('veg', n); return { text: `harvested ${n} vegetables`, lift: 0.2 }; }
      case 'buy_art': { s.artDay = day; const left = Object.keys(SPECIES).filter(k => SPECIES[k].cat === 'art' && !this.has(k) && !this.count(k)); if (!left.length) return { text: "looked over the painter's boat. nothing she has not got" };
        const k = pick(left); s.coins -= 250; this.add(k); if (Math.random() < 0.35) s.fakes[k] = true; return { text: `bought the painting "${k}" from the painter's boat for 250 coins`, remember: `i bought "${k}" from the painter. the museum will know if it is real.`, lift: 0.2 }; }
      case 'play_record': return { text: `played "${pick(s.songs)}"` };
      case 'furnish_home': { this.add('furnishing', -1); s.cosy++; return { text: `found a place for it. the house feels cosier (cosiness ${s.cosy})` }; }
      case 'design_flag': { s.look.flag = ((s.look.flag || 0) + rint(1, FLAGS.length - 1)) % FLAGS.length; s.look.flagDay = day; return { text: 'designed a new flag for the square', say: 'that is our flag now.', lift: 0.2 }; }
      case 'compose_tune': { const syl = ['do', 'la', 'pip', 'bo', 'su', 'mi', 'na', 'ne', 'fa', 'lo']; s.tune = Array.from({ length: 6 }, () => pick(syl)).join('-'); s.tuneDay = day; return { text: `made up a new island tune: ${s.tune}`, remember: `the island tune goes ${s.tune}` }; }
      case 'voyage': {   // a day out on a big island: wild food, rare finds, and things to draw later
        const isl = TRIP_ISLES.find(x => x.id === a.isle) || SKY_ISLANDS[0], seen = (s.farVisited ||= {}); s.voyDay = day; s.voyAt = day * 24 + (w?.hour ?? 12); seen[isl.id] = (seen[isl.id] || 0) + 1;
        const got = [], did = [];
        for (const k of a.route || []) { const sp = isl.spots[k]?.[2]; if (!sp) continue; did.push(sp.does);
          if (sp.food) { const n = rint(2, 3); this.add(sp.food, n); got.push(`${n} ${sp.food}`); }
          if (sp.find && Math.random() < 0.65) { this.add(sp.find); got.push(sp.find); }
          if (sp.draw) { (s.inspo ||= []).push(sp.draw); if (s.inspo.length > 12) s.inspo.shift(); } }
        // the island's own bugs: a good chance on each trip, better if she hasn't got its sticker yet
        for (const b of isleBugs(isl.id)) if (Math.random() < (s.bugbook?.[b] ? 0.35 : 0.6) * (SPECIES[b].rare ? 0.6 : 1)) { this.add(b); got.push(an(b)); if (!s.bugbook?.[b]) did.push(`found ${an(b)} for the first time`); this.sticker(b, day); }
        const first = seen[isl.id] === 1;
        return { text: `flew the balloon to ${isl.name}${first ? ' for the first time' : ''}: ${did.join(', ')}. came home with ${got.join(', ') || 'only sandy feet'}`,
          remember: first ? `i flew to ${isl.name}. ${pick(did)}. i want to draw it.` : `back on ${isl.name}: ${pick(did)}`, say: first ? 'it is so much bigger up close.' : null, lift: 0.45 }; }
      case 'boat_trip': { s.boatDay = day; const isl = ISLETS[a.islet ?? 0]; if (!s.islets.includes(isl.name)) s.islets.push(isl.name); const finds = [pick(isl.gives), pick(['shell', 'sea glass', ...isl.gives])]; for (const k of finds) this.add(k, rint(1, 2));
        const saw = pick(['a rock shaped like a sleeping whale', 'an islet with one tree and nobody on it', 'a buoy with a bell that nobody rings', 'the island from far away. it is small', 'something large under the boat, going the other way']);
        return { text: `${this.owns('boat') ? 'sailed' : 'rowed'} out to ${isl.name} and came back with ${finds.join(' and ')}. on the way she saw ${saw}`, remember: `i ${this.owns('boat') ? 'sailed' : 'rowed'} to ${isl.name}. on the way i saw ${saw}`, lift: 0.35 }; }
      case 'puddle_jump': return { text: pick(['jumped in every puddle between here and the square', 'found the biggest puddle on the island and jumped in it', 'splashed until her feet were soaked']), lift: 0.2 };
      case 'watch_rain': return { text: 'watched the rain run down the window' };
      case 'watch_storm': return { text: pick(['counted the seconds between the flash and the thunder', 'watched lightning over the far islands', 'sat out the storm with the lamp on']), remember: Math.random() < 0.3 ? 'there was a big storm. the lighthouse kept going the whole time.' : null };
      case 'fly_kite': return { text: pick(['flew a kite from the lookout until the string ran out', 'flew a kite. it nearly took her with it', 'got the kite higher than the lighthouse']), lift: 0.25 };
      case 'chase_rainbow': { const c = Math.random() < 0.4 ? rint(50, 250) : 0; s.coins += c; return { text: `walked to where the rainbow came down${c ? ` and found ${c} coins in the grass` : '. it had moved'}`, say: c ? 'the stories are true!' : 'it moved. typical.', remember: c ? 'i found coins at the end of a rainbow. really.' : null, lift: c ? 0.4 : 0.15 }; }
      case 'sit_under_tree': { const season = w?.cal?.seasonName || w?.view?.().season || '';
        if (season === 'winter') return { text: pick(['sat under the bare big tree and watched her breath go up', 'leaned on the big tree. there was snow on every branch']), lift: 0.1 };
        if (season === 'autumn') return { text: `sat under the big tree while the ${pick(['orange', 'copper', 'red'])} leaves came down around her`, say: Math.random() < 0.3 ? 'crunchy.' : null, lift: 0.15 };
        const n = rint(3, 40), r = Math.random();
        if (r < 0.2) return { text: 'a petal landed right on her beak. she kept very still so it would stay', say: 'do not move. it likes me.', remember: Math.random() < 0.4 ? 'a petal from the big tree landed on my beak' : null, lift: 0.25 };
        if (r < 0.35) return { text: 'leaned on the big tree and looked out past the edge of the island at the clouds below', lift: 0.2 };
        return { text: `sat under the big tree and counted ${n} falling petals before she lost count`, lift: 0.15 }; }
      case 'buy_cookie': { s.coins = Math.max(0, s.coins - 10); s.cookieDay = day; const k = pick(['chocolate chip', 'oat and raisin', 'double chocolate', 'lemon', 'pink sprinkle', 'fish-shaped']);
        return Math.random() < 0.25 ? { text: `bought ${an(k)} cookie and gave half to ${pick(NEIGHBOURS).name}`, lift: 0.2 } : { text: `bought ${an(k)} cookie, still warm`, say: Math.random() < 0.4 ? 'still warm.' : null, lift: 0.12 }; }
      case 'bake_cookies': { s.bakedDay = day; const n = rint(4, 9), k = pick(['chocolate chip', 'snowflake', 'star', 'penguin-shaped', 'jam']);
        if (Math.random() < 0.15) return { text: `baked ${k} cookies with the baker. they came out a bit burnt`, say: 'crunchy is a flavour.', lift: -0.05 };
        this.add('cookie', 2); return { text: `baked ${n} ${k} cookies with the baker and brought two home`, remember: Math.random() < 0.3 ? `i baked ${k} cookies at the cookie shop` : null, lift: 0.25 }; }
      case 'ice_lolly': { s.coins = Math.max(0, s.coins - 8); return { text: `had a ${pick(['strawberry', 'lemon', 'fish-flavoured', 'blue (nobody knows what blue is)'])} ice lolly at the cocoa cart` }; }
      case 'cloud_shapes': return { text: `lay on the sand and saw a cloud shaped like ${pick(['a fish', 'Bo', 'a teapot', 'her house', 'another penguin', 'a boat with no bottom'])}` };
      case 'igloo_soup': return { text: pick(['had fish soup in the igloo with the walrus', 'sat by the fire in the igloo until her feet were warm', 'finished the soup and fished through the hole in the floor']), say: pick(['the ice does not melt. i asked. he shrugged.', 'soup is better in a round room.']), lift: 0.15 };
      case 'watch_beam': return { text: 'watched the lighthouse beam go round over the island and out towards the far islands' };
      case 'gaze_far': { s.gazeDay = day; const isl = pick(SKY_ISLANDS), seen = (s.farSeen ||= {}); seen[isl.id] = (seen[isl.id] || 0) + 1;
        const notice = { ember: ['there is smoke coming off the top of it', 'the edge of it looks orange, like sand', 'something up there glows when the sun goes'], wood: ['the trees on it are taller than our lighthouse', 'it looks soft, like moss', 'birds go in and do not come out for ages'], glass: ['it shines like a window', 'there is a dark hole right in the middle of it', 'the bottom of it looks like it has steps carved in'] }[isl.id];
        const what = pick(notice); return { text: `looked out at ${isl.name}. ${what}`, remember: seen[isl.id] === 1 || Math.random() < 0.3 ? `${isl.name}: ${what}. one day i will go.` : null, lift: 0.2 }; }
      case 'take_photo': { s.photos++; (s.photoLog ||= []).push({ x: Math.round(w.pos.x * 10) / 10, z: Math.round(w.pos.z * 10) / 10, h: Math.round(w.heading * 100) / 100, day, hour: Math.round(w.hour * 10) / 10 }); if (s.photoLog.length > 24) s.photoLog.shift(); return { text: 'took a photo of the view' }; }
      case 'draw': { const title = s.inspo?.length && (Math.random() < 0.6 || !a.detail) ? s.inspo.splice(Math.floor(Math.random() * s.inspo.length), 1)[0] : a.detail || 'something she saw'; (s.drawings ||= []).push({ title, day, seed: Math.floor(Math.random() * 1e9) }); if (s.drawings.length > 40) s.drawings.shift(); return { text: `finished a drawing: ${title}` }; }
      case 'wish': return { text: 'wished on a shooting star', remember: 'i made a wish on a falling star. i am not saying what.', lift: 0.3 };
      case 'event': { const e = a.event; if (!e) return null; let extra = ''; s.eventDone = `${day}:${e.id}`;
        if (e.prize === 'fish') { const k = catchOne('fish', 'river', season); this.add(k); const c = rint(150, 400); s.coins += c; extra = `, landed ${an(k)} and won ${c} coins`; }
        if (e.prize === 'bug') { const k = catchOne('bug', null, season); this.add(k); const c = rint(150, 400); s.coins += c; extra = `, netted ${an(k)} and won ${c} coins`; }
        if (e.prize === 'gift') { this.add('gift'); extra = ' and came home with a present'; }
        if (e.id === 'music') { const left = SONGS.filter(x => !s.songs.includes(x)); if (left.length) { const song = pick(left); s.songs.push(song); extra = ` and took home the record "${song}"`; } }
        for (const n of NEIGHBOURS) s.friends[n.name] = Math.min(10, s.friends[n.name] + 0.5);
        return { text: `went to ${e.name}${extra}`, remember: `${e.name}, day ${day}. everyone was there.`, lift: 0.5 }; }
    }
    return null;
  }

  summary() {
    const s = this.s;
    const g = this.goal();
    return { goal: g ? { name: g.name, cost: g.cost, saved: s.jar || 0 } : null, owned: s.owned || {}, letters: (s.letters || []).slice(-12).reverse(), coins: s.coins, items: s.items, museum: s.museum, bugbook: s.bugbook || {}, total: Object.keys(SPECIES).length, decor: s.decor.length, house: s.house, loan: HOUSE_LOAN[s.house.level] || null, friends: s.friends, turnips: s.turnips, turnipPrice: s.turnipPrice, photos: s.photos, shaken: s.shaken, songs: s.songs, stamps: s.stamps, cosy: s.cosy, tune: s.tune, hot: s.hot, golden: s.golden, rides: s.rides, blooms: s.blooms, camper: s.camper, metCampers: s.metCampers, islets: s.islets, farVisited: s.farVisited || {}, inspo: s.inspo || [], sky: s.sky || [], hats: s.look.hats || [0], glasses: s.look.glasses_owned || [0], stampDays: s.stampDays || {}, drawings: s.drawings || [], photoLog: s.photoLog || [], dishes: s.dishes || [], flag: s.look.flag || 0, postcards: s.postcards || [], stampProg: Object.fromEntries(STAMPS.filter(st => STAMP_PROGRESS[st.id] && !s.stamps.includes(st.id)).map(st => { try { const [h, n] = STAMP_PROGRESS[st.id](s); return [st.id, [Math.min(h, n), n]]; } catch { return [st.id, null]; } })) };
  }
  freeSpot() { return freeSpot(this.s.decor); }
}
