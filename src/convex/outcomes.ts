export const OUTCOMES = [
  {
    key: "delivered",
    label: "Delivered",
    hint: "It shipped and held up.",
  },
  {
    key: "failed",
    label: "Failed",
    hint: "It was carried and did not survive contact.",
  },
  {
    key: "abandoned",
    label: "Abandoned",
    hint: "The work stopped before it was judged.",
  },
  {
    key: "retired",
    label: "Retired",
    hint: "It served its purpose and was set down.",
  },
] as const;

export type Outcome = (typeof OUTCOMES)[number]["key"];

export function outcomeMeta(outcome: string | undefined | null) {
  return OUTCOMES.find((entry) => entry.key === outcome) ?? null;
}