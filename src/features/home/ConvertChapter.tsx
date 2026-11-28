/** The Regex ⇄ Automata chapter: the constructions from the BIG RESULT's proof, run on one regex, a step at a time. */
import { useId, useMemo, useState, type ReactNode } from "react";
import { automatonText, convertAutomaton, convertRegex } from "../../engine/index.ts";
import { Diagram } from "../../diagram/LazyDiagram.tsx";
import { Pipeline } from "../../ui/Pipeline.tsx";
import { SubsetTable } from "../../ui/SubsetTable.tsx";
import { MergeTable } from "../../ui/MergeTable.tsx";
import { TypesetRegex } from "../../ui/Typeset.tsx";
import { ChapterLink } from "./ChapterLink.tsx";

const REGEX = "(a+b)*ab";
const R = <i className="math">R</i>;

type Step = "nfa" | "dfa" | "minimal";
const STEPS: { id: Step; name: string; detail: string; caption: ReactNode }[] = [
  { id: "nfa", name: "NFA", detail: "built piece by piece",
    caption: <>Each symbol of {R} is two states joined by that symbol, and union, concatenation and star are wired together with ε-moves.</> },
  { id: "dfa", name: "DFA", detail: "the subset construction",
    caption: <>Each DFA state is the set of NFA states the NFA could be in after the same input. A set is accepting when it holds an accepting NFA state (in bold).</> },
  { id: "minimal", name: "Smallest DFA", detail: "states merged",
    caption: <>States that no string can tell apart are merged into one. No DFA for this language has fewer states.</> },
];

export function ConvertChapter() {
  const ids = { h: useId(), tabs: useId() };
  const [step, setStep] = useState<Step>("nfa");
  // the engine's real output, as the converter shows it
  const c = useMemo(() => convertRegex("a b", REGEX), []);
  const back = useMemo(() => convertAutomaton("a b", automatonText(c.minimal)).regex, [c]);
  const accepting = useMemo(() => new Set(c.nfa.names.filter((_, i) => c.nfa.accept[i])), [c]);
  const current = STEPS.find((s) => s.id === step)!;

  return (
    <section className="chapter chapter-band" aria-labelledby={ids.h}>
      <div className="chapter-inner">
        <h3 id={ids.h} className="chapter-h">Regex ⇄ Automata</h3>
        <p className="chapter-lede">The constructions from the proof of the BIG RESULT, run on one regular expression. Pick a step to see what it builds.</p>

        <div className="chain">
          <p className="chain-input"><span className="math">{R} <span className="m-op">=</span> <TypesetRegex text={REGEX} /></span></p>
          <span className="pipeline-arrow" aria-hidden="true">→</span>
          <Pipeline steps={STEPS} selected={step} onSelect={setStep} label="Automata built from R, in order" idBase={ids.tabs} />
        </div>

        <div role="tabpanel" id={`${ids.tabs}-panel`} aria-labelledby={`${ids.tabs}-${step}`} className="chain-panel">
          <p className="chain-caption">{current.caption}</p>
          <div className={"chain-figure figure" + (step !== "nfa" ? " has-aside" : "")}>
            <div><Diagram key={step} model={c[step]} title={`${current.name} for R = ${REGEX}`} bare /></div>
            {step === "dfa" && <SubsetTable names={c.dfa.names} subsets={c.subsets} accepting={accepting} />}
            {step === "minimal" && <MergeTable names={c.minimal.names} merged={c.merged} caption="Which DFA states each one merges" />}
          </div>
        </div>

        <p className="chain-back">
          And back: removing the smallest DFA's states one at a time, writing regular expressions on its edges as it goes, leaves
          {" "}<span className="math nowrap"><TypesetRegex text={back} /></span>. It looks nothing like {R}, but it describes the same language.
        </p>
        <ChapterLink href="#/convert" name="Regex ⇄ Automata" />
      </div>
    </section>
  );
}
