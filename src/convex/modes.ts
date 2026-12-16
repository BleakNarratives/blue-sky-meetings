export const MODES = [
  {
    key: "blue-sky",
    label: "Blue sky",
    hint: "Generate and combine. Wide open, no verdict.",
    standard: "Anything goes, as long as it is declared.",
  },
  {
    key: "red-team",
    label: "Red team",
    hint: "Attack the idea. Awful proposals are objects of critique.",
    standard: "The best case against it, on the record.",
  },
  {
    key: "should",
    label: "Should",
    hint: "Normative deliberation. Ought carries the weight.",
    standard: "Name who pays, and who pays for it.",
  },
  {
    key: "post-mortem",
    label: "Post-mortem",
    hint: "Learn from an outcome. No new proposals.",
    standard: "What happened, what it cost, what to change.",
  },
] as const;

export type RoomMode = (typeof MODES)[number]["key"];

export function modeMeta(mode: string | undefined | null) {
  return MODES.find((entry) => entry.key === mode) ?? MODES[0];
}

export function isPostMortem(mode: string | undefined | null): boolean {
  return modeMeta(mode).key === "post-mortem";
}

/** What a contribution is allowed to be in this mode. */
export type ContributionRule =
  | "allow"
  | "critique"
  | "deliberate"
  | "no-new";

export function contributionRule(mode: string | undefined | null): ContributionRule {
  switch (modeMeta(mode).key) {
    case "blue-sky":
      return "allow";
    case "red-team":
      return "critique";
    case "should":
      return "deliberate";
    case "post-mortem":
      return "no-new";
  }
}