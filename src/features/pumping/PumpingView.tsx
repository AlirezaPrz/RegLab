/** The Pumping Lemma tool: show a regular language is pumpable, against an adversary, on its DFA. */
import { useId, type ReactNode } from "react";
import { show, type Split } from "../../engine/index.ts";
import { LanguageBand } from "../../ui/LanguageBand.tsx";
import { HintLadder, type Rung } from "../../ui/HintLadder.tsx";
import { Icon } from "../../ui/Icon.tsx";
import { StringToken } from "../../ui/StringToken.tsx";
import { TypesetSpec } from "../../ui/Typeset.tsx";
import { Diagram } from "../../diagram/LazyDiagram.tsx";
import { EXAMPLES } from "./examples.ts";
import { usePumping, type PumpDerived, type PumpState, type PumpAction } from "./usePumping.ts";
import { Statement } from "./Statement.tsx";
import { WordStrip } from "./WordStrip.tsx";
import "./pumping.css";

const W = <i className="math">w</i>;
const L = <i className="math">L</i>;
const P = <i className="math">p</i>;
const K = <i className="math">k</i>;
const op = (s: string) => <span className="m-op">{s}</span>;
const symbols = (n: number) => `${n} symbol${n === 1 ? "" : "s"}`;

/** xyᵏz with every copy of y tinted, as a string token. */
function Pumped({ w, split, k }: { w: string; split: Split; k: number }) {
  const x = w.slice(0, split.start), y = w.slice(split.start, split.end), z = w.slice(split.end);
  if (!x && !z && k === 0) return <span className="tok">{show("")}</span>;
  return (
    <span className="tok pumped">
      {x}{Array.from({ length: k }, (_, i) => <span key={i} className="pumped-y">{y}</span>)}{z}
    </span>
  );
}

/** The ks worth showing: 0 to 3, the one that breaks the split, and nothing past it. */
const shownKs = (broken: number | null) => (broken === null ? [0, 1, 2, 3] : Array.from({ length: Math.min(broken, 3) + 1 }, (_, i) => i).concat(broken > 3 ? [broken] : []));

/** The adversary's reply: xyᵏz for small k, and the k that breaks the split, if any. */
function Reply({ w, split, broken, cycleFrom }: { w: string; split: Split; broken: number | null; cycleFrom: number }) {
  return (
    <>
      <ul className="pump-rows">
        {shownKs(broken).map((k) => {
          const inL = k !== broken;
          return (
            <li key={k} className={inL ? "is-in" : "is-out"}>
              <span className="pump-k math"><i>k</i> = {k}</span>
              <Pumped w={w} split={split} k={k} />
              <span className="pump-in math">{inL ? <>{op("∈")} <i>L</i></> : <>{op("∉")} <i>L</i></>}</span>
            </li>
          );
        })}
      </ul>
      {broken === null && (
        <p className="out-caption">
          From {K} = {cycleFrom} on, the DFA only revisits states it was already in after fewer copies of <i className="math">y</i>,
          so no larger {K} can leave {L}: every {K} {op("∈")} ℕ keeps <i className="math">xy<sup>k</sup>z</i> in {L}.
        </p>
      )}
    </>
  );
}

/** One move of the game: who plays it, what it is, and its content. */
function Move({ n, title, current, children }: { n: number; title: ReactNode; current: number; children: ReactNode }) {
  return (
    <li className={"move" + (n === current ? " is-current" : n > current ? " is-later" : "")}>
      <h3 className="move-title">{title}</h3>
      <div className="move-body">{children}</div>
    </li>
  );
}

export function PumpingView() {
  const { state, dispatch, derived } = usePumping();
  const langKey = `${state.alphabet}|${state.source}|${state.language}`;
  return (
    <>
      <LanguageBand examples={EXAMPLES} picked={state.example}
        onPick={(value) => dispatch({ type: "example", value })}
        onOwn={() => dispatch({ type: "mode", value: "own" })}
        onExamples={() => dispatch({ type: "mode", value: "examples" })}
        onBlank={() => dispatch({ type: "blank" })}
        alphabet={state.alphabet} onAlphabet={(value) => dispatch({ type: "alphabet", value })}
        text={state.language} onText={(value) => dispatch({ type: "language", value })}
        source={state.source} onSource={(value) => dispatch({ type: "source", value })}
        language={derived.language} error={derived.languageError} samples={derived.samples}
        note="This tool only takes regular languages: the pumping lemma's other use, showing a language is not regular, needs more than a DFA." />
      {derived.language && <Game state={state} derived={derived} dispatch={dispatch} />}
      {derived.language && <Hints key={langKey} state={state} derived={derived} dispatch={dispatch} />}
    </>
  );
}

function Game({ state, derived, dispatch }: { state: PumpState; derived: PumpDerived; dispatch: (a: PumpAction) => void }) {
  const ids = { h: useId(), p: useId(), w: useId(), x: useId(), y: useId() };
  const { p } = state, { w, split, splitOk, reply, beaten } = derived;
  const legal = !!reply;
  const won = legal && reply!.k === null;
  const current = !p ? 1 : derived.vacuous ? 2 : w === null ? 2 : !legal ? 3 : 4;
  const setP = (v: number | null) => dispatch({ type: "p", value: v === null ? null : Math.max(1, Math.min(20, v)) });
  const xLen = split ? split.start : 0, yLen = split ? split.end - split.start : 0;

  return (
    <section className="out game" aria-labelledby={ids.h}>
      <h2 id={ids.h} className="h-section">Show {L} is pumpable</h2>
      <Statement current={current} />

      <ol className="moves">
        <Move n={1} current={current} title={<>You choose {P}</>}>
          <div className="stepper" role="group" aria-labelledby={ids.p}>
            <span id={ids.p} className="math stepper-label"><i>p</i> <span className="m-op">=</span></span>
            <span className="stepper-box">
              <button type="button" className="stepper-btn" aria-label="Decrease p" disabled={!p || p <= 1} onClick={() => setP((p ?? 2) - 1)}>−</button>
              <input className="stepper-input" type="text" inputMode="numeric" aria-label="p" value={p ?? ""} placeholder="?"
                onChange={(e) => { const v = parseInt(e.target.value, 10); setP(Number.isNaN(v) ? null : v); }} />
              <button type="button" className="stepper-btn" aria-label="Increase p" onClick={() => setP((p ?? 0) + 1)}>+</button>
            </span>
          </div>
          <p className="help">Every <i className="math">w</i> ∈ {L} at least this long has to be cut so that it pumps.</p>
        </Move>

        <Move n={2} current={current} title={<>The adversary chooses {W}</>}>
          {!p ? <p className="out-empty">Waiting for {P}.</p> : derived.vacuous ? (
            <div className="verdict verdict-good">
              <div className="verdict-head">
                <span className="verdict-mark"><Icon name="check" size={20} /></span>
                <p className="verdict-title">Nothing to pump.</p>
              </div>
              <p className="verdict-lede">
                {L} has no string of length {p} or more, so there is no {W} to choose. The condition holds vacuously:
                {" "}{P} {op("=")} {p} works, and {L} is pumpable.
              </p>
            </div>
          ) : (
            <>
              {state.ownW === null ? (
                <p className="move-line">
                  <span className="math"><i>w</i> <span className="m-op">=</span></span> <StringToken value={w!} />
                  <span className="muted"> |<i className="math">w</i>| = {w!.length} {op("≥")} {p}</span>
                </p>
              ) : (
                <div className="field own-w">
                  <label htmlFor={ids.w}>Your <i className="math">w</i>, any string of {L} with at least {symbols(p)}</label>
                  <input id={ids.w} type="text" value={state.ownW} autoComplete="off" spellCheck={false} autoCapitalize="off"
                    aria-invalid={!!derived.own && derived.own.w !== "" && w === null}
                    onChange={(e) => dispatch({ type: "ownW", value: e.target.value })} />
                  {derived.own && derived.own.w !== "" && w === null && (
                    <p className="field-hint is-bad">
                      {derived.own.foreign ? <>“{derived.own.foreign}” is not in the alphabet.</>
                        : !derived.own.inL ? <><StringToken value={derived.own.w} /> is not in {L}.</>
                        : <>It has {symbols(derived.own.w.length)}; {W} needs at least {p}.</>}
                    </p>
                  )}
                </div>
              )}
              <div className="hint-actions">
                {state.ownW === null ? (
                  <>
                    <button type="button" className="btn-quiet" onClick={() => dispatch({ type: "another" })}>Another {W}</button>
                    <button type="button" className="btn-quiet" onClick={() => dispatch({ type: "ownW", value: w ?? "" })}>Choose {W} yourself</button>
                  </>
                ) : (
                  <button type="button" className="btn-quiet" onClick={() => dispatch({ type: "ownW", value: null })}>Use the adversary's {W}</button>
                )}
              </div>
            </>
          )}
        </Move>

        {!derived.vacuous && (
          <Move n={3} current={current} title={<>You split <i className="math">w</i> <span className="m-op">=</span> <i className="math">xyz</i></>}>
            {w === null || !p ? <p className="out-empty">Waiting for {W}.</p> : (
              <>
                <p className="help">Pick two gaps between letters to cut {W}. The tinted letters are the first {P}: <i className="math">x</i> and <i className="math">y</i> must fit inside them.</p>
                <WordStrip w={w} p={p} cuts={state.cuts} label={`w = ${show(w)}. Choose where to cut it.`} onCut={(at) => dispatch({ type: "cut", at })} />
                <div className="lengths">
                  <LengthStepper id={ids.x} name="x" value={xLen} min={0} max={w.length - 1}
                    onChange={(x) => dispatch({ type: "lengths", x, y: Math.max(1, Math.min(yLen || 1, w.length - x)) })} />
                  <LengthStepper id={ids.y} name="y" value={yLen} min={1} max={w.length - xLen}
                    onChange={(y) => dispatch({ type: "lengths", x: xLen, y })} />
                </div>
                {split && splitOk && (
                  <ul className="checks">
                    <li className={splitOk.short ? "is-ok" : "is-bad"}>
                      <Icon name={splitOk.short ? "check" : "cross"} size={16} />
                      <span className="math">|<i>xy</i>| = {split.end} {op(splitOk.short ? "≤" : ">")} {p}</span>
                      {!splitOk.short && <span> <i className="math">x</i> and <i className="math">y</i> must fit in the first {symbols(p)}.</span>}
                    </li>
                    <li className={splitOk.nonEmpty ? "is-ok" : "is-bad"}>
                      <Icon name={splitOk.nonEmpty ? "check" : "cross"} size={16} />
                      <span className="math">|<i>y</i>| = {split.end - split.start} {op(splitOk.nonEmpty ? ">" : "=")} 0</span>
                      {!splitOk.nonEmpty && <span> <i className="math">y</i> can't be empty.</span>}
                    </li>
                  </ul>
                )}
              </>
            )}
          </Move>
        )}

        {!derived.vacuous && (
          <Move n={4} current={current} title={<>The adversary chooses {K}</>}>
            {!legal ? <p className="out-empty">Waiting for a split with |<i className="math">xy</i>| {op("≤")} {P} and |<i className="math">y</i>| {op(">")} 0.</p> : (
              <Reply w={w!} split={split!} broken={reply!.k} cycleFrom={reply!.cycleFrom} />
            )}
          </Move>
        )}
      </ol>

      {legal && (
        <div className={"verdict " + (!won ? "verdict-bad" : beaten ? "verdict-partial" : "verdict-good")} aria-live="polite">
          <div className="verdict-head">
            <span className="verdict-mark"><Icon name={won ? "check" : "cross"} size={20} /></span>
            <p className="verdict-title">{!won ? "This split breaks." : beaten ? <>You beat this {W}.</> : <>{L} is pumpable.</>}</p>
          </div>
          {won && !beaten && (
            <p className="verdict-lede">
              Your split survives every {K}, and {P} {op("=")} {p} works for every {W} {op("∈")} {L} with |{W}| {op("≥")} {p}, not only this one:
              the engine checked them all. That proves {L} is pumpable. <span className="qed" aria-hidden="true" />
            </p>
          )}
          {won && beaten && (
            <>
              <p className="verdict-lede">
                But {P} {op("=")} {p} doesn't work for every {W}: for <StringToken value={beaten.w} />, every split breaks for some {K}. Try a larger {P}.
              </p>
              <EverySplitFails beaten={beaten} />
            </>
          )}
          {!won && (
            <>
              <p className="verdict-lede">
                <Pumped w={w!} split={split!} k={reply!.k!} /> {op("∉")} {L}, so this split fails at {K} {op("=")} {reply!.k}. Try another split.
              </p>
              {derived.beats && beaten && (
                <details className="every-split">
                  <summary>Is there any split that works?</summary>
                  <p className="out-caption">No: every split of this {W} breaks for some {K}, so {P} {op("=")} {p} is too small. Try a larger {P}.</p>
                  <EverySplitFails beaten={beaten} />
                </details>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}

function EverySplitFails({ beaten }: { beaten: NonNullable<PumpDerived["beaten"]> }) {
  return (
    <table className="ttable side-table fails">
      <caption className="sr-only">Every split of {beaten.w} and the k that breaks it</caption>
      <thead><tr><th scope="col"><i className="math">x</i></th><th scope="col"><i className="math">y</i></th><th scope="col"><i className="math">z</i></th><th scope="col">Breaks at</th></tr></thead>
      <tbody>
        {beaten.fails.map(({ split, k }) => (
          <tr key={`${split.start}-${split.end}`}>
            <td><StringToken value={beaten.w.slice(0, split.start)} /></td>
            <td><StringToken value={beaten.w.slice(split.start, split.end)} /></td>
            <td><StringToken value={beaten.w.slice(split.end)} /></td>
            <td><span className="math"><i>k</i> = {k}</span>: <Pumped w={beaten.w} split={split} k={k} /> <span className="math">{op("∉")} <i>L</i></span></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function LengthStepper({ id, name, value, min, max, onChange }: { id: string; name: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <div className="stepper" role="group" aria-labelledby={id}>
      <span id={id} className="math stepper-label">|<i>{name}</i>| <span className="m-op">=</span></span>
      <span className="stepper-box">
        <button type="button" className="stepper-btn" aria-label={`Shorten ${name}`} disabled={value <= min} onClick={() => onChange(value - 1)}>−</button>
        <span className="stepper-value" aria-live="polite">{value}</span>
        <button type="button" className="stepper-btn" aria-label={`Lengthen ${name}`} disabled={value >= max} onClick={() => onChange(value + 1)}>+</button>
      </span>
    </div>
  );
}

/** The hints: choosing p, then the pigeonhole loop on the DFA, then the full proof (asks first). */
function Hints({ state, derived, dispatch }: { state: PumpState; derived: PumpDerived; dispatch: (a: PumpAction) => void }) {
  const headingId = useId();
  const lang = derived.language!;
  const n = lang.hintDfa.n, names = lang.hintModel.names;
  const ph = derived.pigeonhole, w = derived.w, p = state.p;
  const repeated = ph ? ph.path[ph.split.end] : null;

  const rungs: Rung[] = [
    {
      title: <>How to choose {P}</>, open: "Show this hint",
      promise: <>What makes a number safe to choose for {P}.</>,
      body: () => (
        <p className="out-caption">
          Think of a DFA for {L}. Reading a string, it is in one state before the first symbol and one more after each symbol.
          What has to happen within the first few symbols, if there are more of them than the DFA has states? Choose {P} so that
          it always does.
        </p>
      ),
    },
    {
      title: <>Where to cut {W}</>, open: "Show this hint",
      promise: <>Trace {W} through a DFA for {L} and find a loop.</>,
      body: () => (
        <>
          {!w || !p ? <p className="out-caption">Choose {P} first: this hint traces the adversary's {W}.</p> : (
            <>
              <p className="out-caption">
                Here is a DFA for {L}. Reading the first {symbols(p)} of {W} <StringToken value={w} />, it goes through these states:
              </p>
              <ol className="path trace" aria-label="States the DFA visits">
                {traceFirst(lang.hintDfa, w, p).map((s, i) => (
                  <li key={i}>
                    {i > 0 && (
                      <span className={"path-sym" + (ph && i > ph.split.start && i <= ph.split.end ? " is-y" : "")} aria-label={`reads ${w[i - 1]}`}>{w[i - 1]}</span>
                    )}
                    <span className={"path-state" + (ph && (i === ph.split.start || i === ph.split.end) ? " is-loop" : "")}>{names[s]}</span>
                  </li>
                ))}
              </ol>
              {ph ? (
                <>
                  <p className="out-caption">
                    <code className="state-name">{names[repeated!]}</code> comes up twice: after <StringToken value={w.slice(0, ph.split.start)} /> and
                    again after <StringToken value={w.slice(0, ph.split.end)} />. Reading the symbols in between,{" "}
                    <StringToken value={w.slice(ph.split.start, ph.split.end)} />, takes the DFA from {names[repeated!]} back to itself, so
                    repeating them any number of times, or leaving them out, ends where {W} ends.
                  </p>
                  {lang.says?.[repeated!] && (
                    <p className="out-caption">
                      What the strings that lead to {names[repeated!]} have in common: <span className="notation"><TypesetSpec text={lang.says[repeated!]!} /></span>.
                    </p>
                  )}
                </>
              ) : (
                <p className="out-caption">
                  No state repeats within the first {symbols(p)}. This DFA has {n} states, so a repeat is only guaranteed once {P} is
                  at least {n}.
                </p>
              )}
              <div className="rung-figure"><Diagram model={lang.hintModel} title="A DFA for L" active={repeated === null ? undefined : new Set([repeated])} /></div>
            </>
          )}
        </>
      ),
    },
    {
      title: "The full proof", open: "Show the full proof…", solution: true,
      promise: <>The argument that works for every regular language, and the smallest {P} for this one.</>,
      body: () => (
        <>
          <ol className="proof">
            <li>Let <i className="math">M</i> be a DFA for {L}, with {n} states, and let {P} {op("=")} {n}.</li>
            <li>
              Take any {W} {op("∈")} {L} with |{W}| {op("≥")} {P}, and let <i className="math">q</i><sub>0</sub>, …, <i className="math">q<sub>p</sub></i> be
              the states <i className="math">M</i> is in after reading the first 0, 1, …, {P} symbols of {W}.
            </li>
            <li>
              That is {P} + 1 states, but <i className="math">M</i> has only {P}, so two are the same: <i className="math">q<sub>i</sub></i> {op("=")} <i className="math">q<sub>j</sub></i> for
              some <i className="math">i</i> {op("<")} <i className="math">j</i> {op("≤")} {P}.
            </li>
            <li>
              Let <i className="math">x</i> be the first <i className="math">i</i> symbols, <i className="math">y</i> the next <i className="math">j</i> − <i className="math">i</i>,
              and <i className="math">z</i> the rest. Then {W} {op("=")} <i className="math">xyz</i>, |<i className="math">xy</i>| {op("=")} <i className="math">j</i> {op("≤")} {P} and
              |<i className="math">y</i>| {op("=")} <i className="math">j</i> − <i className="math">i</i> {op(">")} 0.
            </li>
            <li>
              Reading <i className="math">y</i> takes <i className="math">M</i> from <i className="math">q<sub>i</sub></i> back to <i className="math">q<sub>i</sub></i>, so
              for every {K} {op("∈")} ℕ, <i className="math">xy<sup>k</sup>z</i> ends in the same state as {W}, which accepts. So <i className="math">xy<sup>k</sup>z</i> {op("∈")} {L}. <span className="qed" aria-hidden="true" />
            </li>
          </ol>
          <p className="out-caption">
            Any {P} {op("≥")} {n} works. The smallest pumping length for this {L} is {derived.pumpingLength}
            {derived.pumpingLength !== null && derived.pumpingLength < n && <>: fewer than the DFA's states, because the pigeonhole argument only shows that {n} is enough</>}.
          </p>
          <div className="actions">
            {ph && <button type="button" className="btn-quiet" onClick={() => dispatch({ type: "lengths", x: ph.split.start, y: ph.split.end - ph.split.start })}>Cut {W} at the loop</button>}
            <button type="button" className="btn-quiet" onClick={() => dispatch({ type: "hideSolution" })}>Hide the proof</button>
          </div>
        </>
      ),
    },
  ];

  return (
    <section className="stuck" aria-labelledby={headingId}>
      <div className="out">
        <h2 id={headingId} className="h-section" tabIndex={-1}>Stuck?</h2>
        <p className="out-caption">Each hint gives away a little more. Open them only as far as you need.</p>
        <HintLadder rungs={rungs} opened={state.hintsOpened} onOpen={(step) => dispatch({ type: "openHint", step })} />
      </div>
    </section>
  );
}

/** The states visited on w's first p symbols. */
function traceFirst(d: { start: number; alphabet: string[]; delta: number[][] }, w: string, p: number): number[] {
  const path = [d.start];
  for (const ch of w.slice(0, p)) path.push(d.delta[path[path.length - 1]][d.alphabet.indexOf(ch)]);
  return path;
}
