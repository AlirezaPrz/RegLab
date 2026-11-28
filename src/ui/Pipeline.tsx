import { Fragment, useRef, type ReactNode } from "react";

export interface PipelineStep<T extends string> {
  id: T;
  name: string;
  /** a short line under the name */
  detail: ReactNode;
}

/**
 * Steps in the order they happen (NFA → DFA → smallest DFA), as tabs: the arrow keys move between
 * them. Tab `id`s are `${idBase}-${step.id}` and they control the panel `${idBase}-panel`.
 */
export function Pipeline<T extends string>({ steps, selected, onSelect, label, idBase }: {
  steps: PipelineStep<T>[];
  selected: T;
  onSelect: (id: T) => void;
  label: string;
  idBase: string;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const move = (i: number) => {
    const n = (i + steps.length) % steps.length;
    onSelect(steps[n].id);
    refs.current[n]?.focus();
  };

  return (
    <div className="pipeline" role="tablist" aria-label={label}>
      {steps.map((s, i) => (
        <Fragment key={s.id}>
          {i > 0 && <span className="pipeline-arrow" aria-hidden="true">→</span>}
          <button ref={(el) => { refs.current[i] = el; }} type="button" role="tab" id={`${idBase}-${s.id}`}
            aria-selected={selected === s.id} aria-controls={`${idBase}-panel`} tabIndex={selected === s.id ? 0 : -1}
            className="pipeline-step" onClick={() => onSelect(s.id)}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") { e.preventDefault(); move(i + 1); }
              if (e.key === "ArrowLeft") { e.preventDefault(); move(i - 1); }
            }}>
            <span className="pipeline-name">{s.name}</span>
            <span className="pipeline-detail">{s.detail}</span>
          </button>
        </Fragment>
      ))}
    </div>
  );
}
