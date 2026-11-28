const op = (s: string) => <span className="m-op">{s}</span>;
const it = (s: string) => <i>{s}</i>;

/** The notes' definition of "pumpable", one quantifier per move; `current` (1–4) is the move being played. */
const PARTS = [
  { who: "you", body: <>∃{it("p")} {op(">")} 0</> },
  { who: "adversary", body: <>∀{it("w")} {op("∈")} {it("L")}. |{it("w")}| {op("≥")} {it("p")} {op("⟹")}</> },
  { who: "you", body: <>∃{it("x")}, {it("y")}, {it("z")}. {it("w")} {op("=")} {it("xyz")}, |{it("xy")}| {op("≤")} {it("p")}, |{it("y")}| {op(">")} 0</> },
  { who: "adversary", body: <>∀{it("k")} {op("∈")} ℕ. {it("x")}{it("y")}<sup>{it("k")}</sup>{it("z")} {op("∈")} {it("L")}</> },
];

export function Statement({ current }: { current: number }) {
  return (
    <p className="statement math">
      <span className="sr-only">
        L is pumpable if there is a p greater than 0 such that for every w in L of length at least p, there are x, y, z with
        w = xyz, |xy| at most p and |y| greater than 0, such that for every natural number k, x y to the k z is in L.
      </span>
      {PARTS.map((part, i) => (
        <span key={i} className={"statement-part" + (i + 1 === current ? " is-current" : i + 1 < current ? " is-done" : "")} aria-hidden="true">
          <span className="statement-body">{part.body}</span>
          <span className="statement-who">{part.who}</span>
        </span>
      ))}
    </p>
  );
}
