import type { Dispatch } from "react";
import type { Action, Derived, WorkbenchState } from "../../state/useWorkbench.ts";
import { EXAMPLES } from "../../state/examples.ts";
import { LanguageBand } from "../../ui/LanguageBand.tsx";

/** The Regular Languages band: descriptions only. `onTry` runs a sample string through "Try a string". */
export function LanguagePanel({ state, derived, dispatch, onTry }: {
  state: WorkbenchState;
  derived: Derived;
  dispatch: Dispatch<Action>;
  onTry: (w: string) => void;
}) {
  return (
    <LanguageBand examples={EXAMPLES} picked={state.example}
      onPick={(value) => dispatch({ type: "example", value })}
      onOwn={() => dispatch({ type: "mode", value: "own" })}
      onExamples={() => dispatch({ type: "mode", value: "examples" })}
      onBlank={() => dispatch({ type: "blank" })}
      alphabet={state.alphabet} onAlphabet={(value) => dispatch({ type: "alphabet", value })}
      text={state.language} onText={(value) => dispatch({ type: "language", value })}
      language={derived.language} error={derived.languageError} samples={derived.samples} onTry={onTry}
      note="Check these match what you meant before answering." />
  );
}
