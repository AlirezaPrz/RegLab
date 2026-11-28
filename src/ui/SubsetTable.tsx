import { Fragment } from "react";

/** For a DFA from the subset construction: the set of NFA states behind each state, accepting ones in bold. */
export function SubsetTable({ names, subsets, accepting }: { names: string[]; subsets: string[][]; accepting: Set<string> }) {
  return (
    <table className="ttable side-table">
      <caption>What each DFA state stands for</caption>
      <thead><tr><th scope="col">DFA state</th><th scope="col">Set of NFA states</th></tr></thead>
      <tbody>
        {names.map((name, i) => (
          <tr key={name}>
            <th scope="row" className="mono">{name}</th>
            <td className="mono">
              {"{"}{subsets[i].map((q, k) => (
                <Fragment key={q}>{k > 0 && ", "}{accepting.has(q) ? <b>{q}</b> : q}</Fragment>
              ))}{"}"}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
