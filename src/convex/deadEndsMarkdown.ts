export type DeadEndEntry = {
  tried: string;
  whyFailed: string;
  fix: string | null;
  author: string;
  createdAt: number;
};

/** The portable file: copy it or fetch it. Plain Markdown, no app needed. */
export function buildDeadEndsMarkdown(
  projectLabel: string,
  entries: DeadEndEntry[],
): string {
  const lines = [
    "# Dead Ends",
    "",
    `Project: ${projectLabel}`,
    "",
    "What was already tried, and why it failed. Read this before proposing an approach.",
    "",
  ];
  if (entries.length === 0) {
    lines.push("No dead ends recorded yet.", "");
    return lines.join("\n");
  }
  for (const entry of entries) {
    lines.push(`## ${entry.tried}`);
    lines.push(`- **Why it failed:** ${entry.whyFailed}`);
    if (entry.fix) lines.push(`- **Try instead:** ${entry.fix}`);
    lines.push(
      `- Added by ${entry.author} on ${new Date(entry.createdAt).toISOString().slice(0, 10)}`,
    );
    lines.push("");
  }
  return lines.join("\n");
}
