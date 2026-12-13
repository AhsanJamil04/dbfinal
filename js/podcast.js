/* podcast: Bedtime Databases, one recorded audio episode per night before the exam (Thursday to Saturday) plus three bonus episodes (a slower one on the ER model, a half hour on transactions for the car, and a half-hour whole-course warm-up for the trip to the exam), with a synced transcript,
   chapters, a sleep timer, lock-screen controls and a dim night mode. Audio is in audio/bedtime-<id>.mp3. */
(function () {
  const { $, $$, S, esc } = App;
  const EPS = App.PODCAST || [], TIMES = App.PODCAST_TIMES || {};
  const au = new Audio(); au.preload = 'none';
  let cur = null, ui = null, sleep = null, lastSave = 0;

  const src = ep => `audio/bedtime-${ep.id}.mp3${TIMES[ep.id] ? '?v=' + Math.round(TIMES[ep.id].dur * 10) : ''}`; // ?v changes when an episode is re-recorded, so saved offline copies refresh
  App.podcastSrc = src;
  const clock = s => { s = Math.max(0, Math.floor(s || 0)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; };
  const mins = ep => TIMES[ep.id] ? Math.round(TIMES[ep.id].dur / 60) : null;
  const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const tonight = () => { const t = ymd(new Date()); return EPS.find(e => e.date === t) || (t < (EPS[0] || {}).date ? EPS[0] : null); };
  const cues = ep => (TIMES[ep.id] || {}).cues || [];
  const segStarts = ep => { const out = []; cues(ep).forEach(c => { if (out[c[0]] === undefined) out[c[0]] = c[0] ? Math.max(0, c[3] - 3.2) : 0; }); return out; };
  const cueAt = (ep, t) => { const c = cues(ep); let i = -1; for (let k = 0; k < c.length && c[k][3] <= t + 0.35; k++) i = k; return i; };
  const segAt = (ep, t) => { const s = segStarts(ep); let i = 0; s.forEach((x, k) => { if (x <= t) i = k; }); return i; };
  const pos = id => (S.map('pod')[id] || {});

  function save(force) {
    if (!cur || (!force && Date.now() - lastSave < 4000)) return;
    lastSave = Date.now();
    const d = au.duration || (TIMES[cur.id] || {}).dur || 0, done = pos(cur.id).done || (d && au.currentTime > d - 25);
    S.put('pod', cur.id, { t: Math.round(au.currentTime), done: !!done });
  }
  function load(ep, at) {
    if (cur && cur.id === ep.id) return;
    save(true); cur = ep; au.src = src(ep); au.playbackRate = +S.get('podrate', 1);
    const p = pos(ep.id), d = (TIMES[ep.id] || {}).dur || 0, t = at !== undefined ? at : (p.t > 10 && p.t < d - 20 ? p.t : 0);
    if (t) au.addEventListener('loadedmetadata', () => { au.currentTime = t; }, { once: true });
    if ('mediaSession' in navigator && window.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({ title: `${ep.night}: ${ep.title}`, artist: 'Bedtime Databases', album: 'CIS*3530 final exam' });
  }
  function play(ep, at) {
    load(ep, at);
    if (at !== undefined) au.currentTime = at;
    au.playbackRate = +S.get('podrate', 1);
    const p = au.play(); if (p && p.catch) p.catch(() => {});
  }
  const toggle = () => { if (!cur) return play(tonight() || EPS[0]); if (au.paused) play(cur); else au.pause(); };
  const skip = s => { if (cur) au.currentTime = Math.max(0, Math.min((au.duration || 1e9) - 0.5, au.currentTime + s)); };
  const jumpSeg = dir => { if (!cur) return; const s = segStarts(cur), i = segAt(cur, au.currentTime); const k = dir < 0 && au.currentTime - s[i] > 4 ? i : i + dir; if (s[k] !== undefined) au.currentTime = s[k]; };

  /* ---------- sleep timer: fades out over the last 20 seconds ---------- */
  function setSleep(v) {
    au.volume = 1;
    if (v === 'off') sleep = null;
    else if (v === 'seg') sleep = { seg: true };
    else if (v === 'ep') sleep = { ep: true };
    else sleep = { end: Date.now() + +v * 60000 };
    draw();
  }
  function sleepTick() {
    if (!sleep || !cur || au.paused) return;
    let left;
    if (sleep.end) left = (sleep.end - Date.now()) / 1000;
    else if (sleep.seg) { const s = segStarts(cur), n = s[segAt(cur, au.currentTime) + 1]; left = n === undefined ? au.duration - au.currentTime : (n - au.currentTime) / au.playbackRate; }
    else return;
    if (left <= 0) { au.pause(); au.volume = 1; sleep = null; save(true); draw(); }
    else au.volume = Math.max(0.05, Math.min(1, left / (sleep.seg ? 3 : 20)));
  }
  setInterval(sleepTick, 1000);
  const sleepLabel = () => !sleep ? '' : sleep.end ? `sleeps in ${clock((sleep.end - Date.now()) / 1000)}` : sleep.seg ? 'sleeps at the end of this part' : 'stops at the end';

  /* ---------- events ---------- */
  au.addEventListener('timeupdate', () => { sleepTick(); save(); tick(); });
  ['play', 'pause', 'loadedmetadata', 'ratechange', 'waiting', 'playing'].forEach(e => au.addEventListener(e, () => { if (e === 'pause') save(true); draw(); }));
  au.addEventListener('ended', () => { S.put('pod', cur.id, { t: 0, done: true }); sleep = null; draw(); });
  au.addEventListener('error', () => { if (cur && au.src) App.toast(`Couldn't load the audio for ${cur.night}. Check your connection, or use Download MP3.`); });
  if ('mediaSession' in navigator) {
    const h = { play: () => toggle(), pause: () => au.pause(), seekbackward: () => skip(-15), seekforward: () => skip(30), previoustrack: () => jumpSeg(-1), nexttrack: () => jumpSeg(1) };
    Object.keys(h).forEach(k => { try { navigator.mediaSession.setActionHandler(k, h[k]); } catch (e) { } });
  }

  /* ---------- the floating mini player on other pages ---------- */
  const mini = document.createElement('div'); mini.className = 'podmini'; mini.hidden = true;
  mini.innerHTML = '<button class="bd-mb" data-pm="toggle" aria-label="Play or pause"></button><a href="#podcast" data-pm="open"></a>';
  document.body.appendChild(mini);
  mini.addEventListener('click', e => {
    if (e.target.closest('[data-pm="toggle"]')) return toggle();
    if (ui && document.body.contains(ui.root) && e.target.closest('[data-pm="open"]')) { e.preventDefault(); $('[data-pplayer]', ui.root).scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  });

  function tick() {
    if (!cur) return;
    const t = au.currentTime, d = au.duration || (TIMES[cur.id] || {}).dur || 0;
    if (ui && document.body.contains(ui.root)) {
      $('[data-pt]', ui.root).textContent = clock(t); $('[data-pd]', ui.root).textContent = '-' + clock((d - t) / (au.playbackRate || 1));
      const r = $('[data-pseek]', ui.root); if (!ui.drag) r.value = d ? Math.round(1000 * t / d) : 0;
      r.style.setProperty('--p', (d ? 100 * t / d : 0) + '%');
      const si = segAt(cur, t); $('[data-pseg]', ui.root).textContent = `Part ${si + 1} of ${cur.segs.length}: ${cur.segs[si].t}`;
      $$('[data-pch]', ui.root).forEach((b, k) => b.classList.toggle('on', k === si));
      const ci = cueAt(cur, t);
      if (ci !== ui.ci) {
        ui.ci = ci; $$('.bd-cue.now', ui.root).forEach(x => x.classList.remove('now'));
        const el = $(`[data-cue="${ci}"]`, ui.root);
        if (el) { el.classList.add('now'); if (S.get('podfollow', true) && !ui.night && Date.now() - (ui.userScroll || 0) > 6000) { const r2 = el.getBoundingClientRect(); if (r2.top < 90 || r2.bottom > innerHeight - 140) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } }
        const nl = $('[data-nline]', ui.root); if (nl) nl.innerHTML = el ? el.innerHTML : '';
      }
      const nt = $('[data-nleft]', ui.root); if (nt) nt.textContent = `${clock((d - t) / (au.playbackRate || 1))} left${sleep ? ' · ' + sleepLabel() : ''}`;
      const sl = $('[data-psl]', ui.root); if (sl) sl.textContent = sleepLabel();
      const s2 = $('[data-pseg2]', ui.root); if (s2) s2.textContent = `${cur.night} · part ${si + 1} of ${cur.segs.length}`;
    }
    if (!mini.hidden) $('a', mini).textContent = `☾ ${cur.night} · ${clock(t)} / ${clock(d)}`;
  }
  function draw() {
    const onPage = ui && document.body.contains(ui.root);
    mini.hidden = !cur || (au.paused && !au.currentTime) || (onPage && (ui.pvis || ui.night));
    $('.bd-mb', mini).textContent = au.paused ? '▶' : '❚❚';
    if (onPage) {
      const playing = cur && !au.paused;
      $$('[data-pplay]', ui.root).forEach(b => { b.textContent = playing ? '❚❚' : '▶'; b.setAttribute('aria-label', playing ? 'Pause' : 'Play'); });
      $$('[data-ep]', ui.root).forEach(card => {
        const ep = EPS.find(x => x.id === card.dataset.ep), p = pos(ep.id), on = cur && cur.id === ep.id;
        card.classList.toggle('on', !!on);
        $('[data-epplay]', card).textContent = on && playing ? '❚❚ Pause' : on && au.currentTime > 1 ? '▶ Resume' : p.t > 10 && !p.done ? `▶ Resume at ${clock(p.t)}` : p.done ? '▶ Play again' : '▶ Play';
        const d = (TIMES[ep.id] || {}).dur || 1, sh = on ? au.currentTime : p.done ? d : (p.t || 0);
        $('.bd-bar i', card).style.width = Math.min(100, 100 * sh / d) + '%';
      });
      $('[data-pname]', ui.root).textContent = cur ? `${cur.night}: ${cur.title}` : 'Choose an episode';
      $('[data-prate]', ui.root).value = String(S.get('podrate', 1));
      if (!sleep) $('[data-psleep]', ui.root).value = 'off';
      if (cur && ui.shown !== cur.id) { ui.shown = cur.id; ui.ci = null; $('[data-ptx]', ui.root).innerHTML = transcript(cur); $('[data-pchs]', ui.root).innerHTML = chapters(cur); }
    }
    tick();
  }

  /* ---------- page ---------- */
  function transcript(ep) {
    let i = 0;
    return ep.segs.map((s, si) => {
      const head = si ? `<h3 class="bd-cue bd-title" data-cue="${i++}" data-seek="${i - 1}">${esc(s.t)}</h3>` : `<h3 class="bd-title">${esc(s.t)}</h3>`;
      return head + s.lines.map(l => typeof l === 'string' ? `<p class="bd-cue" data-cue="${i}" data-seek="${i++}">${esc(l)}</p>`
        : `<p class="bd-cue bd-q" data-cue="${i}" data-seek="${i++}"><b>Question.</b> ${esc(l.q)}</p><p class="bd-think">Pause and answer in your head.</p><p class="bd-cue bd-a" data-cue="${i}" data-seek="${i++}"><b>Answer.</b> ${esc(l.a)}</p>`).join('');
    }).join('');
  }
  const chapters = ep => segStarts(ep).map((t, k) => `<button class="bd-ch" data-pch="${k}"><span>${clock(t)}</span>${esc(ep.segs[k].t)}</button>`).join('');
  function card(ep, isTonight) {
    return `<div class="bd-card" id="pod-${ep.id}" data-ep="${ep.id}"><div class="bd-top"><span class="bd-night">${esc(ep.night)}</span>${isTonight ? '<span class="tag hot">tonight</span>' : ''}${ep.tag ? `<span class="tag">${esc(ep.tag)}</span>` : ''}<span class="refs">${mins(ep) ? mins(ep) + ' min' : ''}</span></div>
      <h3>${esc(ep.title)}</h3><p>${esc(ep.blurb)}</p><p class="refs">${ep.segs.slice(1, -1).map(s => esc(s.t)).join(' · ')}</p>
      <div class="bd-bar"><i></i></div><div class="row"><button class="btn pri" data-epplay="${ep.id}">▶ Play</button><a class="btn sm" href="${src(ep)}" download="Bedtime Databases - ${esc(ep.night)}.mp3">Download MP3</a></div></div>`;
  }

  App.tool({
    id: 'podcast', title: 'Bedtime podcast',
    render: () => {
      const tn = tonight();
      return `<div class="crumb">Audio · one episode for each night before the exam</div><h1>Bedtime Databases</h1>
      <p class="lede">Three calm audio episodes, one for each night before Sunday's exam, each going over that day's part of the study plan: Thursday is tables, algebra and SQL; Friday is design and transactions; Saturday is constraints, triggers, security and recovery, then the reminders that earn marks. There's also a slower bonus episode on just the ER model, read at a gentler pace for falling asleep to on any night, and a bonus on transactions made for the car: about half an hour at a normal pace, with questions to answer out loud. And on exam morning, <b>On the way to the exam</b> is a half-hour warm-up for the trip there: the whole course one last time, in exam order. Press play, lock your phone and put it down: it keeps playing with the screen off. Every few minutes a second voice asks a quick question, then pauses so you can answer in your head.</p>
      ${tn ? '' : '<p class="panel">No episode tonight: it is exam day or later. All the episodes are still here to replay.</p>'}
      <div class="bd-player" data-pplayer><div class="bd-now"><div><div class="refs" data-pseg></div><b data-pname></b></div><span class="refs" data-psl></span></div>
        <div class="bd-seek"><span data-pt>0:00</span><input type="range" min="0" max="1000" value="0" data-pseek aria-label="Position in episode"><span data-pd>-0:00</span></div>
        <div class="bd-ctl"><button class="btn" data-pprev aria-label="Previous part">⏮</button><button class="btn" data-pskip="-15" aria-label="Back 15 seconds">−15s</button><button class="btn pri bd-big" data-pplay aria-label="Play">▶</button><button class="btn" data-pskip="30" aria-label="Forward 30 seconds">+30s</button><button class="btn" data-pnext aria-label="Next part">⏭</button></div>
        <div class="bd-ctl bd-opts"><label>Speed <select data-prate>${[0.85, 0.9, 1, 1.1, 1.25, 1.5].map(r => `<option value="${r}">${r}×</option>`).join('')}</select></label>
          <label>Sleep timer <select data-psleep><option value="off">Off</option><option value="10">10 min</option><option value="20">20 min</option><option value="30">30 min</option><option value="45">45 min</option><option value="seg">End of this part</option><option value="ep">End of episode</option></select></label>
          <button class="btn sm" data-pnight>☾ Night mode</button></div></div>
      <div class="bd-grid">${EPS.map(ep => card(ep, tn && tn.id === ep.id && tn.date === ymd(new Date()))).join('')}</div>
      <div class="bd-two"><div><h2>Transcript</h2><label class="refs bd-follow"><input type="checkbox" data-pfollow> Follow along as it plays</label><div class="bd-tx" data-ptx><p class="refs">Choose an episode to see its transcript. Tap any line to jump there.</p></div></div>
        <aside><h2>Parts</h2><div class="bd-chs" data-pchs></div><div class="panel"><h4>Listening tips</h4><ul class="tight"><li>Turn your screen brightness down, or use Night mode.</li><li>Use the sleep timer if you tend to drift off.</li><li>It remembers where you stopped, so you can finish tomorrow.</li><li>On a podcast app? Download the MP3.</li></ul></div></aside></div>
      <div class="bd-nightv" data-pnightv hidden><button class="bd-nx" data-pnightx aria-label="Leave night mode">×</button><div class="bd-nin"><div class="refs" data-pseg2></div><div class="bd-nl" data-nline></div><button class="bd-nb" data-pplay aria-label="Play">▶</button><div class="refs" data-nleft></div></div></div>`;
    },
    mount(page) {
      ui = { root: page, ci: null, shown: null, pvis: true };
      if (window.IntersectionObserver) new IntersectionObserver(es => { ui.pvis = es[0].isIntersecting; draw(); }).observe($('[data-pplayer]', page));
      const tn = tonight();
      if (!cur && tn) load(tn);
      $('[data-pfollow]', page).checked = S.get('podfollow', true);
      page.addEventListener('click', e => {
        const b = e.target.closest('button,[data-seek]'); if (!b) return;
        if (b.dataset.epplay) { const ep = EPS.find(x => x.id === b.dataset.epplay); if (cur && cur.id === ep.id && !au.paused) au.pause(); else { play(ep); $('[data-pplayer]', page).scrollIntoView({ block: 'center', behavior: 'smooth' }); } }
        else if (b.hasAttribute('data-pplay')) toggle();
        else if (b.dataset.pskip) skip(+b.dataset.pskip);
        else if (b.hasAttribute('data-pprev')) jumpSeg(-1);
        else if (b.hasAttribute('data-pnext')) jumpSeg(1);
        else if (b.dataset.pch !== undefined) { if (!cur) return; au.currentTime = segStarts(cur)[+b.dataset.pch]; if (au.paused) play(cur); }
        else if (b.dataset.seek !== undefined) { if (!cur) return; au.currentTime = Math.max(0, cues(cur)[+b.dataset.seek][3] - 0.3); if (au.paused) play(cur); }
        else if (b.hasAttribute('data-pnight')) { ui.night = true; $('[data-pnightv]', page).hidden = false; document.documentElement.classList.add('podnight'); ui.ci = null; tick(); }
        else if (b.hasAttribute('data-pnightx')) { ui.night = false; $('[data-pnightv]', page).hidden = true; document.documentElement.classList.remove('podnight'); }
        else return;
        draw();
      });
      const seek = $('[data-pseek]', page);
      seek.addEventListener('input', () => { ui.drag = true; const d = au.duration || (cur && (TIMES[cur.id] || {}).dur) || 0; $('[data-pt]', page).textContent = clock(d * seek.value / 1000); seek.style.setProperty('--p', seek.value / 10 + '%'); });
      seek.addEventListener('change', () => { ui.drag = false; if (!cur) return; const d = au.duration || (TIMES[cur.id] || {}).dur || 0; au.currentTime = d * seek.value / 1000; });
      page.addEventListener('change', e => {
        if (e.target.matches('[data-prate]')) { S.set('podrate', +e.target.value); au.playbackRate = +e.target.value; }
        else if (e.target.matches('[data-psleep]')) setSleep(e.target.value);
        else if (e.target.matches('[data-pfollow]')) S.set('podfollow', e.target.checked);
        draw();
      });
      ['wheel', 'touchmove'].forEach(ev => page.addEventListener(ev, () => { ui.userScroll = Date.now(); }, { passive: true }));
      draw();
    }
  });
  App.afterRoute.push((page, name) => { if (name !== 'podcast') { document.documentElement.classList.remove('podnight'); if (ui) ui.night = false; } draw(); });

  (function () { const t = App.tools.pop(), i = App.tools.findIndex(x => x.id === 'watch'); App.tools.splice(i >= 0 ? i + 1 : App.tools.length, 0, t); })();
  App.Podcast = { tonight, play, toggle, audio: au };
  App.addIndex({ t: 'Audio episodes to fall asleep to', sub: 'Bedtime podcast', txt: 'bedtime podcast audio listen sleep night episode mp3 download', r: 'podcast', el: '' });
  EPS.forEach(ep => App.addIndex({ t: `Bedtime podcast: ${ep.night}`, sub: ep.title, txt: ['bedtime podcast audio', ep.night, ep.title, ep.blurb, ...ep.segs.map(s => s.t)].join(' ').toLowerCase(), r: 'podcast', el: 'pod-' + ep.id }));
})();
