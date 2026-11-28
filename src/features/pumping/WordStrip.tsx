import type { CSSProperties } from "react";
import { show, type Split } from "../../engine/index.ts";

/**
 * w as a row of letter cells with textbook underbraces for x, y and z. With `onCut`, the gaps
 * between letters are buttons that place the two cuts. The first p cells sit on a tinted field:
 * x and y have to fit inside it.
 */
export function WordStrip({ w, cuts = [], p = null, onCut, label }: {
  w: string;
  cuts?: number[];
  p?: number | null;
  onCut?: (at: number) => void;
  label: string;
}) {
  const split: Split | null = cuts.length === 2 ? { start: Math.min(...cuts), end: Math.max(...cuts) } : null;
  const reach = p === null ? 0 : Math.min(p, w.length);
  const part = (i: number) => (!split ? null : i < split.start ? "x" : i < split.end ? "y" : "z");
  const braces = split ? ([["x", 0, split.start], ["y", split.start, split.end], ["z", split.end, w.length]] as const) : [];

  return (
    <div className="strip" role="group" aria-label={label}>
      <div className="strip-scroll">
        <div className="strip-row" style={{ "--reach": reach } as CSSProperties}>
          {reach > 0 && <span className="strip-reach" aria-hidden="true" />}
          {[...w].map((ch, i) => (
            <span key={i} className="strip-unit">
              <Gap at={i} w={w} cut={cuts.includes(i)} onCut={onCut} />
              <span className={"strip-cell" + (part(i) === "y" ? " is-y" : "")}>{ch}</span>
            </span>
          ))}
          <Gap at={w.length} w={w} cut={cuts.includes(w.length)} onCut={onCut} />
        </div>
        {split && (
          <div className="strip-braces" aria-hidden="true">
            {braces.map(([name, from, to]) => to > from && (
              <span key={name} className={"strip-brace" + (name === "y" ? " is-y" : "")}
                style={{ "--from": from, "--n": to - from } as CSSProperties}>
                <i className="math">{name}</i>
              </span>
            ))}
          </div>
        )}
      </div>
      {w === "" && <p className="help">w = {show(w)}</p>}
    </div>
  );
}

function Gap({ at, w, cut, onCut }: { at: number; w: string; cut: boolean; onCut?: (at: number) => void }) {
  if (!onCut) return <span className={"strip-gap" + (cut ? " is-cut" : "")} aria-hidden="true" />;
  const where = at === 0 ? "before the first symbol" : at === w.length ? "after the last symbol" : `after symbol ${at} (${w[at - 1]})`;
  return (
    <button type="button" className={"strip-gap" + (cut ? " is-cut" : "")} aria-pressed={cut}
      aria-label={`${cut ? "Remove the cut" : "Cut"} ${where}`} onClick={() => onCut(at)} />
  );
}
