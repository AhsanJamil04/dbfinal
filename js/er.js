/* ER model: Chen-notation renderer, 7-step ER-to-relational mapping, relational-to-ER reverse engineering */
(function () {
  const { esc, $, $$ } = App;
  const tw = s => String(s).length * 7.3;

  /* ---------- schema helpers ---------- */
  // attr: {n, key, pk (partial key), multi, derived, comp:[{n}]}
  // entity: {id, weak, x, y, attrs, as:[deg0,deg1]} ; rel: {id, ident, ends:[{e, card, total, role}], attrs, x, y, fk}
  function layout(S) {
    const ents = S.entities, rels = S.rels;
    // auto-place entities without coordinates on a grid
    const free = ents.filter(e => e.x === undefined);
    if (free.length) { const cols = Math.max(2, Math.ceil(Math.sqrt(ents.length * 1.4))); free.forEach((e, i) => { const k = ents.indexOf(e); e.x = 200 + (k % cols) * 380; e.y = 170 + Math.floor(k / cols) * 330; }); }
    const E = id => ents.find(e => e.id === id);
    const pairCount = {};
    rels.forEach(r => {
      if (r.x !== undefined) return;
      const es = r.ends.map(x => E(x.e));
      if (es.length === 2 && es[0] === es[1]) { r.x = es[0].x; r.y = es[0].y - 150; return; }
      const key = r.ends.map(x => x.e).sort().join('|'); const n = pairCount[key] = (pairCount[key] || 0) + 1;
      const cx = es.reduce((s, e) => s + e.x, 0) / es.length, cy = es.reduce((s, e) => s + e.y, 0) / es.length;
      if (es.length === 2) { const dx = es[1].x - es[0].x, dy = es[1].y - es[0].y, L = Math.hypot(dx, dy) || 1; const off = (n - 1) * 80 * (n % 2 ? 1 : -1); r.x = cx - dy / L * off; r.y = cy + dx / L * off; }
      else { r.x = cx; r.y = cy; }
    });
    // attribute positions
    const place = (owner, list, cx, cy, conn, R0, span) => {
      if (!list.length) return;
      let a0, a1;
      if (span) { a0 = span[0] * Math.PI / 180; a1 = span[1] * Math.PI / 180; }
      else {
        const angs = conn.map(([x, y]) => Math.atan2(y - cy, x - cx)).sort((a, b) => a - b);
        if (!angs.length) { a0 = -Math.PI; a1 = Math.PI; }
        else { let best = 0, gs = 0; for (let i = 0; i < angs.length; i++) { const a = angs[i], b = i + 1 < angs.length ? angs[i + 1] : angs[0] + 2 * Math.PI; if (b - a > best) { best = b - a; gs = a; } } const m = Math.min(0.45, best / 6); a0 = gs + m; a1 = gs + best - m; }
      }
      const n = list.length, full = Math.abs(a1 - a0) > 6;
      list.forEach((a, i) => {
        const t = n === 1 ? (a0 + a1) / 2 : a0 + (a1 - a0) * (full ? i / n : i / (n - 1));
        const R = R0 + (n > 5 && i % 2 ? 46 : 0);
        a.x = cx + R * 1.15 * Math.cos(t); a.y = cy + R * 0.8 * Math.sin(t); a.ang = t;
        if (a.comp) a.comp.forEach((c, j) => { const tt = t + (j - (a.comp.length - 1) / 2) * 0.42; c.x = a.x + 92 * Math.cos(tt); c.y = a.y + 62 * Math.sin(tt); });
      });
    };
    ents.forEach(e => { const conn = rels.filter(r => r.ends.some(x => x.e === e.id)).map(r => [r.x, r.y]); place(e, e.attrs, e.x, e.y, conn, 110, e.as); });
    rels.forEach(r => { if (!r.attrs || !r.attrs.length) return; const conn = r.ends.map(x => { const e = E(x.e); return [e.x, e.y]; }); place(r, r.attrs, r.x, r.y, r.ends.length === 2 && r.ends[0].e === r.ends[1].e ? [[r.x, r.y + 100]] : conn, 88, r.as); });
    return S;
  }
  function bounds(S) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const add = (x, y, w, h) => { x0 = Math.min(x0, x - w); y0 = Math.min(y0, y - h); x1 = Math.max(x1, x + w); y1 = Math.max(y1, y + h); };
    S.entities.forEach(e => { add(e.x, e.y, Math.max(60, tw(e.id) / 2 + 18), 26); e.attrs.forEach(a => { add(a.x, a.y, tw(a.n) / 2 + 16, 20); (a.comp || []).forEach(c => add(c.x, c.y, tw(c.n) / 2 + 16, 20)); }); });
    S.rels.forEach(r => { add(r.x, r.y, Math.max(58, tw(r.id) / 2 + 26), 36); (r.attrs || []).forEach(a => add(a.x, a.y, tw(a.n) / 2 + 16, 20)); });
    return [x0 - 14, y0 - 14, x1 - x0 + 28, y1 - y0 + 28];
  }
  function svg(S) {
    layout(S); const E = id => S.entities.find(e => e.id === id);
    let L = '', Sh = '';
    const line = (x1, y1, x2, y2, dbl) => dbl ? (() => { const dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy) || 1, px = -dy / l * 2.6, py = dx / l * 2.6; return `<line x1="${x1 + px}" y1="${y1 + py}" x2="${x2 + px}" y2="${y2 + py}" class="erl"/><line x1="${x1 - px}" y1="${y1 - py}" x2="${x2 - px}" y2="${y2 - py}" class="erl"/>`; })() : `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="erl"/>`;
    const oval = (a, owner) => {
      const rx = tw(a.n) / 2 + 13, ry = 16; let t = `<g data-er="A:${esc(owner)}.${esc(a.n)}"><ellipse cx="${a.x}" cy="${a.y}" rx="${rx}" ry="${ry}" class="ers ${a.derived ? 'dash' : ''}"/>`;
      if (a.multi) t += `<ellipse cx="${a.x}" cy="${a.y}" rx="${rx - 4}" ry="${ry - 4}" class="ers2"/>`;
      t += `<text x="${a.x}" y="${a.y + 4.5}" text-anchor="middle" font-size="13" class="ert">${esc(a.n)}</text>`;
      if (a.key || a.pk) t += `<line x1="${a.x - tw(a.n) / 2}" y1="${a.y + 7}" x2="${a.x + tw(a.n) / 2}" y2="${a.y + 7}" class="erl" ${a.pk ? 'stroke-dasharray="4 3"' : ''}/>`;
      return t + '</g>';
    };
    S.entities.forEach(e => e.attrs.forEach(a => { L += line(e.x, e.y, a.x, a.y); (a.comp || []).forEach(c => { L += line(a.x, a.y, c.x, c.y); Sh += oval(c, e.id); }); Sh += oval(a, e.id); }));
    S.rels.forEach(r => (r.attrs || []).forEach(a => { L += line(r.x, r.y, a.x, a.y); Sh += oval(a, r.id); }));
    S.rels.forEach(r => {
      const rec = r.ends.length === 2 && r.ends[0].e === r.ends[1].e;
      r.ends.forEach((x, i) => {
        const e = E(x.e); let sx = e.x, sy = e.y, tx = r.x, ty = r.y;
        if (rec) { sx = e.x + (i ? 34 : -34); sy = e.y; tx = r.x + (i ? 1 : -1) * (Math.max(58, tw(r.id) / 2 + 26)); ty = r.y; L += `<g data-er="R:${esc(r.id)}">` + line(sx, sy, sx, ty, x.total) + line(sx, ty, tx, ty, x.total) + '</g>'; }
        else L += `<g data-er="R:${esc(r.id)}">${line(sx, sy, tx, ty, x.total)}</g>`;
        // cardinality label on the segment, near the diamond
        let lx, ly; if (rec) { lx = sx + (i ? 10 : -10); ly = (sy + ty) / 2; } else { const t = 0.42; lx = tx + (sx - tx) * t; ly = ty + (sy - ty) * t; const dx = sx - tx, dy = sy - ty, l = Math.hypot(dx, dy) || 1; lx += -dy / l * 12; ly += dx / l * 12; }
        Sh += `<text x="${lx}" y="${ly + 4}" text-anchor="middle" font-size="14" font-weight="700" class="erc">${esc(x.card)}</text>`;
        if (x.role) Sh += `<text x="${rec ? sx + (i ? 12 : -12) : (sx + lx) / 2}" y="${rec ? sy - 30 : (sy + ly) / 2 - 8}" text-anchor="${rec ? (i ? 'start' : 'end') : 'middle'}" font-size="11.5" font-style="italic" class="ert mute">${esc(x.role)}</text>`;
      });
      const hw = Math.max(58, tw(r.id) / 2 + 26), hh = 34;
      Sh += `<g data-er="R:${esc(r.id)}"><polygon points="${r.x - hw},${r.y} ${r.x},${r.y - hh} ${r.x + hw},${r.y} ${r.x},${r.y + hh}" class="ers"/>${r.ident ? `<polygon points="${r.x - hw + 8},${r.y} ${r.x},${r.y - hh + 6} ${r.x + hw - 8},${r.y} ${r.x},${r.y + hh - 6}" class="ers2"/>` : ''}<text x="${r.x}" y="${r.y + 4.5}" text-anchor="middle" font-size="12.5" font-weight="700" class="ert">${esc(r.id)}</text></g>`;
    });
    S.entities.forEach(e => { const w = Math.max(120, tw(e.id) + 36), h = 46; Sh += `<g data-er="E:${esc(e.id)}"><rect x="${e.x - w / 2}" y="${e.y - h / 2}" width="${w}" height="${h}" class="ers ent"/>${e.weak ? `<rect x="${e.x - w / 2 + 5}" y="${e.y - h / 2 + 5}" width="${w - 10}" height="${h - 10}" class="ers2"/>` : ''}<text x="${e.x}" y="${e.y + 5}" text-anchor="middle" font-size="14.5" font-weight="700" class="ert">${esc(e.id)}</text></g>`; });
    const [x, y, w, h] = bounds(S);
    return `<svg class="er" viewBox="${x} ${y} ${w} ${h}" width="${Math.round(w)}" height="${Math.round(h)}" role="img" aria-label="ER diagram">${L}${Sh}</svg>`;
  }

  /* ---------- 7-step mapping (Elmasri & Navathe 9.1 / ER slides 17-23) ---------- */
  function mapER(S) {
    const E = id => S.entities.find(e => e.id === id); const R = {}; const order = []; const steps = [];
    const simple = list => list.filter(a => !a.multi && !a.derived).flatMap(a => a.comp ? a.comp.map(c => ({ n: c.n, key: a.key })) : [{ n: a.n, key: a.key, pk: a.pk }]);
    const pkOf = id => R[id].attrs.filter(a => a.pk);
    const newRel = (name, attrs) => { R[name] = { name, attrs }; order.push(name); return R[name]; };
    const uniq = (rel, n) => { let m = n, k = 2; while (rel.attrs.some(a => a.n.toLowerCase() === m.toLowerCase())) m = n + k++; return m; };
    const fkName = (r, end, pkn, rel, count) => r.fk ? (count > 1 ? r.fk + '_' + pkn : r.fk) : (end.role ? `${end.role}_${pkn}` : (rel.attrs.some(a => a.n.toLowerCase() === pkn.toLowerCase()) ? `${r.id.toLowerCase()}_${pkn}` : pkn));
    // step 1
    const s1 = []; S.entities.filter(e => !e.weak).forEach(e => { const at = simple(e.attrs); const keyAttr = e.attrs.find(a => a.key); const k = keyAttr ? (keyAttr.comp ? keyAttr.comp.map(c => c.n) : [keyAttr.n]) : []; newRel(e.id, at.map(a => ({ n: a.n, pk: k.includes(a.n) }))); s1.push(e.id); });
    steps.push({ n: 1, t: 'Regular (strong) entity types', hl: s1.map(id => 'E:' + id), rels: s1.slice(), text: s1.length ? `Each strong entity becomes a relation with its simple attributes (composite attributes contribute only their components; multivalued and derived attributes are left out). The key attribute becomes the primary key${S.entities.some(e => e.attrs.filter(a => a.key).length > 1) ? '; any other key becomes an alternate key (UNIQUE)' : ''}.` : 'No strong entities.' });
    // step 2
    const s2 = []; S.entities.filter(e => e.weak).forEach(e => {
      const ir = S.rels.find(r => r.ident && r.ends.some(x => x.e === e.id)); const owner = ir && ir.ends.find(x => x.e !== e.id);
      const at = simple(e.attrs).map(a => ({ n: a.n, pk: !!a.pk }));
      const fk = owner && R[owner.e] ? pkOf(owner.e).map(p => ({ n: p.n, pk: true, fk: owner.e })) : [];
      newRel(e.id, fk.concat(at)); s2.push(e.id); if (ir) ir._done = true;
    });
    steps.push({ n: 2, t: 'Weak entity types', hl: s2.map(id => 'E:' + id).concat(S.rels.filter(r => r.ident).map(r => 'R:' + r.id)), rels: s2.slice(), text: s2.length ? 'Each weak entity becomes a relation with its own simple attributes plus the primary key of its owner (identifying) entity as a foreign key. Primary key = owner\'s key + partial key. The identifying relationship needs no table of its own.' : 'No weak entities.' });
    // steps 3-5, 7
    const s3 = [], s4 = [], s5 = [], s7 = [], mod = { 3: [], 4: [] };
    S.rels.filter(r => !r._done).forEach(r => {
      const ra = (r.attrs || []).filter(a => !a.multi).flatMap(a => a.comp ? a.comp.map(c => c.n) : [a.n]);
      if (r.ends.length === 2) {
        const [a, b] = r.ends, c = a.card + ':' + b.card;
        const one = x => x.card === '1';
        if (one(a) && one(b)) {
          const S_ = b.total && !a.total ? b : a.total ? a : b, T_ = S_ === a ? b : a; const rel = R[S_.e];
          const pks = pkOf(T_.e); pks.forEach(p => rel.attrs.push({ n: uniq(rel, fkName(r, T_, p.n, rel, pks.length)), fk: T_.e, via: r.id }));
          ra.forEach(n => rel.attrs.push({ n: uniq(rel, n), via: r.id }));
          s3.push(r.id); mod[3].push(`<b>${esc(r.id)}</b> (1:1): foreign key to ${esc(T_.e)} goes into <b>${esc(S_.e)}</b>${S_.total ? ' (total participation side, so the FK is never null)' : ''}${ra.length ? `, along with ${esc(ra.join(', '))}` : ''}.`);
        } else if (one(a) || one(b)) {
          const oneEnd = one(a) ? a : b, many = oneEnd === a ? b : a; const rel = R[many.e];
          const pks = pkOf(oneEnd.e); pks.forEach(p => rel.attrs.push({ n: uniq(rel, fkName(r, oneEnd, p.n, rel, pks.length)), fk: oneEnd.e, via: r.id }));
          ra.forEach(n => rel.attrs.push({ n: uniq(rel, n), via: r.id }));
          s4.push(r.id); mod[4].push(`<b>${esc(r.id)}</b> (1:N): the N side <b>${esc(many.e)}</b> gets the key of ${esc(oneEnd.e)} as a foreign key${a.e === b.e ? ' (recursive, so it is renamed to show the role)' : ''}${ra.length ? `, plus ${esc(ra.join(', '))}` : ''}.`);
        } else {
          const at = []; r.ends.forEach((x, i) => pkOf(x.e).forEach(p => { let nm = a.e === b.e ? (x.role ? `${x.role}_${p.n}` : `${p.n}${i + 1}`) : p.n; if (at.some(y => y.n === nm)) nm = `${p.n}${i + 1}`; if (at.some(y => y.n === nm)) nm = `${nm}_${i + 1}`; at.push({ n: nm, pk: true, fk: x.e }); }));
          ra.forEach(n => at.push({ n }));
          newRel(r.id, at); s5.push(r.id);
        }
      } else {
        const at = []; r.ends.forEach(x => pkOf(x.e).forEach(p => at.push({ n: p.n, pk: x.card !== '1' || r.ends.every(y => y.card === '1'), fk: x.e }))); ra.forEach(n => at.push({ n })); newRel(r.id, at); s7.push(r.id);
      }
    });
    steps.push({ n: 3, t: 'Binary 1:1 relationships', hl: s3.map(id => 'R:' + id), rels: [], text: s3.length ? `Foreign key approach: put the primary key of one side into the other, preferably into the side with total participation. ${mod[3].join(' ')}` : 'No 1:1 relationships.' });
    steps.push({ n: 4, t: 'Binary 1:N relationships', hl: s4.map(id => 'R:' + id), rels: [], text: s4.length ? `The foreign key always goes on the <b>N side</b>, because each N-side entity is related to at most one entity on the 1 side. ${mod[4].join(' ')}` : 'No 1:N relationships.' });
    steps.push({ n: 5, t: 'Binary M:N relationships', hl: s5.map(id => 'R:' + id), rels: s5.slice(), text: s5.length ? `An M:N relationship cannot be stored as a single foreign key, so it becomes its own relation: the keys of both participants (as foreign keys) together form its primary key, plus the relationship's own attributes. Created: ${s5.map(esc).join(', ')}.` : 'No M:N relationships.' });
    // step 6
    const s6 = []; const s6hl = [];
    S.entities.concat(S.rels).forEach(o => (o.attrs || []).filter(a => a.multi).forEach(a => {
      const ownerRel = R[o.id] ? o.id : null; if (!ownerRel) return;
      const name = `${o.id}_${a.n}`.toUpperCase(); const vals = a.comp ? a.comp.map(c => c.n) : [a.n];
      newRel(name, pkOf(ownerRel).map(p => ({ n: p.n, pk: true, fk: ownerRel })).concat(vals.map(v => ({ n: v, pk: true })))); s6.push(name); s6hl.push(`A:${o.id}.${a.n}`);
    }));
    steps.push({ n: 6, t: 'Multivalued attributes', hl: s6hl, rels: s6.slice(), text: s6.length ? `Each multivalued attribute becomes a new relation holding the attribute plus the owner's primary key as a foreign key; the primary key is the combination of both. Created: ${s6.map(esc).join(', ')}.` : 'No multivalued attributes.' });
    steps.push({ n: 7, t: 'n-ary relationships (n > 2)', hl: s7.map(id => 'R:' + id), rels: s7.slice(), text: s7.length ? 'Each n-ary relationship becomes a relation with the keys of all participants as foreign keys; the primary key is their combination (leaving out any participant with cardinality 1).' : 'No relationships of degree 3 or more (the course covered binary relationships only).' });
    return { R, order, steps };
  }
  function relListHTML(M, upto, fresh) {
    const shown = M.order.filter(n => upto === undefined || M._stepOf[n] <= upto);
    return `<div class="cols">${shown.map(n => { const r = M.R[n]; const vis = r.attrs.filter(a => upto === undefined || !a.via || M._viaStep[a.via] <= upto); return `<div class="panel" style="margin:0;padding:10px 12px;${fresh && fresh.includes(n) ? 'border-color:var(--amber);background:var(--ambersoft)' : ''}"><code style="background:none;padding:0;font-size:14px"><b>${esc(n)}</b>(${vis.map(a => `${a.pk ? `<u>${esc(a.n)}</u>` : esc(a.n)}${a.fk ? `<sup title="foreign key → ${esc(a.fk)}" style="color:var(--blue)">→${esc(a.fk)}</sup>` : ''}`).join(', ')})</code></div>`; }).join('')}</div><p class="refs">Underlined = primary key. <span style="color:var(--blue)">→T</span> = foreign key referencing T.</p>`;
  }
  function annotate(M) {
    M._stepOf = {}; M._viaStep = {};
    M.steps.forEach(s => s.rels.forEach(n => M._stepOf[n] = s.n));
    M.steps.forEach(s => { if (s.n === 3 || s.n === 4) s.hl.forEach(h => M._viaStep[h.slice(2)] = s.n); });
    return M;
  }

  /* ---------- reverse: relational schema -> ER ---------- */
  function parseRelational(text) {
    const rels = [];
    String(text).split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('--')).forEach(l => {
      const m = l.match(/^(\w[\w#]*)\s*\((.*)\)\s*$/); if (!m) throw new Error(`Cannot read "${l}". Write TABLE(attr*, attr -> OTHER, …).`);
      const attrs = m[2].split(',').map(s => s.trim()).filter(Boolean).map(s => {
        const a = s.match(/^([\w#$]+)\s*(\*)?\s*(?:->\s*(\w[\w#]*)\s*(!)?\s*(unique)?\s*(?:as\s+(\w+))?)?\s*(\*)?$/i);
        if (!a) throw new Error(`Cannot read attribute "${s}" in ${m[1]}. Use name, name* (primary key), name -> TABLE (foreign key), name -> TABLE! (not null).`);
        return { n: a[1], pk: !!(a[2] || a[7]), ref: a[3] || null, nn: !!a[4], uq: !!a[5], role: a[6] || null };
      });
      rels.push({ name: m[1], attrs });
    });
    rels.forEach(r => r.attrs.forEach(a => { if (a.ref && !rels.some(x => x.name.toLowerCase() === a.ref.toLowerCase())) throw new Error(`${r.name}.${a.n} references ${a.ref}, which is not in the schema.`); if (a.ref) a.ref = rels.find(x => x.name.toLowerCase() === a.ref.toLowerCase()).name; }));
    return rels;
  }
  function reverse(text) {
    const T = parseRelational(text); const S = { entities: [], rels: [] }; const notes = [];
    const pkOf = r => r.attrs.filter(a => a.pk);
    const kind = {};
    T.forEach(r => {
      const pk = pkOf(r), fkPk = pk.filter(a => a.ref), refs = [...new Set(fkPk.map(a => a.ref + (a.role || '')))];
      if (!pk.length) { kind[r.name] = 'entity'; return; }
      if (fkPk.length && fkPk.length === pk.length && fkPk.length >= 2) kind[r.name] = 'mn';
      else if (fkPk.length && pk.length - fkPk.length >= 1 && refs.length >= 2) kind[r.name] = 'mn';
      else if (fkPk.length && r.attrs.length === pk.length && pk.length - fkPk.length === 1) kind[r.name] = 'multi';
      else if (fkPk.length) kind[r.name] = 'weak';
      else kind[r.name] = 'entity';
    });
    T.forEach(r => { if (kind[r.name] === 'entity' || kind[r.name] === 'weak') S.entities.push({ id: r.name, weak: kind[r.name] === 'weak', attrs: r.attrs.filter(a => !a.ref || (kind[r.name] === 'weak' && false)).map(a => ({ n: a.n, key: a.pk && kind[r.name] === 'entity', pk: a.pk && kind[r.name] === 'weak' })) }); });
    T.forEach(r => {
      const k = kind[r.name], pk = pkOf(r);
      if (k === 'entity') {
        notes.push(`<b>${esc(r.name)}</b>: its primary key ${esc(pk.map(a => a.n).join(', ') || '(none)')} contains no foreign key, so it is a <b>strong entity</b>.`);
        r.attrs.filter(a => a.ref).forEach(a => {
          const rec = a.ref === r.name; const name = (a.role || (rec ? 'SUPERVISES' : `${r.name}_${a.ref}`)).toUpperCase();
          S.rels.push({ id: name, ends: [{ e: a.ref, card: '1', role: rec ? a.n : '' }, { e: r.name, card: a.uq ? '1' : 'N', total: a.nn }] });
          notes.push(`<b>${esc(r.name)}.${esc(a.n)}</b> is a non-key foreign key to ${esc(a.ref)} ⇒ a <b>${a.uq ? '1:1' : '1:N'} relationship</b> ${esc(name)}${a.uq ? ' (the FK is UNIQUE, so each ' + esc(a.ref) + ' appears at most once)' : ` with ${esc(r.name)} on the N side`}${a.nn ? '; it is NOT NULL, so ' + esc(r.name) + ' participates <b>totally</b> (existence-dependent, but not weak because the FK is not part of its key)' : ' (nullable FK ⇒ partial participation)'}${rec ? '; it references its own table, so the relationship is <b>recursive</b>' : ''}.`);
        });
      } else if (k === 'weak') {
        const owner = pk.find(a => a.ref).ref; const part = pk.filter(a => !a.ref).map(a => a.n);
        S.rels.push({ id: `${r.name}_OF`.toUpperCase(), ident: true, ends: [{ e: owner, card: '1' }, { e: r.name, card: 'N', total: true }] });
        notes.push(`<b>${esc(r.name)}</b>: its primary key includes the key of ${esc(owner)} plus ${esc(part.join(', '))}, so it is a <b>weak entity</b> owned by ${esc(owner)}; ${esc(part.join(', '))} is the partial key (dashed underline) and the identifying relationship is total on the weak side.`);
        r.attrs.filter(a => a.ref && !a.pk).forEach(a => { S.rels.push({ id: `${r.name}_${a.ref}`.toUpperCase(), ends: [{ e: a.ref, card: '1' }, { e: r.name, card: 'N', total: a.nn }] }); notes.push(`${esc(r.name)}.${esc(a.n)} is a non-key foreign key ⇒ 1:N relationship to ${esc(a.ref)}.`); });
      } else if (k === 'multi') {
        const owner = pk.find(a => a.ref).ref, val = pk.find(a => !a.ref).n; const e = S.entities.find(x => x.id === owner); if (e) e.attrs.push({ n: val, multi: true });
        notes.push(`<b>${esc(r.name)}</b>: only the owner's key plus one value ${esc(val)} ⇒ a <b>multivalued attribute</b> {${esc(val)}} of ${esc(owner)} (double oval).`);
      } else if (k === 'mn') {
        const fks = r.attrs.filter(a => a.ref && a.pk); const ends = []; fks.forEach(a => { if (!ends.some(x => x.e === a.ref && x.role === (a.role || ''))) ends.push({ e: a.ref, card: ends.length ? 'N' : 'M', role: a.role || '' }); });
        if (ends.length === 2 && ends[0].e === ends[1].e && !ends[0].role) { ends[0].role = fks[0].n; ends[1].role = fks[1].n; }
        if (ends.length === 1 && fks.length >= 2) ends.push({ e: fks[1].ref, card: 'N', role: fks[1].n }), ends[0].role = fks[0].n;
        const extra = r.attrs.filter(a => !a.ref).map(a => ({ n: a.n }));
        S.rels.push({ id: r.name.toUpperCase(), ends, attrs: extra });
        const partKey = r.attrs.filter(a => a.pk && !a.ref).map(a => a.n);
        notes.push(`<b>${esc(r.name)}</b>: its key is made of foreign keys to ${esc([...new Set(fks.map(a => a.ref))].join(' and '))} ⇒ an <b>${ends.length > 2 ? ends.length + '-ary' : 'M:N'} relationship</b>${extra.length ? ` with attribute${extra.length > 1 ? 's' : ''} ${esc(extra.map(a => a.n).join(', '))}` : ''}${ends.length === 2 && ends[0].e === ends[1].e ? ' (recursive: both ends are ' + esc(ends[0].e) + ')' : ''}.${partKey.length ? ` Note: ${esc(partKey.join(', '))} is also part of the key, so the same pair can appear several times; strictly this needs a weak entity or a third participant.` : ''}`);
      }
    });
    return { S, notes };
  }

  /* ---------- presets ---------- */
  const A = (n, o) => Object.assign({ n }, o || {});
  const PRESETS = [
    { t: 'University Staff database (ER slides 3-25, Exam Jam I Q4)', S: () => ({
      entities: [
        { id: 'DEPARTMENT', x: 560, y: 160, as: [-170, -10], attrs: [A('dnumber', { key: 1 }), A('dname', { key: 1 }), A('location', { multi: 1 })] },
        { id: 'EMPLOYEE', x: 170, y: 430, as: [110, 250], attrs: [A('SIN', { key: 1 }), A('name', { comp: [A('fname'), A('lname')] }), A('address'), A('salary'), A('gender'), A('dob')] },
        { id: 'ACTIVITY', x: 900, y: 430, as: [-60, 60], attrs: [A('anumber', { key: 1 }), A('aname'), A('location')] },
        { id: 'DEPENDENT', weak: 1, x: 170, y: 760, as: [20, 160], attrs: [A('fname', { pk: 1 }), A('gender'), A('dob'), A('relationship')] }],
      rels: [
        { id: 'MANAGES', x: 300, y: 190, fk: 'mgrSIN', ends: [{ e: 'EMPLOYEE', card: '1' }, { e: 'DEPARTMENT', card: '1', total: 1 }], attrs: [A('stDate')], as: [-150, -30] },
        { id: 'WORKS_FOR', x: 380, y: 330, ends: [{ e: 'EMPLOYEE', card: 'N', total: 1 }, { e: 'DEPARTMENT', card: '1' }] },
        { id: 'RUNS', x: 760, y: 300, ends: [{ e: 'DEPARTMENT', card: '1' }, { e: 'ACTIVITY', card: 'N', total: 1 }] },
        { id: 'VOLUNTEERS', x: 540, y: 500, ends: [{ e: 'EMPLOYEE', card: 'M' }, { e: 'ACTIVITY', card: 'N' }], attrs: [A('hours')], as: [60, 120] },
        { id: 'SUPERVISION', x: 470, y: 690, fk: 's_sin', ends: [{ e: 'EMPLOYEE', card: '1', role: 'supervisor' }, { e: 'EMPLOYEE', card: 'N', role: 'supervisee' }] },
        { id: 'DEPENDENTS_OF', ident: 1, x: 170, y: 600, ends: [{ e: 'EMPLOYEE', card: '1' }, { e: 'DEPENDENT', card: 'N', total: 1 }] }] }) },
    { t: 'COMPANY database (textbook Figure 3.2)', S: () => ({
      entities: [
        { id: 'EMPLOYEE', x: 200, y: 330, as: [120, 250], attrs: [A('Ssn', { key: 1 }), A('Name', { comp: [A('Fname'), A('Minit'), A('Lname')] }), A('Bdate'), A('Address'), A('Salary'), A('Sex')] },
        { id: 'DEPARTMENT', x: 760, y: 200, as: [-120, 20], attrs: [A('Number', { key: 1 }), A('Name', { key: 1 }), A('Locations', { multi: 1 }), A('Number_of_employees', { derived: 1 })] },
        { id: 'PROJECT', x: 760, y: 560, as: [-30, 90], attrs: [A('Number', { key: 1 }), A('Name', { key: 1 }), A('Location')] },
        { id: 'DEPENDENT', weak: 1, x: 200, y: 760, as: [20, 170], attrs: [A('Name', { pk: 1 }), A('Sex'), A('Birth_date'), A('Relationship')] }],
      rels: [
        { id: 'WORKS_FOR', x: 480, y: 250, fk: 'Dno', ends: [{ e: 'EMPLOYEE', card: 'N', total: 1 }, { e: 'DEPARTMENT', card: '1', total: 1 }] },
        { id: 'MANAGES', x: 480, y: 120, fk: 'Mgr_ssn', ends: [{ e: 'EMPLOYEE', card: '1' }, { e: 'DEPARTMENT', card: '1', total: 1 }], attrs: [A('Start_date')], as: [-150, -30] },
        { id: 'CONTROLS', x: 920, y: 380, fk: 'Dnum', ends: [{ e: 'DEPARTMENT', card: '1' }, { e: 'PROJECT', card: 'N', total: 1 }] },
        { id: 'WORKS_ON', x: 480, y: 470, ends: [{ e: 'EMPLOYEE', card: 'M', total: 1 }, { e: 'PROJECT', card: 'N', total: 1 }], attrs: [A('Hours')], as: [70, 110] },
        { id: 'SUPERVISION', x: 480, y: 640, fk: 'Super_ssn', ends: [{ e: 'EMPLOYEE', card: '1', role: 'supervisor' }, { e: 'EMPLOYEE', card: 'N', role: 'supervisee' }] },
        { id: 'DEPENDENTS_OF', ident: 1, x: 200, y: 560, ends: [{ e: 'EMPLOYEE', card: '1' }, { e: 'DEPENDENT', card: 'N', total: 1 }] }] }) },
    { t: 'Facebook (Worksheet 6 Q1, one possible model)', S: () => ({
      entities: [
        { id: 'USER', x: 200, y: 260, as: [100, 260], attrs: [A('userid', { key: 1 }), A('name'), A('email'), A('phone')] },
        { id: 'MESSAGE', x: 700, y: 260, as: [-60, 60], attrs: [A('msgID', { key: 1 }), A('text')] }],
      rels: [
        { id: 'FRIEND_OF', x: 200, y: 80, ends: [{ e: 'USER', card: 'M', role: 'user' }, { e: 'USER', card: 'N', role: 'friend' }] },
        { id: 'POSTS', x: 450, y: 170, ends: [{ e: 'USER', card: '1' }, { e: 'MESSAGE', card: 'N', total: 1 }] },
        { id: 'LIKES', x: 450, y: 360, ends: [{ e: 'USER', card: 'M' }, { e: 'MESSAGE', card: 'N' }] }] }) },
    { t: 'STAFFMEMBER sells PROPERTY (Worksheet 6 Q2)', S: () => ({
      entities: [
        { id: 'STAFFMEMBER', x: 170, y: 120, as: [60, 140], attrs: [A('SID', { key: 1 }), A('NAME')] },
        { id: 'PROPERTY', x: 700, y: 120, as: [40, 130], attrs: [A('PID', { key: 1 }), A('Owner'), A('ADDRESS', { multi: 1 })] }],
      rels: [{ id: 'Sells', x: 440, y: 120, ends: [{ e: 'STAFFMEMBER', card: 'M' }, { e: 'PROPERTY', card: 'N', total: 1 }], attrs: [A('Qty')], as: [90, 90] }] }) },
    { t: 'IRCU recruiting (Assignment 1 Q1, one reasonable design)', S: () => ({
      entities: [
        { id: 'UNIVERSITY', x: 480, y: 260, as: [-150, -30], attrs: [A('uid', { key: 1 }), A('uname', { key: 1 }), A('city'), A('state'), A('url')] },
        { id: 'DEGREE', x: 900, y: 120, as: [-60, 40], attrs: [A('did', { key: 1 }), A('type')] },
        { id: 'DEPARTMENT', weak: 1, x: 900, y: 470, as: [-20, 90], attrs: [A('dnumber', { pk: 1 }), A('dname'), A('office'), A('phone'), A('director')] },
        { id: 'AGENT', x: 120, y: 520, as: [100, 250], attrs: [A('aid', { key: 1 }), A('fname'), A('lname'), A('phone'), A('email'), A('city'), A('commission')] },
        { id: 'COUNTRY', x: 480, y: 700, as: [40, 140], attrs: [A('cid', { key: 1 }), A('cname')] }],
      rels: [
        { id: 'OFFERS', x: 720, y: 190, ends: [{ e: 'UNIVERSITY', card: 'M' }, { e: 'DEGREE', card: 'N' }] },
        { id: 'HAS', ident: 1, x: 720, y: 380, ends: [{ e: 'UNIVERSITY', card: '1' }, { e: 'DEPARTMENT', card: 'N', total: 1 }] },
        { id: 'HIRES', x: 260, y: 380, ends: [{ e: 'UNIVERSITY', card: 'M' }, { e: 'AGENT', card: 'N', total: 1 }] },
        { id: 'ACCEPTS_FROM', x: 560, y: 500, ends: [{ e: 'UNIVERSITY', card: 'M' }, { e: 'COUNTRY', card: 'N' }], attrs: [A('numStudents')], as: [-10, 30] },
        { id: 'LIVES_IN', x: 260, y: 640, ends: [{ e: 'AGENT', card: 'N', total: 1 }, { e: 'COUNTRY', card: '1' }] }] }) },
    { t: 'MUTM343 factories (Exam Jam II Q3)', S: () => ({
      entities: [
        { id: 'REGION', x: 150, y: 160, as: [100, 260], attrs: [A('regionID', { key: 1 }), A('rname')] },
        { id: 'FACTORY', x: 520, y: 160, as: [-150, -30], attrs: [A('factoryID', { key: 1 }), A('fname')] },
        { id: 'EMPLOYEE', x: 890, y: 160, as: [60, 120], attrs: [A('empID', { key: 1 }), A('ename')] }],
      rels: [
        { id: 'HOME_TO', x: 335, y: 160, ends: [{ e: 'REGION', card: '1' }, { e: 'FACTORY', card: 'N', total: 1 }] },
        { id: 'EMPLOYS', x: 705, y: 160, ends: [{ e: 'FACTORY', card: '1', total: 1 }, { e: 'EMPLOYEE', card: 'N', total: 1 }] }] }) },
    { t: 'Person / Spouse recursive relationship (Exam Jam II Q5)', S: () => ({
      entities: [{ id: 'PERSON', x: 300, y: 260, as: [100, 260], attrs: [A('Id', { key: 1 }), A('Name', { comp: [A('FN'), A('LN')] })] }],
      rels: [{ id: 'SPOUSE', x: 300, y: 90, fk: 'wife_Id', ends: [{ e: 'PERSON', card: '1', role: 'wife' }, { e: 'PERSON', card: 'N', role: 'husband', total: 1 }], attrs: [A('dateOfMarriage')], as: [0, 0] }] }) }
  ];
  const RPRESETS = [
    { t: 'COURSE / SECTION with composite key (ER slide 89)', s: 'COURSE(CRS_CODE*, CRS_DESCRIPTION, CRS_CREDIT)\nSECTION(CRS_CODE* -> COURSE, SECTION#*, YEAR, SEM, CLASS_TIME, ROOM_CODE, PROF_NUM)' },
    { t: 'COURSE / SECTION with surrogate key (ER slides 90-91)', s: 'COURSE(CRS_CODE*, CRS_DESCRIPTION, CRS_CREDIT)\nSECTION(CLASS_CODE*, CRS_CODE -> COURSE!, SECTION#, CLASS_TIME, ROOM_CODE, PROF_NUM)' },
    { t: 'University Staff relational model (ER slide 25) back to ER', s: 'DEPARTMENT(dnumber*, dname, mgrSIN -> EMPLOYEE! unique as MANAGES, stDate)\nEMPLOYEE(SIN*, gender, address, salary, fname, lname, dob, dnumber -> DEPARTMENT! as WORKS_FOR, s_sin -> EMPLOYEE as SUPERVISION)\nACTIVITY(anumber*, aname, location, dnumber -> DEPARTMENT! as RUNS)\nDEPENDENT(SIN* -> EMPLOYEE, fname*, gender, dob, relationship)\nDEP_LOCATION(dnumber* -> DEPARTMENT, location*)\nVOLUNTEER(SIN* -> EMPLOYEE, anumber* -> ACTIVITY, hours)' },
    { t: 'Movie / Reviewer / Rating (Worksheet 6 Q4)', s: 'MOVIE(mid*, title, year, director)\nREVIEWER(rid*, name)\nRATING(rid* -> REVIEWER, mid* -> MOVIE, ratingdate*, stars)' },
    { t: 'Employee / Works_On / Department / Project (Exam Jam II Q2)', s: 'Employee(person_name*, street, city, manager_name -> Employee as MANAGES, dept_name -> Department as WORKS_IN)\nWorks_On(person_name* -> Employee, project_name* -> Project, hours, amount_paid)\nDepartment(dept_name*, city)\nProject(proj_name*, start_date, finish_date)' },
    { t: 'Facebook tables back to ER', s:'USERS(userid*, name, email, phone)\nMESSAGE(msgID*, text, userid -> USERS! as POSTS)\nFRIEND_OF(userid1* -> USERS, userid2* -> USERS)\nLIKES(userid* -> USERS, msgID* -> MESSAGE)' }
  ];

  /* ---------- UI ---------- */
  let uid = 0;
  function labHTML(id, pi) {
    return `<div class="lab" id="${id}" data-erlab><div class="lh"><span class="tag">Live lab</span><b>ER diagram → relational schema, step by step</b></div>
      <div class="row"><label for="${id}-pre">ER model</label><select id="${id}-pre">${PRESETS.map((p, i) => `<option value="${i}" ${i === (pi || 0) ? 'selected' : ''}>${esc(p.t)}</option>`).join('')}</select></div>
      <div class="svgbox erwrap" data-svg></div><div data-map></div></div>`;
  }
  function labMount(root) {
    $$('[data-erlab]', root).forEach(el => {
      if (el.dataset.mounted) return; el.dataset.mounted = 1;
      const sel = $('select', el), box = $('[data-svg]', el), mapBox = $('[data-map]', el);
      function go() {
        const S = PRESETS[+sel.value].S(); box.innerHTML = svg(S);
        const M = annotate(mapER(S)); const u = ++uid;
        const hl = list => { $$('[data-er]', box).forEach(g => g.classList.toggle('hl', list.includes(g.dataset.er))); };
        const steps = M.steps.map(s => ({ t: `Step ${s.n}: ${s.t}`, h: `<p>${s.text}</p>${relListHTML(M, s.n, s.rels.length ? s.rels : M.order.filter(n => M.R[n].attrs.some(a => a.via && s.hl.includes('R:' + a.via))))}`, after: () => hl(s.hl) }));
        steps.push({ t: 'Final relational schema', h: relListHTML(M) + '<p class="refs">Check yourself: every entity → one relation; FK on the N side for 1:N; a new relation for each M:N and each multivalued attribute.</p>', after: () => hl([]) });
        mapBox.innerHTML = App.stepperHTML({ id: 'erm-' + u, title: 'Map this ER model with the 7-step algorithm', problem: '<p>Watch which part of the diagram each step consumes (highlighted) and what it adds to the schema.</p>', steps, refs: 'ER continued slides 15-23; Elmasri & Navathe §9.1' });
        App.stepperMount(mapBox);
        $('[data-a=reset]', mapBox).addEventListener('click', () => hl([]));
      }
      sel.addEventListener('change', go); go();
    });
  }
  function revHTML(id, pi) {
    const p = RPRESETS[pi || 0];
    return `<div class="lab" id="${id}" data-revlab><div class="lh"><span class="tag">Live lab</span><b>Relational schema → ER diagram (reverse)</b></div>
      <div class="row"><label for="${id}-pre">Example</label><select id="${id}-pre">${RPRESETS.map((x, i) => `<option value="${i}" ${i === (pi || 0) ? 'selected' : ''}>${esc(x.t)}</option>`).join('')}</select></div>
      <label class="refs" for="${id}-s">One table per line. <code>attr*</code> = part of primary key, <code>attr -&gt; TABLE</code> = foreign key, add <code>!</code> for NOT NULL, <code>unique</code> for a 1:1 link, <code>as NAME</code> to name the relationship.</label>
      <textarea id="${id}-s" rows="5" spellcheck="false">${esc(p.s)}</textarea>
      <div class="row" style="margin-top:8px"><button class="btn pri" data-go>Build ER diagram ▶</button></div>
      <div class="out" aria-live="polite"></div></div>`;
  }
  function revMount(root) {
    $$('[data-revlab]', root).forEach(el => {
      if (el.dataset.mounted) return; el.dataset.mounted = 1;
      const sel = $('select', el), ta = $('textarea', el), out = $('.out', el);
      function go() { try { const r = reverse(ta.value); out.innerHTML = `<div class="svgbox erwrap">${svg(r.S)}</div><ol class="tight">${r.notes.map(n => `<li>${n}</li>`).join('')}</ol><p class="refs">Reverse rules: strong entity = key has no FK; weak entity = key = owner key + partial key; M:N relationship = key made of two FKs; multivalued attribute = owner key + one value; non-key FK = 1:N relationship (FK side is N). Cardinalities and participation that the tables cannot express (for example, whether every department must run an activity) have to be assumed.</p>`; } catch (e) { out.innerHTML = `<p class="err">⚠ ${esc(e.message)}</p>`; } }
      sel.addEventListener('change', () => { ta.value = RPRESETS[+sel.value].s; go(); });
      $('[data-go]', el).addEventListener('click', go); go();
    });
  }
  function legendSVG() {
    const S = { entities: [{ id: 'ENTITY', x: 110, y: 70, attrs: [] }, { id: 'WEAK', weak: 1, x: 110, y: 200, attrs: [] }], rels: [{ id: 'REL', x: 340, y: 70, ends: [{ e: 'ENTITY', card: '1' }, { e: 'ENTITY', card: '1' }], attrs: [] }] };
    // hand-drawn legend for clarity
    const o = (x, y, t, extra) => `<ellipse cx="${x}" cy="${y}" rx="${tw(t) / 2 + 13}" ry="16" class="ers ${extra && extra.dash ? 'dash' : ''}"/>${extra && extra.multi ? `<ellipse cx="${x}" cy="${y}" rx="${tw(t) / 2 + 9}" ry="12" class="ers2"/>` : ''}<text x="${x}" y="${y + 4.5}" text-anchor="middle" font-size="13" class="ert">${t}</text>${extra && (extra.key || extra.pk) ? `<line x1="${x - tw(t) / 2}" y1="${y + 7}" x2="${x + tw(t) / 2}" y2="${y + 7}" class="erl" ${extra.pk ? 'stroke-dasharray="4 3"' : ''}/>` : ''}`;
    const lab = (x, y, t) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="12" class="ert mute">${t}</text>`;
    let s = `<svg class="er" viewBox="0 0 920 250" width="920" height="250" role="img" aria-label="Chen notation legend">`;
    s += `<rect x="30" y="20" width="140" height="44" class="ers ent"/><text x="100" y="47" text-anchor="middle" font-weight="700" font-size="14" class="ert">EMPLOYEE</text>${lab(100, 84, 'entity type')}`;
    s += `<rect x="30" y="120" width="140" height="44" class="ers ent"/><rect x="35" y="125" width="130" height="34" class="ers2"/><text x="100" y="147" text-anchor="middle" font-weight="700" font-size="14" class="ert">DEPENDENT</text>${lab(100, 184, 'weak entity type')}`;
    s += `<polygon points="200,42 260,10 320,42 260,74" class="ers"/><text x="260" y="47" text-anchor="middle" font-weight="700" font-size="12.5" class="ert">WORKS_FOR</text>${lab(260, 92, 'relationship type')}`;
    s += `<polygon points="200,142 260,110 320,142 260,174" class="ers"/><polygon points="208,142 260,116 312,142 260,168" class="ers2"/><text x="260" y="147" text-anchor="middle" font-weight="700" font-size="11.5" class="ert">DEPENDS_OF</text>${lab(260, 192, 'identifying relationship')}`;
    s += o(400, 40, 'SIN', { key: 1 }) + lab(400, 72, 'key attribute') + o(400, 130, 'fname', { pk: 1 }) + lab(400, 162, 'partial key (weak entity)');
    s += o(530, 40, 'location', { multi: 1 }) + lab(530, 72, 'multivalued') + o(530, 130, 'age', { dash: 1 }) + lab(530, 162, 'derived');
    s += o(670, 40, 'name') + `<line x1="640" y1="55" x2="620" y2="100" class="erl"/><line x1="700" y1="55" x2="720" y2="100" class="erl"/>` + o(615, 115, 'fname') + o(725, 115, 'lname') + lab(670, 150, 'composite attribute');
    s += `<line x1="790" y1="40" x2="890" y2="40" class="erl"/>${lab(840, 60, 'partial participation')}<line x1="790" y1="97" x2="890" y2="97" class="erl"/><line x1="790" y1="103" x2="890" y2="103" class="erl"/>${lab(840, 122, 'total participation')}`;
    s += `<text x="840" y="175" text-anchor="middle" font-size="14" font-weight="700" class="erc">1 : N</text>${lab(840, 194, 'cardinality ratio')}`;
    return s + '</svg>';
  }

  App.ER = { svg, mapER, reverse, parseRelational, PRESETS, RPRESETS, legendSVG, annotate };
  App.ERlab = { html: labHTML, mount: labMount };
  App.RevLab = { html: revHTML, mount: revMount };
})();
