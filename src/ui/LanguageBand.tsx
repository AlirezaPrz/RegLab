import { useId, useRef } from "react";
import type { InputError, Samples } from "../engine/index.ts";
import { FieldError, selectInInput } from "./FieldError.tsx";
import { AlphabetField } from "./AlphabetField.tsx";
import { SampleStrings } from "./SampleStrings.tsx";
import { SymbolKeys } from "./SymbolKeys.tsx";
import { Definition, TypesetRegex } from "./Typeset.tsx";
import { Segmented } from "./Segmented.tsx";

/** The description forms, shown under "Condition syntax". */
const SYNTAX: [string, string][] = [
  ["#_ab(w) = 1", "how often ab appears"],
  ["#_bab(w) > 0", "contains bab"],
  ["starts with aba", "prefix"],
  ["ends in aa", "suffix"],
  ["|w| = 3", "length"],
  ["first = last", "first and last symbols"],
  ["sum mod 3 = 0", "sum of the digits (digit alphabets)"],
  ["= != >= <= > <", "compare a count, length or sum"],
  ["mod 2 = 0", "even; mod m = r in general"],
  ["and  or  xor  not", "combine, with ( )"],
];

const SPEC_HELP = (
  <details className="syntax">
    <summary>Condition syntax</summary>
    <dl>
      {SYNTAX.map(([k, v]) => <div key={k}><dt><code>{k}</code></dt><dd>{v}</dd></div>)}
    </dl>
  </details>
);

export type Source = "spec" | "regex";

/**
 * The language band shared by the tools: an example or your own language, typeset with sample
 * strings. A tool that passes `onSource` also takes the language as a regex.
 */
export function LanguageBand({ examples, picked, onPick, onOwn, onExamples, onBlank, alphabet, onAlphabet, text, onText,
  source = "spec", onSource, language, error, samples, onTry, note = "Check these match what you meant." }: {
  examples: { name: string }[];
  picked: number | "own";
  onPick: (i: number) => void;
  onOwn: () => void;
  onExamples: () => void;
  onBlank: () => void;
  alphabet: string;
  onAlphabet: (v: string) => void;
  text: string;
  onText: (v: string) => void;
  source?: Source;
  onSource?: (s: Source) => void;
  language: { alphabet: string[] } | null;
  error: InputError | null;
  samples: Samples | null;
  onTry?: (w: string) => void;
  /** under the sample strings */
  note?: string;
}) {
  const ids = { head: useId(), ex: useId(), src: useId(), lang: useId(), help: useId(), err: useId() };
  const langRef = useRef<HTMLTextAreaElement>(null);
  const rxRef = useRef<HTMLInputElement>(null);
  // an empty language is still being written, not an error
  const showErr = error && (error.field === "alphabet" || text.trim() !== "");
  const langErr = showErr && error!.field !== "alphabet" ? error : null;
  const alphaErr = showErr && error!.field === "alphabet" ? error : null;
  const regex = source === "regex";

  return (
    <section className="band" aria-labelledby={ids.head}>
      <div className="band-inner">
        <div>
          <div className="lang-head">
            <h2 id={ids.head} className="h-section">The language</h2>
            <Segmented labelledBy={ids.head} value={picked === "own" ? "own" : "examples"}
              options={[{ value: "examples", label: "Examples" }, { value: "own", label: "Your own" }]}
              onChange={(v) => (v === "own" ? onOwn() : onExamples())} />
          </div>

          {picked !== "own" ? (
            <>
              {/* phones get a compact list instead of the cards (see app.css) */}
              <div className="examples-select field">
                <label htmlFor={ids.ex + "-select"} className="sr-only">Example language</label>
                <select id={ids.ex + "-select"} value={picked} onChange={(e) => onPick(Number(e.target.value))}>
                  {examples.map((ex, i) => <option key={i} value={i}>{ex.name}</option>)}
                </select>
              </div>
              <fieldset className="examples">
                <legend className="sr-only">Example languages</legend>
                {examples.map((ex, i) => (
                  <label key={i} className={"example" + (picked === i ? " is-on" : "")}>
                    <input type="radio" name={ids.ex} checked={picked === i} onChange={() => onPick(i)} />
                    <span className="example-name">{ex.name}</span>
                  </label>
                ))}
              </fieldset>
              <p className="help examples-note">The selected language is written out in course notation, with strings that are and aren't in it.</p>
              <div className="examples-foot">
                <button type="button" className="btn-quiet" onClick={onOwn}>Edit this one</button>
                <button type="button" className="linkish-quiet" onClick={onBlank}>Start from blank</button>
              </div>
            </>
          ) : (
            <>
              <AlphabetField value={alphabet} error={alphaErr} onChange={onAlphabet} />
              {onSource && (
                <div className="field">
                  <span className="label" id={ids.src}>Given as</span>
                  <Segmented labelledBy={ids.src} value={source} onChange={onSource}
                    options={[{ value: "spec", label: "A description" }, { value: "regex", label: "A regular expression" }]} />
                </div>
              )}
              {regex ? (
                <div className="field">
                  <label htmlFor={ids.lang}>Regular expression <i className="math">R</i></label>
                  <input id={ids.lang} ref={rxRef} className="mono input-lg" type="text" value={text} placeholder="(a+b)*aa"
                    spellCheck={false} autoComplete="off" autoCapitalize="off"
                    aria-invalid={!!langErr} aria-describedby={[ids.help, langErr ? ids.err : ""].join(" ").trim()}
                    onChange={(e) => onText(e.target.value)} />
                  <SymbolKeys target={rxRef} value={text} label="Regular expression symbols" onChange={onText} />
                  {langErr && <FieldError id={ids.err} error={langErr} source={text} onLocate={() => selectInInput(rxRef.current, langErr.from ?? 0, langErr.to ?? 0)} />}
                  <p id={ids.help} className="help">Use <code>+</code> for union, <code>*</code> for star and <code>ε</code> for the empty string.</p>
                </div>
              ) : (
                <div className="field">
                  <label htmlFor={ids.lang}>All strings w such that…</label>
                  <textarea id={ids.lang} ref={langRef} className="mono" rows={2} value={text}
                    placeholder="ends in aa and |w| mod 2 = 0"
                    spellCheck={false} autoComplete="off" autoCapitalize="off"
                    aria-invalid={!!langErr} aria-describedby={[ids.help, langErr ? ids.err : ""].join(" ").trim()}
                    onChange={(e) => onText(e.target.value)} />
                  {langErr && <FieldError id={ids.err} error={langErr} source={text} onLocate={() => selectInInput(langRef.current, langErr.from ?? 0, langErr.to ?? 0)} />}
                  <div id={ids.help} className="help">Describe which strings are in the language. {SPEC_HELP}</div>
                </div>
              )}
            </>
          )}
        </div>

        <div className="band-definition" aria-live="polite">
          {language ? (
            <>
              <p className="definition">
                {regex
                  ? <span className="math"><i>L</i> <span className="m-op">=</span> <i>L</i>(<TypesetRegex text={text} />)</span>
                  : <Definition alphabet={language.alphabet} text={text} />}
              </p>
              {samples && <SampleStrings samples={samples} of={<i className="math">L</i>} onTry={onTry} />}
              <p className="help">{note}</p>
            </>
          ) : (
            <p className="definition definition-empty"><span className="math"><i>L</i> <span className="m-op">=</span> ?</span></p>
          )}
        </div>
      </div>
    </section>
  );
}
