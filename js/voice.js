/* voice: text-to-speech narration (Web Speech API) + "Listen" on every chapter section */
(function () {
  const { $, $$, S } = App;
  const synth = window.speechSynthesis;
  const ok = !!(synth && typeof SpeechSynthesisUtterance !== 'undefined');
  let voice = null, gen = 0, keep = null;

  /* rank the browser's voices: neural / premium / Google first, novelty voices last */
  const JUNK = /Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Wobble|Fred|Good News|Jester|Junior|Organ|Superstar|Ralph|Trinoids|Whisper|Zarvox|Grandma|Grandpa|Rocko|Kathy/i;
  function score(v) {
    const n = v.name; let s = 0;
    if (/Natural|Neural|Online/i.test(n)) s += 50; if (/Premium/i.test(n)) s += 45; if (/Enhanced/i.test(n)) s += 35;
    if (/Google US English/i.test(n)) s += 30; else if (/Google UK English Female/i.test(n)) s += 26; else if (/Google/i.test(n)) s += 20;
    if (/Ava|Zoe|Evan|Allison|Samantha|Aria|Jenny|Guy|Emma|Andrew|Serena|Daniel|Karen|Moira/i.test(n)) s += 8;
    if (/en[-_]US/i.test(v.lang)) s += 5; else if (/en[-_](GB|AU|CA|IE)/i.test(v.lang)) s += 3;
    if (JUNK.test(n)) s -= 60; return s;
  }
  function pickVoice() {
    if (!ok) return;
    const vs = synth.getVoices(); if (!vs.length) return;
    const en = vs.filter(v => /^en[-_]/i.test(v.lang));
    voice = (en.length ? en : vs).slice().sort((a, b) => score(b) - score(a))[0];
  }
  if (ok) { pickVoice(); synth.addEventListener ? synth.addEventListener('voiceschanged', pickVoice) : (synth.onvoiceschanged = pickVoice); }

  /* make course notation pronounceable */
  const REPL = [
    [/\((?:W(?:eek)?\s?\d+|Worksheet|Quiz|E&N|Lab|Exam Jam|Figure|textbook)[^)]*\)/gi, ''],
    [/\be\.g\./gi, 'for example'], [/\bi\.e\./gi, 'that is'], [/\bvs\.?\b/gi, 'versus'], [/\betc\./gi, 'and so on'],
    [/→→/g, ' multi-determines '], [/⇒/g, ' so '], [/→/g, ' to '], [/←/g, ' from '], [/↔/g, ' and '],
    [/σ/g, ' sigma '], [/π/g, ' pi '], [/ρ/g, ' rho '], [/⋈/g, ' natural join '], [/⟕/g, ' left outer join '], [/⟖/g, ' right outer join '], [/⟗/g, ' full outer join '],
    [/×/g, ' times '], [/÷/g, ' divided by '], [/∪/g, ' union '], [/∩/g, ' intersect '], [/−/g, ' minus '], [/⁺/g, ' plus '],
    [/≥/g, ' at least '], [/≤/g, ' at most '], [/≠|<>/g, ' not equal to '], [/>=/g, ' at least '], [/<=/g, ' at most '],
    [/\bS#/g, 'S number'], [/\bP#/g, 'P number'], [/\(\*\)/g, ' star '], [/\b1:1\b/g, 'one to one'], [/\b1:N\b/g, 'one to N'], [/\bM:N\b/g, 'M to N'], [/\bN:1\b/g, 'N to one'],
    [/\bPKs?\b/g, m => m === 'PKs' ? 'primary keys' : 'primary key'], [/\bFKs?\b/g, m => m === 'FKs' ? 'foreign keys' : 'foreign key'], [/\bFDs\b/g, 'F Ds'],
    [/\bpsql\b/g, 'P S Q L'], [/\bACID\b/g, 'acid'], [/\bWAL\b/g, 'wall'], [/\bDBMS\b/g, 'D B M S'], [/\bER\b/g, 'E R'], [/\bRA\b/g, 'relational algebra'],
    [/&/g, ' and '], [/[•▶◀▸✓✗⚠·]/g, ' '], [/\s+/g, ' ']
  ];
  function speakable(t) { let s = String(t); REPL.forEach(([a, b]) => { s = s.replace(a, b); }); return s.trim(); }

  /* split one chunk further so no utterance is long (Chrome stops long ones) */
  function pieces(text) {
    const s = speakable(text); if (s.length <= 200) return s ? [s] : [];
    const out = []; let rest = s;
    while (rest.length > 200) {
      let cut = -1; for (const sep of ['. ', '; ', ': ', ', ', ' ']) { const k = rest.lastIndexOf(sep, 190); if (k > 60) { cut = k + 1; break; } }
      if (cut < 0) cut = 190; out.push(rest.slice(0, cut).trim()); rest = rest.slice(cut);
    }
    if (rest.trim()) out.push(rest.trim()); return out;
  }
  /* split prose into sentences (for captions and section reading) */
  function sentences(text) {
    return String(text).replace(/\s+/g, ' ').match(/[^.!?]+(?:[.!?]+(?=\s|$)|$)/g)?.map(x => x.trim()).filter(Boolean) || [];
  }

  const rate = () => +S.get('vrate', 1) || 1;
  /* recorded narration (js/lesson-audio.js): one MP3 per lesson, [start, end] of each sentence per scene */
  const au = typeof Audio !== 'undefined' ? new Audio() : null; if (au) au.preload = 'auto';
  let tick = null;
  const recorded = o => { const t = o && o.track && (App.LESSON_AUDIO || {})[o.track.lesson]; return au && t && t.cues[o.track.scene] ? t : null; };
  function playRecorded(t, o, my, res, fallback) {
    const cues = t.cues[o.track.scene]; let k = Math.min(o.from || 0, cues.length - 1);
    const src = new URL(t.src, location.href).href;
    const fail = () => { if (my === gen) fallback(); };
    const start = () => {
      if (my !== gen) return res('stopped');
      if (App.Podcast && App.Podcast.audio && !App.Podcast.audio.paused) App.Podcast.audio.pause();
      try { au.currentTime = cues[k][0]; } catch (e) { return fail(); }
      au.playbackRate = rate(); au.preservesPitch = true;
      o.onchunk && o.onchunk(k);
      au.play().then(() => {
        clearInterval(tick);
        tick = setInterval(() => {
          if (my !== gen) { clearInterval(tick); return res('stopped'); }
          while (k < cues.length - 1 && au.currentTime >= cues[k + 1][0] - 0.05) { k++; o.onchunk && o.onchunk(k); }
          if (au.ended || au.currentTime >= cues[cues.length - 1][1] - 0.02) { clearInterval(tick); au.pause(); res('done'); }
        }, 60);
      }).catch(fail);
    };
    if (au.src === src && au.readyState >= 1) return start();
    au.addEventListener('loadedmetadata', start, { once: true });
    au.addEventListener('error', fail, { once: true });
    au.src = src; au.load();
  }
  /* browser speech: speak chunks in order */
  function speech(chunks, o, my, res) {
    let i = o.from || 0;
    const nextChunk = () => {
      if (my !== gen) return res('stopped');
      if (i >= chunks.length) return res('done');
      const k = i++; o.onchunk && o.onchunk(k);
      const parts = pieces(chunks[k]);
      if (!ok || o.silent) {
        const words = String(chunks[k]).split(/\s+/).length;
        setTimeout(() => nextChunk(), Math.max(1400, words * 400 / rate()));
        return;
      }
      let p = 0;
      const say = () => {
        if (my !== gen) return res('stopped');
        if (p >= parts.length) return nextChunk();
        const u = new SpeechSynthesisUtterance(parts[p++]); keep = u;
        if (voice) u.voice = voice; u.lang = voice ? voice.lang : 'en-US'; u.rate = rate(); u.pitch = 1;
        u.onend = say; u.onerror = () => { if (my !== gen) res('stopped'); else say(); };
        synth.speak(u);
      };
      say();
    };
    nextChunk();
  }
  /* play chunks in order (recorded audio when o.track names a recorded lesson scene); resolves 'done' or 'stopped' */
  function play(chunks, o) {
    o = o || {}; const my = ++gen; if (ok) synth.cancel(); if (au) au.pause(); clearInterval(tick);
    return new Promise(res => {
      const t = !o.silent && recorded(o);
      if (t) playRecorded(t, o, my, res, () => speech(chunks, o, my, res)); else speech(chunks, o, my, res);
    });
  }
  function stop() { gen++; if (ok) synth.cancel(); if (au) au.pause(); clearInterval(tick); }

  App.Voice = { ok, play, stop, speakable, sentences, rate, setRate: r => S.set('vrate', r), has: id => !!(au && (App.LESSON_AUDIO || {})[id]) };

  /* ---------- Listen: read a chapter section aloud ---------- */
  const SKIP = '.lab,.q,.stepper,.match,table,pre,.qz,.chips,.sechead,.lessonCard,.player,.svgbox,.tabs,.refs';
  function blocks(sec) {
    const cand = $$('h3, h4, p, li, .def, .trap, .why, .okbox, .badbox, .note', sec).filter(el => !el.closest(SKIP));
    const set = new Set(cand);
    return cand.filter(el => { for (let a = el.parentElement; a && a !== sec; a = a.parentElement) if (set.has(a)) return false; return true; })
      .map(el => {
        const c = el.cloneNode(true); $$('.refs,button,code.skip', c).forEach(x => x.remove());
        const lead = c.firstElementChild; // a bold term at the start ("Insertion anomaly …") gets a pause after it
        if (lead && /^(B|STRONG)$/.test(lead.tagName) && c.textContent.trim().startsWith(lead.textContent.trim()) && !/[.:!?]$/.test(lead.textContent.trim())) lead.append('.');
        const pre = el.classList.contains('trap') ? 'Exam trap. ' : el.classList.contains('why') ? 'Why: ' : '';
        return { el, text: pre + c.textContent.replace(/\s+/g, ' ').replace(/\s+([.,;:!?])/g, '$1').trim() };
      })
      .filter(b => b.text.length > 1);
  }
  let active = null;
  function quiet() {
    stop();
    if (active) { active.btn.classList.remove('on'); active.btn.innerHTML = '🔊 Listen'; $$('.reading').forEach(x => x.classList.remove('reading')); active = null; }
  }
  async function listen(sec, btn) {
    quiet();
    const bl = blocks(sec); if (!bl.length) { App.toast('Nothing to read in this section'); return; }
    const me = active = { btn };
    btn.classList.add('on'); btn.innerHTML = '■ Stop';
    const head = $('h2', sec);
    const chunks = [head ? head.textContent + '.' : ''].concat(bl.map(b => b.text));
    const r = await play(chunks, {
      onchunk: k => {
        $$('.reading').forEach(x => x.classList.remove('reading'));
        const b = bl[k - 1]; if (!b) return; b.el.classList.add('reading');
        const rc = b.el.getBoundingClientRect(); if (rc.top < 70 || rc.bottom > innerHeight - 20) b.el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
    });
    if (active === me) { quiet(); if (r === 'done') App.toast('Finished reading the section'); }
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-listen]'); if (!b) return;
    if (active && active.btn === b) { quiet(); return; }
    listen(b.closest('.sec'), b);
  });
  App.afterRoute.push((page, name, ch) => {
    quiet();
    if (!ch || !ok) return;
    $$('.sec', page).forEach(sec => { const box = $('.secbtns', sec); if (box) box.insertAdjacentHTML('afterbegin', '<button class="btn sm listen" data-listen title="Read this section aloud">🔊 Listen</button>'); });
  });
  window.addEventListener('beforeunload', () => stop());
})();
