/* plan: the study plan page (from Wednesday night to the exam), the home-page strip and day list, tick-offs in S 'plan' */
(function () {
  const { $, $$, S, esc } = App;
  const DAYS = App.PLAN || [];
  const EXAM_END = new Date('2026-12-13T10:30:00-05:00');
  const pad = n => String(n).padStart(2, '0');
  const all = [];
  DAYS.forEach((d, di) => d.blocks.forEach(b => b.tasks.forEach(k => all.push({ id: k[0], text: k[1], go: k[2], min: k[3], core: !!k[4], bed: !!b.bed, day: d, di, blk: b }))));
  const done = id => !!S.map('plan')[id];
  const setDone = (id, on) => S.put('plan', id, on ? 1 : null);
  const epOf = t => (App.PODCAST || []).find(e => t.go && e.id === t.go.split('|pod-')[1]);
  const label = t => t.bed ? `☾ Bedtime episode: ${esc((epOf(t) || {}).title || 'tonight\'s episode')}` : esc(t.text);

  /* clock: the plan's "day" rolls over at 4am, so 1am still counts as the night before */
  const clock = () => new Date(Date.now() - 4 * 36e5);
  const dayKey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  function todayIdx() {
    const k = dayKey(clock()); const i = DAYS.findIndex(d => d.date === k);
    if (i >= 0) return i; return k < DAYS[0].date ? 0 : DAYS.length - 1;
  }
  const mins = s => { const [h, m] = s.split(':').map(Number); return (h < 4 ? h + 24 : h) * 60 + m; };
  const fmt = s => { const [h, m] = s.split(':').map(Number); return `${(h % 12) || 12}:${pad(m)}${h < 12 ? 'am' : 'pm'}`; };
  const range = b => b.to ? `${fmt(b.from)}–${fmt(b.to)}` : fmt(b.from);
  function isNow(d, b) {
    if (dayKey(clock()) !== d.date) return false;
    const n = new Date(), m = n.getHours() * 60 + n.getMinutes() + (n.getHours() < 4 ? 1440 : 0);
    return m >= mins(b.from) && m < (b.to ? mins(b.to) : mins(b.from) + 60);
  }
  const hm = m => m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? ' ' + pad(m % 60) + 'm' : ''}` : `${m} min`;
  const study = list => list.filter(t => !t.bed).reduce((n, t) => n + t.min, 0);

  function next() {
    const ti = todayIdx(), open = t => !done(t.id);
    return all.find(t => t.di === ti && open(t)) || all.find(t => t.di > ti && open(t)) || all.find(open) || null;
  }
  const left = () => { const ti = todayIdx(); return all.filter(t => t.di < ti && !done(t.id) && !t.bed); };

  /* ---------- fragments (re-rendered after every tick) ---------- */
  const row = t => `<li class="pl-t ${done(t.id) ? 'done' : ''}" data-plrow="${t.id}"><label><input type="checkbox" data-pltick="${t.id}" ${done(t.id) ? 'checked' : ''}><span>${t.core ? '<b class="pl-star" title="Must-do">★</b> ' : ''}${label(t)}</span></label>${t.min ? `<span class="pl-min">${t.min} min</span>` : ''}${t.go ? `<a class="btn sm" href="#${esc(t.go.split('|')[0])}" data-goto="${esc(t.go)}">Open</a>` : ''}</li>`;
  const dayStat = d => { const ts = all.filter(t => t.day === d), k = ts.filter(t => done(t.id)).length; return { k, n: ts.length, p: ts.length ? Math.round(100 * k / ts.length) : 0 }; };
  const F = {
    next() {
      if (Date.now() > EXAM_END) return '<div class="pl-next"><div class="pl-nb"><small>Plan finished</small><b>The exam is over. Well done for getting through it.</b></div></div>';
      const t = next();
      if (!t) return '<div class="pl-next"><div class="pl-nb"><small>Every task is ticked</small><b>Keep going with the unlimited drills, or rest.</b></div><div class="row"><a class="btn pri" href="#drills">Drills ▸</a></div></div>';
      const later = t.di > todayIdx();
      return `<div class="pl-next"><div class="pl-nb"><small>Up next${later ? ' (ahead of schedule)' : ''} · ${esc(t.day.name)}, ${range(t.blk)} · ${esc(t.blk.t)}</small><b>${t.core ? '<span class="pl-star">★</span> ' : ''}${label(t)}</b>${t.min ? `<span class="refs">about ${t.min} min</span>` : ''}</div>
        <div class="row">${t.go ? `<a class="btn pri" href="#${esc(t.go.split('|')[0])}" data-goto="${esc(t.go)}">Open ▸</a>` : ''}<button class="btn" data-pldone="${t.id}">✓ Mark done</button></div></div>`;
    },
    sum() {
      const k = all.filter(t => done(t.id)).length, rest = study(all.filter(t => !done(t.id)));
      return `<div><b>${k}/${all.length}</b><span>tasks ticked</span></div><div><b>${hm(rest)}</b><span>of study left, out of ${hm(study(all))}</span></div><div><b>${esc(DAYS[todayIdx()].name.split(':')[0])}</b><span>is today in the plan</span></div>`;
    },
    left() {
      const l = left(), core = l.filter(t => t.core);
      if (!l.length) return '';
      return `<div class="panel pl-left" id="plan-left"><h3>Left over from earlier days</h3><p class="refs">${core.length} must-do and ${l.length - core.length} optional task${l.length - core.length === 1 ? '' : 's'} still open. Stick with today's plan first; fit these in Saturday afternoon's catch-up slot, or now if today's ★ tasks are done.</p><ul class="pl-tasks">${(core.length ? core : l).slice(0, 8).map(row).join('')}</ul></div>`;
    },
    day(id) { const d = DAYS.find(x => x.id === id), s = dayStat(d), ts = all.filter(t => t.day === d), core = study(ts.filter(t => t.core)), opt = study(ts.filter(t => !t.core)); return `${s.k} of ${s.n} done · ${hm(core)} must-do${opt ? ` + ${hm(opt)} optional` : ''}<div class="bar"><i style="width:${s.p}%"></i></div>`; },
    strip() {
      const d = DAYS[todayIdx()], s = dayStat(d), t = next(), over = Date.now() > EXAM_END;
      return `<div class="pl-strip"><div class="pl-sh"><b>Your plan · ${esc(d.name.split(':')[0])}</b><span>${s.k} of ${s.n} tasks done</span><div class="bar"><i style="width:${s.p}%"></i></div></div>
        <div class="pl-sn">${over ? '<small>Plan finished</small><b>The exam is over.</b>' : t ? `<small>Up next · ${esc(t.blk.t)} · about ${t.min} min</small><b>${label(t)}</b>` : '<small>Everything ticked</small><b>Rest, or run a few drills.</b>'}</div>
        <div class="row">${t && t.go && !over ? `<a class="btn pri" href="#${esc(t.go.split('|')[0])}" data-goto="${esc(t.go)}">Open ▸</a>` : ''}${t && !over ? `<button class="btn" data-pldone="${t.id}">✓ Done</button>` : ''}<a class="btn" href="#plan">Full plan</a></div></div>`;
    },
    days() {
      const ti = todayIdx();
      return `<h3>Study plan, from tonight</h3><ul class="tight pl-days">${DAYS.map((d, i) => { const s = dayStat(d), eps = all.filter(t => t.day === d && t.bed).map(epOf).filter(Boolean); return `<li style="${i < ti && s.k === s.n ? 'opacity:.55' : ''}"><a href="#plan" data-goto="plan|plan-${d.id}"><b>${esc(d.name.split(':')[0])}</b></a>: ${esc(d.theme)} <span class="refs">${s.k}/${s.n}</span>${i === ti ? ' <span class="tag hot">today</span>' : ''}${eps.map(e => `<br><a class="refs" href="#podcast" data-goto="podcast|pod-${e.id}">☾ Bedtime: ${esc(e.title)}</a>`).join('')}</li>`; }).join('')}</ul><a class="btn sm" href="#plan">Open the full plan ▸</a>`;
    }
  };
  const frag = (name, arg) => `<div data-plfrag="${name}${arg ? ':' + arg : ''}">${F[name](arg)}</div>`;
  function sync() {
    $$('[data-plrow]').forEach(li => { const on = done(li.dataset.plrow); li.classList.toggle('done', on); const c = $('input', li); if (c) c.checked = on; });
    $$('[data-plfrag]').forEach(el => { const [n, a] = el.dataset.plfrag.split(':'); el.innerHTML = F[n](a); });
  }
  document.addEventListener('change', e => { const c = e.target.closest && e.target.closest('[data-pltick]'); if (!c) return; setDone(c.dataset.pltick, c.checked); sync(); });
  document.addEventListener('click', e => { const b = e.target.closest('[data-pldone]'); if (!b) return; setDone(b.dataset.pldone, true); sync(); App.toast('Ticked off'); });

  App.Plan = { strip: () => frag('strip'), days: () => frag('days') };

  App.tool({
    id: 'plan', title: 'Study plan', render() {
      const ti = todayIdx();
      return `<div class="crumb">Study plan · Thursday Dec 10, 10:45pm → Sunday Dec 13, 8:30am</div><h1>From zero to the final</h1>
        <p class="lede">Two and a half days, starting tonight with nothing studied: a late night to about 4am, then two full days. Every task links to the exact lesson, section, quiz or drill. Tick a task when it is done; ticks stay in this browser.</p>
        ${frag('next')}<div class="stat" data-plfrag="sum">${F.sum()}</div>${frag('left')}
        <details class="panel pl-how"><summary><b>How to use this plan</b></summary><ul class="tight">
          <li><b class="pl-star">★</b> marks the must-dos. If a block runs long, finish its ★ tasks and move on when its time is up. Saturday afternoon has a catch-up slot.</li>
          <li>Answer every quiz question and drill yourself <b>before</b> reading the answer. Getting it wrong first is what makes it stick.</li>
          <li>Work 50 minutes, rest 10. Phone in another room.</li>
          <li>Tonight ends at about 4am, so Friday starts at 11:45am: keep the 7 hours of sleep. Sleep is when the day's work gets stored, and a tired brain on Friday undoes tonight. The bedtime episodes are review, not new material.</li><li>Late at night: water, lights on, stand up during breaks, no bed until the block is done.</li>
          <li>Short-answer questions are the bigger part of the exam, so the playbook tasks are must-dos.</li></ul></details>
        ${DAYS.map((d, i) => `<section class="pl-day" id="plan-${d.id}"><div class="pl-dh"><div><div class="crumb">${esc(new Date(d.date + 'T12:00:00').toLocaleDateString('en-CA', { weekday: 'short', month: 'short', day: 'numeric' }))}${i === ti ? ' · <span class="tag hot">today</span>' : ''}</div><h2>${esc(d.name)}</h2><p class="refs" style="margin:2px 0 0">${esc(d.theme)}</p></div><div class="pl-dp" data-plfrag="day:${d.id}">${F.day(d.id)}</div></div>
          ${d.blocks.map(b => { const now = isNow(d, b); return `<div class="pl-blk ${now ? 'now' : ''}"><div class="pl-time">${range(b)}${now ? '<br><span class="tag hot">now</span>' : ''}</div><div class="pl-bb"><h4>${esc(b.t)}</h4><ul class="pl-tasks">${all.filter(t => t.blk === b).map(row).join('')}</ul></div></div>`; }).join('')}</section>`).join('')}`;
    }
  });
  (function () { const t = App.tools.pop(), i = App.tools.findIndex(x => x.id === 'home'); App.tools.splice(i + 1, 0, t); })();
  App.addIndex({ t: 'What should I study today?', sub: 'Study plan', txt: 'what should i study today now next tonight schedule timetable study plan', r: 'plan' });
  DAYS.forEach(d => App.addIndex({ t: `${d.name.split(':')[0]}: ${d.theme}`, sub: 'Study plan', txt: `${d.name} ${d.theme} plan schedule`.toLowerCase(), r: 'plan', el: 'plan-' + d.id }));
})();
