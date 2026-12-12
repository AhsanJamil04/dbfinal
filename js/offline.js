/* offline: registers sw.js, keeps the site's own files saved on every visit, and the "Use offline" page that saves
   the audio too (lessons + podcast) so the whole site works in airplane mode, iPhone included. */
(function () {
  const { $, esc, toast } = App;
  const C = 'cis3530-offline';
  const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  const can = 'serviceWorker' in navigator && 'caches' in window && (location.protocol === 'https:' || local);
  let reg = null, busy = false, failed = false;

  const FONTS = ['inter', 'intertight', 'jetbrainsmono'].flatMap(f => ['latin', 'latin-ext', 'greek'].map(s => `fonts/${f}-${s}.woff2`));
  const core = () => ['./', 'index.html',
    ...[...document.querySelectorAll('script[src]')].map(s => s.getAttribute('src')),
    ...[...document.querySelectorAll('link[rel=stylesheet][href]')].map(l => l.getAttribute('href')),
    ...FONTS].filter(u => !/^https?:/.test(u));
  const audio = () => [...Object.values(App.LESSON_AUDIO || {}).map(a => a.src), ...(App.PODCAST || []).map(e => App.podcastSrc ? App.podcastSrc(e) : `audio/bedtime-${e.id}.mp3`)];
  const abs = u => new URL(u, location.href).href;
  const mb = n => (n / 1048576).toFixed(n > 10485760 ? 0 : 1) + ' MB';

  async function missing(list) {
    const c = await caches.open(C), out = [];
    for (const u of list) if (!(await c.match(abs(u)))) out.push(u);
    return out;
  }
  async function save(list, onstep) {
    const c = await caches.open(C); let i = 0, bytes = 0;
    for (const u of list) {
      const res = await fetch(abs(u), { cache: 'reload' });
      if (!res.ok) throw new Error(`${u}: ${res.status}`);
      const b = await res.clone().blob(); bytes += b.size;
      await c.put(abs(u), res);
      onstep && onstep(++i, list.length, bytes, u);
    }
    const keep = new Set(audio().map(abs));
    for (const req of await c.keys()) if (/\.mp3$/.test(new URL(req.url).pathname) && !keep.has(req.url)) await c.delete(req); // old recordings
    return bytes;
  }
  async function status() {
    if (!can || failed) return { can: false };
    const all = [...core(), ...audio()], miss = await missing(all), aud = audio(), audMiss = miss.filter(u => aud.includes(u));
    let used = 0; try { used = (await navigator.storage.estimate()).usage || 0; } catch (e) { }
    return { can: true, ready: !miss.length, coreOk: !miss.some(u => !aud.includes(u)), aud: aud.length, audOk: aud.length - audMiss.length, used };
  }

  if (can) {
    navigator.serviceWorker.register('sw.js').then(r => { reg = r; return navigator.serviceWorker.ready; })
      .then(() => setTimeout(() => missing(core()).then(m => m.length && save(m)).catch(() => { }), 2500))
      .catch(() => { failed = true; if (location.hash === '#offline') App.route(); });
  }

  /* ---------- the page ---------- */
  function panel(st) {
    if (!st.can) return `<div class="panel off-st"><b>Offline saving isn't available here.</b><p style="margin:6px 0 0">It needs the site's real web address in Safari, Chrome or Edge, not a preview or a downloaded copy. Open the site's normal web address and come back to this page.</p></div>`;
    const pct = Math.round(100 * st.audOk / (st.aud || 1));
    return `<div class="panel off-st ${st.ready ? 'ok' : ''}">
      <div class="off-big">${st.ready ? '✓ Ready for airplane mode' : st.coreOk ? 'Pages saved, audio not yet' : 'Not saved yet'}</div>
      <p class="refs" style="margin:4px 0 10px">Pages, quizzes, drills and the SQL and algebra playgrounds: ${st.coreOk ? 'saved' : 'not saved'} · Recordings: ${st.audOk} of ${st.aud}${st.used ? ` · ${mb(st.used)} used on this device` : ''}</p>
      <div class="bar"><i id="offBar" style="width:${st.ready ? 100 : pct}%"></i></div>
      <p id="offMsg" class="refs" style="margin:8px 0 12px" aria-live="polite"></p>
      <div class="row"><button class="btn ${st.ready ? '' : 'pri'}" id="offSave">${st.ready ? 'Update the offline copy' : '✈ Save everything for offline (about 55 MB)'}</button></div></div>`;
  }
  async function draw() { const el = $('#offPanel'); if (el) el.innerHTML = panel(await status()); }

  async function run() {
    if (busy) return; busy = true;
    const btn = $('#offSave'), msg = $('#offMsg'), bar = $('#offBar');
    if (btn) { btn.disabled = true; btn.textContent = 'Saving… keep this page open'; }
    try { navigator.storage && navigator.storage.persist && await navigator.storage.persist(); } catch (e) { }
    const list = [...core(), ...audio()];
    try {
      await save(list, (i, n, bytes, u) => {
        if (bar) bar.style.width = Math.round(100 * i / n) + '%';
        if (msg) msg.textContent = `Saved ${i} of ${n} files (${mb(bytes)}). ${/\.mp3$/.test(u) ? 'Recordings take the longest.' : ''}`;
      });
      toast('Saved. The site now works in airplane mode.');
    } catch (e) {
      console.error(e); toast('Saving stopped: check the connection and tap Save again. It picks up where it left off.');
    }
    busy = false; draw();
  }
  document.addEventListener('click', e => { if (e.target.closest('#offSave')) run(); });

  App.tool({
    id: 'offline', title: 'Use offline (plane)', render() {
      setTimeout(draw, 0);
      return `<div class="crumb">Study tools · Offline</div><h1>Use it on a plane</h1>
        <p class="lede">Save the whole site on your phone or laptop while you have Wi-Fi. After that it works with no connection: every chapter, quiz, drill, the mock exam, the SQL and algebra playgrounds, the video lessons and the bedtime podcast.</p>
        <div id="offPanel"><div class="panel"><p class="refs" style="margin:0">Checking what is saved…</p></div></div>
        <h2>iPhone, step by step</h2>
        <ol class="off-steps">
          <li><b>On Wi-Fi, open this site in Safari.</b> Stay on this page.</li>
          <li><b>Tap “Save everything for offline”.</b> Keep the screen on and Safari open until it says <i>Ready for airplane mode</i>. That takes about a minute on good Wi-Fi.</li>
          <li><b>Test it before the flight.</b> Turn on Airplane Mode, close the tab, then open the site again from Safari's history or a bookmark (tap the share button, then <i>Add Bookmark</i>). Play a few seconds of a video lesson to check the audio.</li>
          <li><b>On the plane:</b> open it the same way. Everything works the same as on Wi-Fi.</li>
        </ol>
        <details class="panel"><summary><b>Want it as an app icon on the home screen?</b></summary>
          <p>Tap the share button, then <i>Add to Home Screen</i>. iPhones give a home-screen icon its own separate storage, so <b>open it from the new icon and tap Save on this page again</b> inside it. Then test that icon in Airplane Mode.</p></details>
        <details class="panel"><summary><b>Laptop, Android, and other notes</b></summary><ul class="tight">
          <li>The same button works in Chrome, Edge, Safari and Firefox on a laptop or Android phone. Open the site's address normally afterwards, with no connection.</li>
          <li>Ticks, flashcard progress and quiz scores are kept on the device you use, so use the same device and browser on the plane.</li>
          <li>The <i>Listen</i> buttons on chapter pages use the phone's own voice. The video lessons and the podcast use the saved recordings.</li>
          <li>If you change something on the site later, open this page on Wi-Fi and tap <i>Update the offline copy</i>.</li></ul></details>`;
    }
  });
  (function () { const t = App.tools.pop(), i = App.tools.findIndex(x => x.id === 'plan'); App.tools.splice(i >= 0 ? i + 1 : App.tools.length, 0, t); })();
  App.addIndex({ t: 'Use the site offline, on a plane', sub: 'Offline', txt: 'offline plane airplane flight download save iphone no wifi no internet without connection', r: 'offline' });
})();
