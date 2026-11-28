import { show, type Split } from "../../engine/index.ts";

const op = (s: string) => <span className="m-op">{s}</span>;

/** xyᵏz with every copy of y tinted, as a string token. */
export function Pumped({ w, split, k }: { w: string; split: Split; k: number }) {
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

/** xyᵏz for small k, and the k that breaks the split (`broken`), if any. */
export function PumpRows({ w, split, broken }: { w: string; split: Split; broken: number | null }) {
  return (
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
  );
}
