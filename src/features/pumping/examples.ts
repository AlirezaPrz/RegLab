import type { LanguageSource } from "../../engine/index.ts";

/**
 * Regular languages to show pumpable; the first is the default. Their smallest pumping lengths
 * range from 1 (a*b*) to 4 (contains aba), some below their DFA's size, and one is finite.
 */
export const EXAMPLES: { name: string; alphabet: string; source: LanguageSource; text: string }[] = [
  { name: "Ends in aa", alphabet: "a b", source: "spec", text: "ends in aa" },
  { name: "Copies of ab: (ab)*", alphabet: "a b", source: "regex", text: "(ab)*" },
  { name: "An even number of a's", alphabet: "a b", source: "spec", text: "#_a(w) mod 2 = 0" },
  { name: "Contains aba", alphabet: "a b", source: "spec", text: "#_aba(w) > 0" },
  { name: "Some a's, then some b's: a*b*", alphabet: "a b", source: "regex", text: "a*b*" },
  { name: "First and last symbols the same", alphabet: "a b", source: "spec", text: "first = last" },
  { name: "Exactly two a's", alphabet: "a b", source: "spec", text: "#_a(w) = 2" },
  { name: "Shorter than 3 symbols", alphabet: "a b", source: "spec", text: "|w| < 3" },
];
