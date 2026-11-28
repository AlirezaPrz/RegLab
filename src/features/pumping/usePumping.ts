/**
 * State for the Pumping Lemma tool. The reducer holds the student's moves; the adversary's moves and
 * every verdict are derived from the engine.
 */
import { useMemo, useReducer } from "react";
import {
  readPumpLanguage, samples, challenge, checkWord, checkSplit, pumpSplit, beatingWord, pumpingLength, pigeonhole, toInputError,
  type LanguageSource, type PumpLanguage, type InputError, type Samples, type Split,
} from "../../engine/index.ts";
import { EXAMPLES } from "./examples.ts";

export interface PumpState {
  example: number | "own";
  lastExample: number;
  alphabet: string;
  source: LanguageSource;
  language: string;
  /** the student's p; null until chosen */
  p: number | null;
  /** which of the adversary's words is in play ("Another w" moves on) */
  turn: number;
  /** the student's own w, or null to play the adversary's */
  ownW: string | null;
  /** 0–2 cut positions in w */
  cuts: number[];
  hintsOpened: number;
}

export type PumpAction =
  | { type: "example"; value: number }
  | { type: "mode"; value: "examples" | "own" }
  | { type: "blank" }
  | { type: "alphabet" | "language"; value: string }
  | { type: "source"; value: LanguageSource }
  | { type: "p"; value: number | null }
  | { type: "another" }
  | { type: "ownW"; value: string | null }
  | { type: "cut"; at: number }
  | { type: "lengths"; x: number; y: number }
  | { type: "openHint"; step: number }
  | { type: "hideSolution" };

const first = EXAMPLES[0];
const initial: PumpState = {
  example: 0, lastExample: 0, alphabet: first.alphabet, source: first.source, language: first.text,
  p: null, turn: 0, ownW: null, cuts: [], hintsOpened: 0,
};

/** A new language or p: the adversary moves again. A new language also closes the hints. */
const newGame = (s: PumpState, keepHints = false): PumpState => ({ ...s, turn: 0, ownW: null, cuts: [], hintsOpened: keepHints ? s.hintsOpened : 0 });
const newW = (s: PumpState): PumpState => ({ ...s, cuts: [] });

function reducer(s: PumpState, a: PumpAction): PumpState {
  switch (a.type) {
    case "example": {
      const ex = EXAMPLES[a.value];
      return newGame({ ...s, example: a.value, lastExample: a.value, alphabet: ex.alphabet, source: ex.source, language: ex.text });
    }
    case "mode": return a.value === "own" ? { ...s, example: "own" } : reducer(s, { type: "example", value: s.lastExample });
    case "blank": return newGame({ ...s, example: "own", source: "spec", language: "" });
    case "alphabet": return newGame({ ...s, example: "own", alphabet: a.value });
    case "language": return newGame({ ...s, example: "own", language: a.value });
    case "source": return newGame({ ...s, example: "own", source: a.value, language: "" });
    case "p": return newGame({ ...s, p: a.value }, true);
    case "another": return newW({ ...s, turn: s.turn + 1, ownW: null });
    case "ownW": return newW({ ...s, ownW: a.value });
    case "cut": {
      // a cut already there comes out; a third cut replaces the nearer of the two
      if (s.cuts.includes(a.at)) return { ...s, cuts: s.cuts.filter((c) => c !== a.at) };
      if (s.cuts.length < 2) return { ...s, cuts: [...s.cuts, a.at] };
      const [c0, c1] = s.cuts;
      return { ...s, cuts: Math.abs(a.at - c0) <= Math.abs(a.at - c1) ? [a.at, c1] : [c0, a.at] };
    }
    case "lengths": return { ...s, cuts: [a.x, a.x + a.y] };
    case "openHint": return a.step === s.hintsOpened + 1 ? { ...s, hintsOpened: a.step } : s;
    case "hideSolution": return { ...s, hintsOpened: Math.min(s.hintsOpened, 2) };
  }
}

export interface PumpDerived {
  language: PumpLanguage | null;
  languageError: InputError | null;
  samples: Samples | null;
  /** the w in play: the adversary's, or the student's own once it is a legal move */
  w: string | null;
  /** the adversary's w beats p (no split survives) */
  beats: boolean;
  /** L has no w with |w| ≥ p, so the condition holds vacuously */
  vacuous: boolean;
  own: ReturnType<typeof checkWord> | null;
  split: Split | null;
  splitOk: ReturnType<typeof checkSplit> | null;
  /** the adversary's reply to a legal split */
  reply: ReturnType<typeof pumpSplit> | null;
  /** a w that beats p, if there is one: p is a pumping length exactly when this is null */
  beaten: ReturnType<typeof beatingWord>;
  pumpingLength: number | null;
  pigeonhole: ReturnType<typeof pigeonhole>;
}

export function usePumping() {
  const [state, dispatch] = useReducer(reducer, initial);
  const lang = useMemo(() => {
    try { return { language: readPumpLanguage(state.alphabet, state.source, state.language), error: null }; }
    catch (e) { return { language: null, error: toInputError(e, "language") }; }
  }, [state.alphabet, state.source, state.language]);
  const L = lang.language, p = state.p;

  const sampleList = useMemo(() => (L ? samples(L) : null), [L]);
  const adversary = useMemo(() => (L && p ? challenge(L.dfa, p, state.turn) : null), [L, p, state.turn]);
  const own = useMemo(() => (L && p && state.ownW !== null ? checkWord(L, state.ownW, p) : null), [L, p, state.ownW]);
  const beaten = useMemo(() => (L && p ? beatingWord(L.dfa, p) : null), [L, p]);
  const length = useMemo(() => (L ? pumpingLength(L.dfa) : null), [L]);

  const w = own ? (own.inL && own.longEnough ? own.w : null) : adversary?.w ?? null;
  const split = w !== null && state.cuts.length === 2
    ? { start: Math.min(...state.cuts), end: Math.max(...state.cuts) }
    : null;
  const splitOk = split && p ? checkSplit(split, p) : null;
  const reply = L && w !== null && split && splitOk?.short && splitOk.nonEmpty ? pumpSplit(L.dfa, w, split) : null;
  const ph = useMemo(() => (L && p && w !== null ? pigeonhole(L, w, p) : null), [L, p, w]);

  const derived: PumpDerived = {
    language: L, languageError: lang.error, samples: sampleList,
    w, beats: !own && !!adversary?.beats, vacuous: !!L && !!p && !adversary, own,
    split, splitOk, reply, beaten, pumpingLength: length, pigeonhole: ph,
  };
  return { state, dispatch, derived };
}
