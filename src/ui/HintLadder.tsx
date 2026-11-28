import { useEffect, useRef, useState, type ReactNode } from "react";
import { scrollBehavior } from "./motion.ts";

export interface Rung {
  title: ReactNode;
  /** what opening it gives away, shown while it is closed */
  promise: ReactNode;
  /** the button that opens it */
  open: string;
  /** the full solution: asks before opening */
  solution?: boolean;
  body: () => ReactNode;
}

/**
 * Hints as a ladder: they open in order and stay open, so there is one action at a time. `opened`
 * counts the open rungs. The rung that just opened, or the solution that was just hidden, takes
 * focus. Remount it (with a key) when the exercise changes, to drop a pending confirmation.
 */
export function HintLadder({ rungs, opened, onOpen }: { rungs: Rung[]; opened: number; onOpen: (step: number) => void }) {
  const [confirming, setConfirming] = useState(false);
  const titles = useRef<(HTMLHeadingElement | null)[]>([]);
  const before = useRef(opened);
  useEffect(() => {
    const was = before.current;
    before.current = opened;
    if (opened === was) return;
    // opening moves to the new rung; hiding the solution moves back to it
    const el = titles.current[opened > was ? opened - 1 : opened];
    if (!el) return;
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: "start", behavior: scrollBehavior() });
  }, [opened]);

  return (
    <ol className="ladder" aria-label="Hints, in order">
      {rungs.map((r, i) => {
        const step = i + 1, isOpen = step <= opened, isNext = step === opened + 1;
        return (
          <li key={i} className={"rung" + (!isOpen && !isNext ? " is-later" : "")}>
            <h3 ref={(el) => { titles.current[i] = el; }} tabIndex={-1} className="rung-title">{r.title}</h3>
            {isOpen ? <div className="rung-body">{r.body()}</div> : (
              <>
                <p className="rung-promise">{r.promise}{!isNext && <span className="sr-only"> Opens after the hint above.</span>}</p>
                {isNext && !(r.solution && confirming) && (
                  <button type="button" className={"btn-quiet" + (r.solution ? " btn-warn" : "")}
                    onClick={() => (r.solution ? setConfirming(true) : onOpen(step))}>{r.open}</button>
                )}
                {isNext && r.solution && confirming && (
                  <div className="confirm" role="group" aria-label="Confirm showing the solution">
                    <p><strong>This shows a complete answer.</strong> Once you have seen it, this example stops being practice.</p>
                    <div className="hint-actions">
                      <button type="button" className="btn-quiet btn-warn" onClick={() => { setConfirming(false); onOpen(step); }}>Show the solution</button>
                      <button type="button" className="btn-quiet" autoFocus onClick={() => setConfirming(false)}>Keep trying</button>
                    </div>
                  </div>
                )}
              </>
            )}
          </li>
        );
      })}
    </ol>
  );
}
