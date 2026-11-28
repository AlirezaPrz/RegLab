/**
 * The pumping lemma for a regular language, played on its DFA. In the notes' words, L is pumpable if
 *   ∃p > 0. ∀w ∈ L. |w| ≥ p ⟹ ∃x, y, z. w = xyz, |xy| ≤ p, |y| > 0, and ∀k ∈ ℕ. xyᵏz ∈ L.
 * The student plays the ∃ moves and the engine the ∀ moves. Every check here is exact: pumping y
 * only repeats the DFA's moves on y, so the states it visits cycle within n steps.
 */
import { type DFA, accepts, explainSpec, parseAlphabet, regexToDfa } from "./engine.ts";
import { type AutomatonModel, modelFromDfa, readLanguage, tag } from "./check.ts";

/** How the language is given. */
export type LanguageSource = "spec" | "regex";

/** A regular language ready for the game. */
export interface PumpLanguage {
  alphabet: string[];
  /** its minimal DFA */
  dfa: DFA;
  source: LanguageSource;
  text: string;
  /**
   * The DFA the hints reason with: for a description, the one built from what it tracks (so its
   * states have meanings, in `says`); for a regex, the minimal one.
   */
  hintDfa: DFA;
  hintModel: AutomatonModel;
  says: (string | null)[] | null;
}

/** Throws an EngineError whose `field` names the input at fault. */
export function readPumpLanguage(alphabetSrc: string, source: LanguageSource, src: string): PumpLanguage {
  if (source === "spec") {
    const lang = readLanguage(alphabetSrc, src);
    const ex = explainSpec(src, lang.alphabet);
    return { ...lang, source, hintDfa: ex.dfa, hintModel: modelFromDfa(ex.dfa, ex.names), says: ex.says };
  }
  let alphabet: string[];
  try { alphabet = parseAlphabet(alphabetSrc); } catch (e) { throw tag(e, "alphabet"); }
  try {
    const dfa = regexToDfa(src, alphabet);
    return { alphabet, dfa, source, text: src, hintDfa: dfa, hintModel: modelFromDfa(dfa), says: null };
  } catch (e) { throw tag(e, "language"); }
}

/** w = xyz with x = w[0, start), y = w[start, end), z = the rest. */
export interface Split { start: number; end: number }

/** Which of the lemma's conditions on a split hold (w = xyz always does). */
export function checkSplit(s: Split, p: number) {
  return { short: s.end <= p, nonEmpty: s.end > s.start };
}

/** Every split with |xy| ≤ p and |y| > 0. */
export function splitsOf(w: string, p: number): Split[] {
  const out: Split[] = [];
  for (let end = 1; end <= Math.min(p, w.length); end++) for (let start = 0; start < end; start++) out.push({ start, end });
  return out;
}

const run = (d: DFA, from: number, w: string) => {
  let s = from;
  for (const ch of w) s = d.delta[s][d.alphabet.indexOf(ch)];
  return s;
};

/** xyᵏz. */
export const pump = (w: string, s: Split, k: number) => w.slice(0, s.start) + w.slice(s.start, s.end).repeat(k) + w.slice(s.end);

/** The adversary's reply to a split. */
export interface Pumped {
  /** the smallest k with xyᵏz ∉ L, or null when every k ∈ ℕ stays in L */
  k: number | null;
  /** from this k on, the DFA repeats states it was already in, so nothing new can happen */
  cycleFrom: number;
}

/** Exact: decides xyᵏz ∈ L for every k ∈ ℕ. */
export function pumpSplit(d: DFA, w: string, s: Split): Pumped {
  const y = w.slice(s.start, s.end), z = w.slice(s.end);
  const seen = new Set<number>();
  let state = run(d, d.start, w.slice(0, s.start));
  for (let k = 0; ; k++) {
    if (seen.has(state)) return { k: null, cycleFrom: k };
    seen.add(state);
    if (!d.accept[run(d, state, z)]) return { k, cycleFrom: k };
    state = run(d, state, y);
  }
}

/** Per state: can it reach an accepting state? */
function live(d: DFA): boolean[] {
  const out = [...d.accept];
  for (let changed = true; changed;) {
    changed = false;
    for (let s = 0; s < d.n; s++) if (!out[s] && d.delta[s].some((t) => out[t])) { out[s] = true; changed = true; }
  }
  return out;
}

/** Prefix enumerations past this size give up (exhaustive: false) to keep the page responsive. */
const PREFIX_BUDGET = 4096;

/** A w that beats p: in L, |w| ≥ p, and every split fails at some k. */
export interface Beaten { w: string; fails: { split: Split; k: number }[]; exhaustive: boolean }

/**
 * The shortest w that beats p, or null when p is a pumping length. Exact: for each prefix u of
 * length p, a split is ruined by the suffix v exactly when some k sends the state after xyᵏ·(rest of
 * u) somewhere v doesn't accept from, so a BFS over the images of those states finds the shortest v.
 * p ≥ the minimal DFA's states always works (pigeonhole), so only smaller p are searched.
 */
export function beatingWord(d: DFA, p: number): Beaten | null {
  if (p >= d.n) return null;
  const canAccept = live(d);
  const k = d.alphabet.length;
  let best: string | null = null, exhaustive = true;
  const total = k ** p;
  const limit = Math.min(total, PREFIX_BUDGET);
  if (total > PREFIX_BUDGET) exhaustive = false;
  for (let index = 0; index < limit; index++) {
    let u = "";
    for (let i = 0, rest = index; i < p; i++, rest = Math.floor(rest / k)) u = d.alphabet[rest % k] + u;
    const q = [d.start];
    for (const ch of u) q.push(d.delta[q[q.length - 1]][d.alphabet.indexOf(ch)]);
    if (!canAccept[q[p]]) continue;
    // for each split, the states xyᵏ·(rest of u) can be in, over all k
    const ruins: number[][] = [];
    for (let end = 1; end <= p; end++) for (let start = 0; start < end; start++) {
      const y = u.slice(start, end), r = u.slice(end), states = new Set<number>();
      for (let a = q[start], seen = new Set<number>(); !seen.has(a); a = run(d, a, y)) { seen.add(a); states.add(run(d, a, r)); }
      ruins.push([...states]);
    }
    const tracked = [...new Set([q[p], ...ruins.flat()])];
    const at = new Map(tracked.map((s, i) => [s, i]));
    const beats = (img: number[]) => d.accept[img[0]] && ruins.every((rs) => rs.some((s) => !d.accept[img[at.get(s)!]]));
    // BFS over v: the image of every tracked state after reading v
    const start = tracked;
    const visited = new Set([start.join(",")]);
    const queue: [number[], string][] = [[start, ""]];
    for (let i = 0; i < queue.length; i++) {
      const [img, v] = queue[i];
      if (best !== null && u.length + v.length >= best.length) break;
      if (beats(img)) { best = u + v; break; }
      for (const ch of d.alphabet) {
        const next = img.map((s) => d.delta[s][d.alphabet.indexOf(ch)]);
        const key = next.join(",");
        if (!visited.has(key) && canAccept[next[0]]) { visited.add(key); queue.push([next, v + ch]); }
      }
    }
  }
  if (best === null) return null;
  const w = best;
  return { w, exhaustive, fails: splitsOf(w, p).map((split) => ({ split, k: pumpSplit(d, w, split).k! })) };
}

/** The smallest pumping length: some p up to the minimal DFA's states always works. */
export function pumpingLength(d: DFA): number {
  for (let p = 1; p < d.n; p++) if (!beatingWord(d, p)) return p;
  return Math.max(1, d.n);
}

/** The shortest w ∈ L with |w| ≥ p (BFS over state and length capped at p), or null if L has none. */
function longWord(d: DFA, p: number): string | null {
  const key = (s: number, n: number) => s * (p + 1) + n;
  const seen = new Set([key(d.start, 0)]);
  const queue: [number, number, string][] = [[d.start, 0, ""]];
  for (let i = 0; i < queue.length; i++) {
    const [s, n, w] = queue[i];
    if (n === p && d.accept[s]) return w;
    d.alphabet.forEach((ch, c) => {
      const t = d.delta[s][c], m = Math.min(n + 1, p);
      if (!seen.has(key(t, m))) { seen.add(key(t, m)); queue.push([t, m, w + ch]); }
    });
  }
  return null;
}

/** The adversary's w. */
export interface Challenge {
  w: string;
  /** no split of w survives: p is too small */
  beats: boolean;
}

/**
 * The adversary's choice of w for p, the `turn`-th in its order of preference: a w that beats p
 * first, then words of L of length p to p + 3 with the fewest splits that pump. null when L has no
 * w with |w| ≥ p, which makes the condition hold vacuously.
 */
export function challenge(d: DFA, p: number, turn = 0): Challenge | null {
  const beaten = beatingWord(d, p);
  const candidates: string[] = beaten ? [beaten.w] : [];
  const words: string[] = [];
  let layer = [""];
  for (let n = 0; n <= p + 3 && words.length < 300; n++) {
    if (n >= p) for (const w of layer) if (accepts(d, w)) words.push(w);
    if (layer.length > 4000) break;
    layer = layer.flatMap((w) => d.alphabet.map((ch) => w + ch));
  }
  const pumpable = (w: string) => splitsOf(w, p).filter((s) => pumpSplit(d, w, s).k === null).length;
  words.sort((a, b) => pumpable(a) - pumpable(b) || a.length - b.length);
  for (const w of words) if (!candidates.includes(w)) candidates.push(w);
  if (!candidates.length) {
    const w = longWord(d, p);
    if (w === null) return null;
    candidates.push(w);
  }
  const w = candidates[turn % candidates.length];
  return { w, beats: w === beaten?.w };
}

/** Whether a student's own w is a legal move. */
export function checkWord(lang: PumpLanguage, raw: string, p: number) {
  const w = raw.replace(/\s+/g, "").replace(/[εϵλ]/g, "");
  const foreign = [...w].find((c) => !lang.alphabet.includes(c)) ?? null;
  return { w, foreign, inL: !foreign && accepts(lang.dfa, w), longEnough: w.length >= p };
}

/**
 * The pigeonhole split for the hints: reading w's first p symbols visits p + 1 states of the hint
 * DFA, so with p at least its number of states one repeats; y is the loop between the two visits.
 * null when no state repeats within the first p symbols.
 */
export function pigeonhole(lang: PumpLanguage, w: string, p: number): { split: Split; path: number[] } | null {
  const d = lang.hintDfa, path = [d.start];
  for (let j = 1; j <= Math.min(p, w.length); j++) {
    path.push(d.delta[path[j - 1]][d.alphabet.indexOf(w[j - 1])]);
    const i = path.indexOf(path[j]);
    if (i < j) return { split: { start: i, end: j }, path };
  }
  return null;
}
