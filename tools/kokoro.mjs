/* Kokoro neural text-to-speech for the study site's recorded audio (bedtime episodes, lesson narration).
   Needs the kokoro-js npm package (Apache-2.0) and its Kokoro-82M model, which it downloads on first use (~330 MB).
   Point KOKORO_DIR at the folder where `npm i kokoro-js` was run, if it is not resolvable from here. */
import { createRequire } from 'module';
import { pathToFileURL } from 'url';
import path from 'path';
import fs from 'fs';

export const RATE = 24000;
let tts = null;
export async function load() {
  if (tts) return tts;
  const req = createRequire(path.join(process.env.KOKORO_DIR || process.cwd(), 'x.js'));
  const entry = req.resolve('kokoro-js').replace(/kokoro\.cjs$/, 'kokoro.js');
  const { KokoroTTS } = await import(pathToFileURL(entry).href);
  tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'fp32', device: 'cpu' });
  return tts;
}

/* written course notation -> words the voice reads correctly (the captions keep the written form) */
const SYM = [
  [/\((?:W(?:eek)?\s?\d+|Worksheet|Quiz|E&N|Lab|Exam Jam|Figure|textbook)[^)]*\)/gi, ''],
  [/\be\.g\./gi, 'for example'], [/\bi\.e\./gi, 'that is'], [/\bvs\.?(?=\s)/gi, 'versus'], [/\betc\./gi, 'and so on'],
  [/→→/g, ' multi-determines '], [/⇒/g, ', so '], [/→/g, ' determines '], [/←/g, ' gets '], [/↔/g, ' and '],
  [/σ/g, ' sigma '], [/π/g, ' pi '], [/ρ/g, ' rho '], [/⋈/g, ' natural join '], [/⟕/g, ' left outer join '], [/⟖/g, ' right outer join '], [/⟗/g, ' full outer join '],
  [/×/g, ' times '], [/÷/g, ' divided by '], [/∪/g, ' union '], [/∩/g, ' intersect '], [/−/g, ' minus '], [/⁺/g, ' closure '],
  [/≥|>=/g, ' at least '], [/≤|<=/g, ' at most '], [/≠|<>/g, ' not equal to '], [/\s*=\s*/g, ' equals '],
  [/\bS#/g, 'S number'], [/\bP#/g, 'P number'], [/\(\*\)/g, ' star '], [/\b1:1\b/g, 'one to one'], [/\b1:N\b/g, 'one to N'], [/\bM:N\b/g, 'M to N'], [/\bN:1\b/g, 'N to one'],
  [/\bPKs\b/g, 'primary keys'], [/\bPK\b/g, 'primary key'], [/\bFKs\b/g, 'foreign keys'], [/\bFK\b/g, 'foreign key'], [/\bFDs\b/g, 'F Ds'], [/\bFD\b/g, 'F D'], [/\bMVDs?\b/g, m => m.length > 3 ? 'M V Ds' : 'M V D'],
  [/\b1NF\b/g, 'first normal form'], [/\b2NF\b/g, 'second normal form'], [/\b3NF\b/g, 'third normal form'], [/\b4NF\b/g, 'fourth normal form'], [/\bBCNF\b/g, 'B C N F'],
  [/\b2PL\b/g, 'two P L'], [/\bPostgreSQL\b/g, 'Postgres'], [/\bpsql\b/g, 'P S Q L'], [/\bSQL\b/g, 'S Q L'], [/\bWAL\b/g, 'wall'], [/\bAVG\b/g, 'average'],
  [/\bDBMS\b/g, 'D B M S'], [/\bERD\b/g, 'E R D'], [/\bER\b/g, 'E R'], [/\bRA\b/g, 'relational algebra'], [/\bCIA\b|\bC I A\b/g, 'C I A'], [/\bDDL\b/g, 'D D L'], [/\bDML\b/g, 'D M L'], [/\bSSN\b/g, 'S S N'], [/\bSIN\b/g, 'S I N'], [/\bsupervisee(s?)\b/gi, 'soo-per-vy-zee$1'], [/\bID\b/g, 'I D'],
  [/CIS ?\*?3530/g, 'C I S thirty-five thirty'], [/room 101/g, 'room one-oh-one'], [/\bROZH\b/g, 'Rozanski'], [/\bsno\b/g, 'S N O'], [/\bpno\b/g, 'P N O'], [/\bSP\b/g, 'S P'], [/\bQTY\b/g, 'quantity'],
  [/&/g, ' and '], [/[•▶◀▸✓✗⚠·]/g, ' '], [/"/g, '']
];
/* a lone capital A that names an attribute is read as the letter, not the article "uh" */
const NOT_ATTR = /^(?!a\b|an\b|the\b|not\b|also\b|only\b|does\b|can\b|must\b|alone\b|itself\b|and\b|or\b|to\b|determines?\b|multi-determines\b|is\b|plus\b|closure\b|alone\b|by\b|in\b|from\b|minus\b|union\b|intersect\b|times\b|divided\b|equals\b|has\b|gets\b)[a-z]/;
export function spoken(t) {
  let s = String(t);
  SYM.forEach(([a, b]) => { s = s.replace(a, b); });
  s = s.replace(/\bA\b(?!['’.]\w)/g, (m, i) => { const rest = s.slice(i + 1).replace(/^\s+/, ''); return NOT_ATTR.test(rest) || /^[A-Z][A-Za-z]+\b/.test(rest) ? m : 'Eigh'; });
  return s.replace(/\s+([,.;:!?])/g, '$1').replace(/\s+/g, ' ').trim();
}

/* split into chunks of whole sentences that stay well under the model's 510-token limit */
function chunks(s) {
  const sent = s.match(/[^.!?;]+(?:[.!?;]+|$)/g) || [s], out = []; let cur = '';
  for (const x of sent.map(v => v.trim()).filter(Boolean)) { if (cur && (cur + ' ' + x).length > 220) { out.push(cur); cur = x; } else cur = cur ? cur + ' ' + x : x; }
  if (cur) out.push(cur); return out;
}
/* -> Float32Array at RATE Hz */
export async function render(text, voice, speed = 1) {
  const t = await load(), parts = [], gap = new Float32Array(Math.round(RATE * 0.12));
  for (const c of chunks(spoken(text))) { const a = await t.generate(c, { voice, speed }); if (parts.length) parts.push(gap); parts.push(a.audio); }
  const n = parts.reduce((k, p) => k + p.length, 0), out = new Float32Array(n); let o = 0; parts.forEach(p => { out.set(p, o); o += p.length; });
  return out;
}
export function silence(sec) { return new Float32Array(Math.round(RATE * sec)); }
export function writeWav(file, samples) {
  const b = Buffer.alloc(44 + samples.length * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + samples.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(RATE, 24); b.writeUInt32LE(RATE * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(samples.length * 2, 40);
  for (let i = 0; i < samples.length; i++) b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(samples[i] * 32767))), 44 + i * 2);
  fs.writeFileSync(file, b);
}
