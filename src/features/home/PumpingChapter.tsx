/** The Pumping Lemma chapter: one game on L((ab)*), each move set under the quantifier it plays. */
import { useEffect, useId, useMemo, useRef, type CSSProperties, type ReactNode, type RefObject } from "react";
import { beatingWord, pumpSplit, readPumpLanguage, type Split } from "../../engine/index.ts";
import { Icon } from "../../ui/Icon.tsx";
import { StringToken } from "../../ui/StringToken.tsx";
import { TypesetRegex } from "../../ui/Typeset.tsx";
import { QUANTIFIERS } from "../pumping/Statement.tsx";
import { WordStrip } from "../pumping/WordStrip.tsx";
import { PumpRows } from "../pumping/Pumped.tsx";
import { ChapterLink } from "./ChapterLink.tsx";

const P = 2, W = "abab", SPLIT: Split = { start: 0, end: 2 };
const it = (s: string) => <i className="math">{s}</i>;

/**
 * Hides the moves until the board scrolls into view, then plays them in turn order. It never hides
 * them when motion is reduced or the board is already on screen, so nothing can stay hidden.
 */
function usePlay(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    el.dataset.play = "armed";
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      el.dataset.play = "played";
      io.disconnect();
    }, { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
}

export function PumpingChapter() {
  const headingId = useId();
  const board = useRef<HTMLDivElement>(null);
  usePlay(board);
  // the engine's real verdicts on this game
  const game = useMemo(() => {
    const { dfa } = readPumpLanguage("a b", "regex", "(ab)*");
    return { reply: pumpSplit(dfa, W, SPLIT), proved: beatingWord(dfa, P) === null };
  }, []);

  const moves: { play: ReactNode; caption: ReactNode }[] = [
    { play: <p className="board-value math"><i>p</i> <span className="m-op">=</span> {P}</p>,
      caption: <>You choose the pumping length.</> },
    { play: <p className="board-value"><span className="math"><i>w</i> <span className="m-op">=</span></span> <StringToken value={W} /></p>,
      caption: <>The adversary picks a string in {it("L")} at least that long.</> },
    { play: <WordStrip w={W} cuts={[SPLIT.start, SPLIT.end]} p={P} label="w = abab cut into x = ε, y = ab and z = ab" />,
      caption: <>You cut it so that {it("y")} is not empty and {it("xy")} fits in the first {it("p")} symbols.</> },
    { play: <PumpRows w={W} split={SPLIT} broken={game.reply.k} />,
      caption: game.reply.k === null ? <>The adversary tries every {it("k")}, and each {it("xy")}<sup>{it("k")}</sup>{it("z")} is still in&nbsp;{it("L")}.</> : null },
  ];

  return (
    <section className="chapter" aria-labelledby={headingId}>
      <div className="chapter-panel">
        <h3 id={headingId} className="chapter-h">Pumping Lemma</h3>
        <p className="chapter-lede">
          Show a regular language is pumpable by playing its definition as a game. Here{" "}
          <span className="math nowrap"><i>L</i> <span className="m-op">=</span> <i>L</i>(<TypesetRegex text="(ab)*" />)</span>.
        </p>

        <div ref={board} className="board-wrap">
          <ol className="board" aria-label="One game, move by move">
            {QUANTIFIERS.map((q, i) => (
              <li key={i} className="board-move" style={{ "--i": i } as CSSProperties}>
                <p className="board-q"><span className="math">{q.body}</span><span className="board-who">{q.who}</span></p>
                <p className="board-caption">{moves[i].caption}</p>
                <div className="board-play">{moves[i].play}</div>
              </li>
            ))}
          </ol>
          {game.reply.k === null && game.proved && (
            <div className="verdict verdict-good board-verdict" style={{ "--i": 4 } as CSSProperties}>
              <div className="verdict-head">
                <span className="verdict-mark"><Icon name="check" size={20} /></span>
                <p className="verdict-title"><i className="math">L</i> is pumpable.</p>
              </div>
              <p className="verdict-lede">
                {it("p")} <span className="m-op">=</span> {P} works for every {it("w")} <span className="m-op">∈</span> {it("L")} with
                |{it("w")}| <span className="m-op">≥</span> {P}, not only this one: the tool checks them all. <span className="qed" aria-hidden="true" />
              </p>
            </div>
          )}
        </div>
        <p className="chapter-note">Stuck on another language? The hints trace {it("w")} through a DFA for {it("L")} and point at the loop to cut.</p>
        <ChapterLink href="#/pumping" name="Pumping Lemma" />
      </div>
    </section>
  );
}
