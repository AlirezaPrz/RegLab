/** The landing page: what RegLab is, its tools, a walkthrough of the Regular Languages tool, and the BIG RESULT. */
import { useMemo, type ReactNode } from "react";
import { convertAutomaton, hints, readLanguage } from "../../engine/index.ts";
import { Diagram } from "../../diagram/LazyDiagram.tsx";
import { Definition, TypesetRegex } from "../../ui/Typeset.tsx";
import { WordStrip } from "../pumping/WordStrip.tsx";
import { scrollBehavior } from "../../ui/motion.ts";
import { HowItWorks } from "./HowItWorks.tsx";
import "./home.css";

// an NFA for (a+b)*ab, drawn in the converter's tile
const TILE_NFA = "start: q0\naccept: q2\nq0 a,b q0\nq0 a q1\nq1 b q2";

/** A tool's tile, with a small example of what it works with. */
function ToolTile({ name, what, href, formula, figure }: { name: string; what: ReactNode; href: string; formula: ReactNode; figure: ReactNode }) {
  return (
    <li>
      <a href={href} className="tool-link">
        <span>
          <span className="tool-name">{name}</span>
          <span className="tool-what">{what}</span>
          <span className="tool-open">Open <span aria-hidden="true">→</span></span>
        </span>
        <span className="tool-figure">
          <span className="tool-formula">{formula}</span>
          {figure}
        </span>
      </a>
    </li>
  );
}

export function HomeView() {
  // real engine output: a description's DFA, and an NFA as written
  const dfa = useMemo(() => hints(readLanguage("a b", "ends in aa")).dfa, []);
  const nfa = useMemo(() => convertAutomaton("a b", TILE_NFA).model, []);

  return (
    <div className="home">
      <section className="home-hero" aria-labelledby="home-h">
        <h1 id="home-h" className="home-title">A workbench for the<br />theory of computation.</h1>
        <p className="home-lede">
          Write an answer and RegLab tells you whether it is right. When it is not, you get the exact string where it breaks
          and why. No account and no setup.
        </p>
        <div className="home-actions">
          <a className="btn-primary btn-lg" href="#/regular">Start with Regular Languages</a>
          <a className="home-more" href="#how-each" onClick={(e) => {
            e.preventDefault();
            document.getElementById("how-each")?.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
          }}>See how each tool works <span aria-hidden="true">›</span></a>
        </div>
      </section>

      <section className="home-tools" aria-labelledby="tools-h">
        <h2 id="tools-h" className="sr-only">Tools</h2>
        <ul className="tools">
          <ToolTile name="Regular Languages" href="#/regular"
            what="Describe a language and answer with a regular expression, DFA or NFA. See the shortest string your answer gets wrong, which strings it confuses, and hints that stop short of the answer."
            formula={<Definition alphabet={["a", "b"]} text="ends in aa" />}
            figure={<Diagram model={dfa} title="Example: the smallest DFA for strings ending in aa" bare />} />
          <ToolTile name="Regex ⇄ Automata" href="#/convert"
            what="Turn a regular expression into an NFA, the DFA the subset construction makes from it, and the smallest DFA. Or turn a DFA or NFA into a regular expression."
            formula={<span className="math"><i>R</i> <span className="m-op">=</span> <TypesetRegex text="(a+b)*ab" /></span>}
            figure={<Diagram model={nfa} title="Example: an NFA for (a+b)*ab" bare />} />
          <ToolTile name="Pumping Lemma" href="#/pumping"
            what={<>Show a regular language is pumpable: choose <i className="math">p</i>, cut the adversary's <i className="math">w</i> into <i className="math">xyz</i>, and survive every <i className="math">k</i>. The hints find the loop in a DFA that makes it work.</>}
            formula={<span className="math"><i>w</i> <span className="m-op">=</span> abab <span className="m-op">∈</span> <i>L</i>(<TypesetRegex text="(ab)*" />)</span>}
            figure={<WordStrip w="abab" cuts={[0, 2]} p={2} label="Example: w = abab cut into x = ε, y = ab, z = ab" />} />
        </ul>
      </section>

      <HowItWorks />

      <section className="home-result" aria-labelledby="result-h">
        <div className="result-inner">
          <h2 id="result-h" className="result-h">The BIG RESULT</h2>
          <div className="theorem math">
            <p><strong>Theorem.</strong> Let <i>L</i> be a language. Then the following are equivalent:</p>
            <ol>
              <li><i>L</i> <span className="m-op">=</span> <i>L</i>(<i>R</i>) for some regex&nbsp;<i>R</i></li>
              <li><i>L</i> <span className="m-op">=</span> <i>L</i>(<i>M</i>) for some DFA&nbsp;<i>M</i></li>
              <li><i>L</i> <span className="m-op">=</span> <i>L</i>(<i>M</i>) for some NFA&nbsp;<i>M</i></li>
              <li><i>L</i> <span className="m-op">=</span> <i>L</i>(<i>G</i>) for some right linear CFG&nbsp;<i>G</i></li>
              <li><i>L</i> <span className="m-op">=</span> <i>L</i>(<i>G</i>) for some strict right linear CFG&nbsp;<i>G</i></li>
            </ol>
          </div>
          <p className="result-note">
            Every tool here is built on it. The regular-languages tool turns every answer into a DFA, so any two answers can be
            compared exactly. <a href="#/convert">Regex ⇄ Automata</a> runs the constructions from its proof: regex to NFA, NFA to DFA,
            and back to a regex. The <a href="#/pumping">Pumping Lemma</a> tool gets a DFA for any regular language the same way, and
            finds the loop that makes it pumpable.
          </p>
        </div>
      </section>

      {/* the page ends on the name, cropped by the bottom edge */}
      <footer className="home-foot">
        <p className="home-foot-name" aria-hidden="true">RegLab</p>
      </footer>
    </div>
  );
}
