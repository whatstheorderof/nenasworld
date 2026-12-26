// Nena's phone: one tidy home for everything you can do here, in the spirit of a handheld island phone.
// A button in the corner opens it; each app either opens a panel, does a thing, or opens a little screen
// inside the phone (Camera: views and picture styles; Cases: what the phone looks like).
const W = 'fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"';
const G = {
  diary: `<path d="M6 4.5h10.5a1.5 1.5 0 0 1 1.5 1.5v13.5H7.5A1.5 1.5 0 0 1 6 18z" ${W}/><path d="M6 18a1.5 1.5 0 0 1 1.5-1.5H18M9.5 8.5h5M9.5 11.5h3.5" ${W}/>`,
  feed: `<circle cx="12" cy="12" r="7.5" ${W}/><path d="M12 8v4.3l2.8 1.7" ${W}/>`,
  chat: `<path d="M4.5 6.5h15v9h-8l-4 3.5v-3.5h-3z" ${W}/><path d="M8.5 11h.01M12 11h.01M15.5 11h.01" ${W} stroke-width="3"/>`,
  leave: `<path d="M4 7h16v11H4z" ${W}/><path d="M4 7.5l8 6 8-6" ${W}/><path d="M12 4.2l1 1.8 2 .1-1.4 1.4" ${W} stroke-width="1.6"/>`,
  stamps: `<path d="M6 5h12v14H6z" ${W} stroke-dasharray="2 1.6"/><circle cx="12" cy="11" r="3" ${W}/><path d="M9 16.2h6" ${W}/>`,
  things: `<path d="M5.5 9h13l-1 10.5h-11z" ${W}/><path d="M9 9V7.5a3 3 0 0 1 6 0V9" ${W}/>`,
  makes: `<path d="M12 4.5a7.5 7.5 0 1 0 0 15c1.3 0 1.6-1 1-2-.7-1.1 0-2.5 1.4-2.5H17a2.5 2.5 0 0 0 2.5-2.5c0-4.6-3.4-8-7.5-8z" ${W}/><circle cx="8.5" cy="11" r=".9" fill="#fff"/><circle cx="11" cy="8" r=".9" fill="#fff"/><circle cx="15" cy="8.6" r=".9" fill="#fff"/>`,
  memory: `<path d="M12 19s-7-4.3-7-9.2A3.8 3.8 0 0 1 12 8a3.8 3.8 0 0 1 7 1.8C19 14.7 12 19 12 19z" ${W}/>`,
  chart: `<path d="M3.5 6.5l5.5-2.5 6 2.5 5.5-2.5v13.5l-5.5 2.5-6-2.5-5.5 2.5z" ${W}/><path d="M9 4v13.5M15 6.5V20" ${W}/>`,
  camera: `<path d="M4 8.5h3l1.6-2.5h6.8L17 8.5h3v10H4z" ${W}/><circle cx="12" cy="13.3" r="3.3" ${W}/>`,
  world: `<circle cx="12" cy="12" r="7.5" ${W}/><path d="M4.5 12h15M12 4.5c2.3 2.2 2.3 12.8 0 15M12 4.5c-2.3 2.2-2.3 12.8 0 15" ${W}/>`,
  settings: `<circle cx="12" cy="12" r="2.8" ${W}/><path d="M12 3.5v2.3M12 18.2v2.3M3.5 12h2.3M18.2 12h2.3M6 6l1.6 1.6M16.4 16.4L18 18M6 18l1.6-1.6M16.4 7.6L18 6" ${W}/>`,
  cases: `<rect x="7" y="3.8" width="10" height="16.4" rx="2.6" ${W}/><path d="M10.5 6.5h3" ${W}/><path d="M9.6 12.5l1.6-1.4 1.6 1.4 1.6-1.4" ${W} stroke-width="1.7"/>`,
  help: `<circle cx="12" cy="12" r="7.5" ${W}/><path d="M9.8 9.6a2.3 2.3 0 1 1 3.3 2.1c-.7.4-1.1.9-1.1 1.7M12 16.2h.01" ${W}/>`,
  bugbook: `<ellipse cx="12" cy="13.5" rx="4.6" ry="6" ${W}/><path d="M12 7.5v12M9.5 6.2L8 4.2M14.5 6.2L16 4.2M7.4 11H4.8M7.4 15H4.8M16.6 11h2.6M16.6 15h2.6" ${W}/><circle cx="10" cy="11.5" r="1" fill="#fff"/><circle cx="14" cy="11.5" r="1" fill="#fff"/>`,
  share: `<path d="M12 14.5V4.5M8.5 8L12 4.5 15.5 8" ${W}/><path d="M6.5 11.5v7h11v-7" ${W}/>`,
  letters: `<rect x="4" y="6.5" width="16" height="11.5" rx="1.5" ${W}/><path d="M4.5 7.5l7.5 5.5 7.5-5.5" ${W}/><path d="M12 16.3c-1.6-1-2.4-1.8-2.4-2.6a1.1 1.1 0 0 1 2.4-.5 1.1 1.1 0 0 1 2.4.5c0 .8-.8 1.6-2.4 2.6z" fill="#fff"/>`,
};
const APPS = [
  ['diary', 'Diary', '#f2792e'], ['letters', 'Letters', '#c2577a'], ['feed', 'Lately', '#4fa3e0'], ['chat', 'Chat', '#3fae6a'],
  ['leave', 'Leave a note', '#e0607e'], ['stamps', 'Stamps', '#e0a91c'], ['things', 'Belongings', '#a0703f'],
  ['makes', 'Creations', '#8a62d0'], ['memory', 'Memories', '#d4577c'], ['chart', 'Sea chart', '#2d9c93'],
  ['share', 'Share', '#3794a8'], ['world', 'World diary', '#3a73c4'], ['settings', 'Settings', '#6c7489'],
  ['cases', 'Phone case', '#e86fa6'], ['help', 'Tour', '#e88a2e'], ['bugbook', 'Bug book', '#5fa83a'],
];
// cases: plain colours, and a few patterned ones that unlock as stamps are collected
export const CASES = [
  { id: 'cream', name: 'Cream', bg: '#fff3d9' },
  { id: 'bubblegum', name: 'Bubblegum', bg: '#ffb6cf' },
  { id: 'midnight', name: 'Midnight', bg: '#2b3566' },
  { id: 'seaglass', name: 'Sea glass', bg: '#9fe3cf' },
  { id: 'sunset', name: 'Sunset', bg: 'linear-gradient(160deg, #ffd36e, #ff8a65 55%, #d667a8)', stamps: 3 },
  { id: 'snow', name: 'Snowfall', bg: 'radial-gradient(circle at 30% 30%, #fff 0 1.6px, transparent 2px) 0 0 / 14px 14px, radial-gradient(circle at 70% 70%, #fff 0 1.2px, transparent 1.6px) 0 0 / 11px 11px, #8fc8f0', stamps: 6 },
  { id: 'republic', name: 'Nena Republic', bg: 'linear-gradient(#fff 0 33%, #f6a5c0 33% 66%, #26306a 66%)', stamps: 10 },
];

export function initPhone(api) {
  const btn = document.createElement('button'), ph = document.createElement('div');
  btn.id = 'phone-btn'; btn.type = 'button'; btn.setAttribute('aria-label', 'Open the phone'); btn.setAttribute('aria-haspopup', 'dialog'); btn.setAttribute('aria-expanded', 'false');
  btn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6.5" y="2.8" width="11" height="18.4" rx="3" fill="#fffaf0" stroke="#1d2545" stroke-width="2"/><rect x="8.6" y="6" width="6.8" height="9.5" rx="1.2" fill="#7fd3f0"/><circle cx="12" cy="18" r="1.1" fill="#1d2545"/></svg><span>Phone</span><i class="ph-dot" hidden></i>`;
  ph.id = 'phone'; ph.setAttribute('role', 'dialog'); ph.setAttribute('aria-modal', 'false'); ph.setAttribute('aria-labelledby', 'ph-title'); ph.hidden = true;
  ph.innerHTML = `<div class="ph-case"><div class="ph-screen">
      <div class="ph-bar" aria-hidden="true"><span class="ph-wx"></span><b class="ph-time"></b><span class="ph-day"></span></div>
      <h2 id="ph-title">Phone</h2>
      <div class="ph-home"><div class="ph-grid">${APPS.map(([id, name, c]) => `<button type="button" class="ph-app" data-app="${id}" style="--c:${c}"><span class="ico"><svg viewBox="0 0 24 24" aria-hidden="true">${G[id]}</svg>${id === 'letters' ? '<i class="ph-dot" hidden></i>' : ''}${id === 'chat' ? '<i class="ph-dot" hidden></i>' : ''}</span><span class="lbl">${name}</span></button>`).join('')}</div></div>
      <div class="ph-sub" hidden><button type="button" class="ph-back" aria-label="Back to the apps">‹ Back</button><div class="ph-subbody"></div></div>
    </div><button type="button" class="ph-close" aria-label="Put away the phone">Put away</button></div>`;
  document.body.append(btn, ph);
  const title = ph.querySelector('#ph-title'), home = ph.querySelector('.ph-home'), sub = ph.querySelector('.ph-sub'), subBody = ph.querySelector('.ph-subbody');
  let lastFocus = null;
  const setCase = id => { const c = CASES.find(x => x.id === id) || CASES[0]; ph.querySelector('.ph-case').style.background = c.bg; ph.dataset.case = c.id; try { localStorage.setItem('nena-phone-case', c.id); } catch {} };
  setCase((() => { try { return localStorage.getItem('nena-phone-case'); } catch { return null; } })() || 'cream');
  const tick = () => { const s = api.status(); ph.querySelector('.ph-wx').textContent = s.weather; ph.querySelector('.ph-time').textContent = s.time; ph.querySelector('.ph-day').textContent = s.day; };
  const open = () => { if (!ph.hidden) return; api.onOpen?.(); lastFocus = document.activeElement; backHome(); tick(); ph.hidden = false; btn.setAttribute('aria-expanded', 'true'); btn.classList.add('on'); ph.querySelector('.ph-app')?.focus(); };
  const close = (refocus = true) => { if (ph.hidden) return; ph.hidden = true; btn.setAttribute('aria-expanded', 'false'); btn.classList.remove('on'); if (refocus && lastFocus?.isConnected) lastFocus.focus(); };
  const backHome = () => { sub.hidden = true; home.hidden = false; title.textContent = 'Phone'; };
  btn.onclick = () => (ph.hidden ? open() : close());
  ph.querySelector('.ph-close').onclick = () => close();
  const backBtn = ph.querySelector('.ph-back'), homeBack = () => { backHome(); ph.querySelector('.ph-app')?.focus(); }; backBtn.onclick = homeBack;
  // like the real thing, the heading says which app you're on
  for (const a of ph.querySelectorAll('.ph-app')) { const name = a.querySelector('.lbl').textContent;
    a.addEventListener('mouseenter', () => { if (sub.hidden) title.textContent = name; }); a.addEventListener('focus', () => { if (sub.hidden) title.textContent = name; });
    a.addEventListener('mouseleave', () => { if (sub.hidden) title.textContent = 'Phone'; }); }
  const screen = (name, html, wire) => { backBtn.onclick = homeBack; home.hidden = true; sub.hidden = false; title.textContent = name; subBody.innerHTML = html; wire?.(subBody); sub.querySelector('.ph-back').focus(); };
  const cases = () => { const n = api.stampCount(), cur = ph.dataset.case;
    screen('Phone case', `<p class="ph-note">Patterned cases come with stamps. You have ${n}.</p><div class="ph-cases" role="radiogroup" aria-label="Phone case">${CASES.map(c => { const locked = (c.stamps || 0) > n;
      return `<button type="button" role="radio" aria-checked="${cur === c.id}" data-case="${c.id}" ${locked ? 'disabled' : ''}><i style="background:${c.bg}"></i><span>${c.name}</span>${locked ? `<small>${c.stamps} stamps</small>` : ''}</button>`; }).join('')}</div>`, b => {
      for (const x of b.querySelectorAll('[data-case]')) x.onclick = () => { setCase(x.dataset.case); for (const y of b.querySelectorAll('[data-case]')) y.setAttribute('aria-checked', String(y === x)); }; }); };
  // her bug book: a sticker for every bug she has caught, a shadow for the ones still out there
  const bugbook = () => { const B = api.bugbook(), all = api.bugs(), got = all.filter(b => B[b.name]).length;
    screen('Bug book', `<p class="ph-note">${got} of ${all.length} stickers. Glowing ones shine in the dark.</p><div class="bb-grid">${all.map(b => { const has = !!B[b.name];
      return `<button type="button" class="bb-st${has ? '' : ' none'}${b.glow ? ' glow' : ''}" data-bug="${b.name}" aria-label="${has ? b.name : 'Not found yet'}">${b.img ? `<img src="${b.img}" alt="" loading="lazy">` : `<span class="emo">${b.emoji}</span>`}<span>${has ? b.name : '?'}</span></button>`; }).join('')}</div>`, s => {
      for (const x of s.querySelectorAll('[data-bug]')) x.onclick = () => bug(all.find(b => b.name === x.dataset.bug)); }); };
  const bug = b => { const got = api.bugbook()[b.name];
    screen(got ? b.name.replace(/^./, c => c.toUpperCase()) : 'Not found yet', `<div class="bb-big${got ? '' : ' none'}${b.glow ? ' glow' : ''}">${b.img ? `<img src="${b.img}" alt="">` : `<span class="emo">${b.emoji}</span>`}</div>
      ${b.glow ? `<p class="bb-glow">${b.glow.map(c => `<i style="background:${c}"></i>`).join('')} glows</p>` : ''}
      <p class="bb-where">${b.where}</p>${got ? `<p>${b.fact || ''}</p><p class="ph-note">First caught on day ${got.day}${got.n > 1 ? ` · caught ${got.n} times` : ''}</p>` : `<p class="ph-note">She hasn't caught one yet.</p>`}`);
    sub.querySelector('.ph-back').onclick = () => bugbook(); };
  ph.querySelector('.ph-grid').onclick = e => { const a = e.target.closest('[data-app]'); if (!a) return; const id = a.dataset.app;
    if (id === 'cases') return cases();
    if (id === 'bugbook') return bugbook();
    close(false);
    if (id === 'chart') api.openChart(); else if (id === 'world') location.href = 'world.html'; else if (id === 'help') api.guide(); else if (id === 'share') api.shareView(); else api.show(id); };
  addEventListener('keydown', e => { if (e.key === 'Escape' && !ph.hidden) { e.stopPropagation(); if (!sub.hidden) { backHome(); ph.querySelector('.ph-app')?.focus(); } else close(); } }, true);
  addEventListener('pointerdown', e => { if (!ph.hidden && !ph.contains(e.target) && !btn.contains(e.target)) close(false); });
  setInterval(() => { if (!ph.hidden) tick(); }, 2000);
  return { open, close, badge: on => { for (const d of document.querySelectorAll('#phone-btn .ph-dot, #phone [data-app=chat] .ph-dot')) d.hidden = !on; },
    letterDot: on => { const d = ph.querySelector('[data-app=letters] .ph-dot'); if (d) d.hidden = !on; } };
}

// The camera has its own button beside the phone: walk about at her height, fly freely, pick a view or a filter, share the view.
export function initCamera(api) {
  const btn = document.createElement('button'), pop = document.createElement('div');
  btn.id = 'cam-btn'; btn.type = 'button'; btn.setAttribute('aria-label', 'Camera'); btn.setAttribute('aria-haspopup', 'dialog'); btn.setAttribute('aria-expanded', 'false');
  btn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 8h3.2l1.7-2.6h7.2L17.3 8h3.2v11h-17z" fill="#fffaf0" stroke="#1d2545" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="13.3" r="3.6" fill="#7fd3f0" stroke="#1d2545" stroke-width="2"/></svg>`;
  pop.id = 'campop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', 'Camera'); pop.hidden = true;
  document.body.append(btn, pop);
  const render = () => {
    const walking = api.isWalking(), roaming = api.isFreeCam();
    pop.innerHTML = `<h2>Camera</h2>
      <button type="button" class="ph-row big${walking ? ' on' : ''}" data-do="walk" aria-pressed="${walking}">${walking ? 'Stop walking' : 'Walk around at her height'}<small>${walking ? 'Back to watching' : 'First person, with footsteps'}</small></button>
      <button type="button" class="ph-row${roaming ? ' on' : ''}" data-do="roam" aria-pressed="${roaming}">${roaming ? 'Stop flying, follow Nena' : 'Fly around freely'}</button>
      <h3>View</h3><div class="ph-chips" role="radiogroup" aria-label="Camera view">${[['follow', 'Follow Nena'], ['close', 'Close-up'], ['drift', 'Slow drift'], ['island', 'Whole island']].map(([v, l]) => `<button type="button" role="radio" aria-checked="${!walking && !roaming && api.getView() === v}" data-view="${v}">${l}</button>`).join('')}</div>
      <h3>Filter</h3><div class="ph-looks" role="radiogroup" aria-label="Picture style">${api.LOOKS.map(([v, l]) => `<button type="button" role="radio" aria-checked="${api.getLook() === v}" data-look="${v}"><i class="lk lk-${v}"></i>${l}</button>`).join('')}</div>
      <button type="button" class="ph-row" data-do="share">Copy a link to this view</button>`;
    pop.querySelector('[data-do=walk]').onclick = () => { api.toggleWalk(); close(); };
    pop.querySelector('[data-do=roam]').onclick = () => { if (api.isWalking()) api.toggleWalk(); api.toggleFreeCam(); close(); };
    pop.querySelector('[data-do=share]').onclick = () => api.shareView();
    for (const x of pop.querySelectorAll('[data-view]')) x.onclick = () => { if (api.isWalking()) api.toggleWalk(); api.setView(x.dataset.view); render(); };
    for (const x of pop.querySelectorAll('[data-look]')) x.onclick = () => { api.setLook(x.dataset.look); for (const y of pop.querySelectorAll('[data-look]')) y.setAttribute('aria-checked', String(y === x)); };
  };
  const open = () => { render(); pop.hidden = false; btn.setAttribute('aria-expanded', 'true'); btn.classList.add('on'); api.onOpen?.(); pop.querySelector('button')?.focus(); };
  const close = (refocus = false) => { if (pop.hidden) return; pop.hidden = true; btn.setAttribute('aria-expanded', 'false'); btn.classList.remove('on'); if (refocus) btn.focus(); };
  btn.onclick = () => (pop.hidden ? open() : close());
  addEventListener('keydown', e => { if (e.key === 'Escape' && !pop.hidden) { e.stopPropagation(); close(true); } }, true);
  addEventListener('pointerdown', e => { if (!pop.hidden && !pop.contains(e.target) && !btn.contains(e.target)) close(); });
  return { close };
}
