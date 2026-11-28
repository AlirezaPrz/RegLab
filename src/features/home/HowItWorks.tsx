/**
 * How each tool works, one chapter per tool, each laid out the way its tool works: Regular Languages as
 * a scroll walkthrough beside a pinned mini tool, Regex ⇄ Automata as its pipeline, Pumping Lemma as
 * the game under its definition.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { readLanguage, readAnswer, checkAnswer, samples } from "../../engine/index.ts";
import { Definition } from "../../ui/Typeset.tsx";
import { StringToken } from "../../ui/StringToken.tsx";
import { Diagram } from "../../diagram/LazyDiagram.tsx";
import { Verdict, conflationClaimNumber } from "../check/FeedbackPanel.tsx";
import { ChapterLink } from "./ChapterLink.tsx";
import { ConvertChapter } from "./ConvertChapter.tsx";
import { PumpingChapter } from "./PumpingChapter.tsx";

// a DFA for "exactly one a" that can't tell one a from two, so every part of the feedback appears
const LANGUAGE = { alphabet: "a b", text: "#_a(w) = 1" };
const ANSWER = "start: q0\naccept: q1\nq0 b q0\nq0 a q1\nq1 a,b q1";

const STEPS = [
  { title: "Describe the language.", text: "Pick an example or write your own in course notation. RegLab typesets it and lists strings that are in it and not, so you can check it means what you think." },
  { title: "Write your answer.", text: "A regular expression, or a DFA or NFA written one transition per line. Symbols like ε and ∅ have their own keys." },
  { title: "Get the shortest string it gets wrong.", text: "If your answer is wrong, you see the shortest string it wrongly accepts or rejects, not just a red cross." },
  { title: "See where it loses information.", text: "For a DFA, RegLab names two strings that reach the same state but must be told apart, and marks that state on your diagram." },
];

type Demo = ReturnType<typeof buildDemo>;

// everything on the stage is the engine's real output for this example
function buildDemo() {
  const lang = readLanguage(LANGUAGE.alphabet, LANGUAGE.text);
  const answer = readAnswer("automaton", ANSWER, lang.alphabet);
  return { lang, answer, fb: checkAnswer(answer, lang), sample: samples(lang, 5) };
}

/** True while the viewport matches the media query. */
function useMedia(query: string) {
  const [match, setMatch] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatch(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [query]);
  return match;
}

/** The mini tool with `step`'s parts highlighted. On phones (`only`) each step renders just its own parts. */
function Stage({ demo, step, only = false }: { demo: Demo; step: number; only?: boolean }) {
  const { lang, answer, fb, sample } = demo;
  const parts = [
    { show: [0], el: (
      <div key="lang" className="stage-part stage-lang">
        <p className="stage-def"><Definition alphabet={lang.alphabet} text={LANGUAGE.text} /></p>
        <p className="stage-samples">
          <span className="muted">In <i className="math">L</i></span> {sample.yes.map((w) => <StringToken key={w} value={w} />)}
        </p>
      </div>
    ) },
    { show: [1], el: <div key="answer" className="stage-part stage-answer"><pre className="stage-code">{ANSWER}</pre></div> },
    { show: [1, 3], el: (
      <div key="diagram" className="stage-part stage-diagram">
        {answer.kind !== "regex" && (
          <Diagram model={answer.model} title="The answer's DFA" bare
            marked={fb.conflated?.studentState ?? null}
            markedTag={fb.conflated ? `(${conflationClaimNumber(fb)})` : undefined} />
        )}
      </div>
    ) },
    { show: [2, 3], el: <div key="verdict" className="stage-part stage-verdict"><Verdict answer={answer} fb={fb} stale={false} /></div> },
  ];
  return (
    <div className={"how-stage" + (only ? " is-inline" : "")} data-step={step} role="group"
      aria-label={`Example: checking a DFA for “exactly one a”, step ${step + 1}`}>
      {parts.filter((p) => !only || p.show.includes(step)).map((p) => p.el)}
    </div>
  );
}

export function HowItWorks() {
  return (
    <>
      <RegularChapter />
      <ConvertChapter />
      <PumpingChapter />
    </>
  );
}

/** As four steps scroll by, a pinned mini tool highlights the part each describes. */
function RegularChapter() {
  const demo = useMemo(buildDemo, []);
  const narrow = useMedia("(max-width: 900px)");
  const [step, setStep] = useState(0);
  const stepRefs = useRef<(HTMLLIElement | null)[]>([]);
  useEffect(() => {
    // the step crossing the middle of the viewport is current
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) setStep(Number((e.target as HTMLElement).dataset.step));
    }, { rootMargin: "-50% 0px -50% 0px" });
    stepRefs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <section className="how" aria-labelledby="how-regular">
      <h2 id="how-each" className="how-h" tabIndex={-1}>How each tool works</h2>
      <div className="chapter-panel">
        <h3 id="how-regular" className="chapter-h">Regular Languages</h3>
        <p className="chapter-lede">Answer a description with a regular expression, DFA or NFA, and see exactly where your answer goes wrong.</p>
        <div className="how-grid">
          <div>
            <ol className="how-steps">
              {STEPS.map((s, i) => (
                <li key={i} ref={(el) => { stepRefs.current[i] = el; }} data-step={i} className={i === step ? "is-current" : undefined}>
                  <h4 className="how-step-title"><span className="how-step-n" aria-hidden="true">{i + 1}</span>{s.title}</h4>
                  <p>{s.text}</p>
                  {narrow && <Stage demo={demo} step={i} only />}
                </li>
              ))}
            </ol>
            <ChapterLink href="#/regular" name="Regular Languages" />
          </div>
          {!narrow && <Stage demo={demo} step={step} />}
        </div>
      </div>
    </section>
  );
}
