import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

/** Read is open to everyone. No account, no room, no ceremony. */
export const list = query({
  args: { project: v.optional(v.string()) },
  handler: async (ctx, { project }) => {
    const rows = project
      ? await ctx.db
          .query("deadEnds")
          .withIndex("by_project", (q) => q.eq("project", slugify(project)))
          .collect()
      : await ctx.db.query("deadEnds").collect();

    return rows
      .sort((a, b) => b._creationTime - a._creationTime)
      .slice(0, 200)
      .map((row) => ({
        _id: row._id,
        project: row.project,
        tried: row.tried,
        whyFailed: row.whyFailed,
        fix: row.fix ?? null,
        author: row.author,
        createdAt: row._creationTime,
      }));
  },
});

/** Every project with at least one dead end, most recently active first. */
export const projects = query({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db.query("deadEnds").collect();
    const counts = new Map<
      string,
      { project: string; count: number; latestAt: number }
    >();
    for (const row of rows) {
      const found = counts.get(row.project);
      if (found) {
        found.count += 1;
        found.latestAt = Math.max(found.latestAt, row._creationTime);
      } else {
        counts.set(row.project, {
          project: row.project,
          count: 1,
          latestAt: row._creationTime,
        });
      }
    }
    return [...counts.values()].sort((a, b) => b.latestAt - a.latestAt);
  },
});

/** Adding takes a signed-in person, so every dead end has a name on it. */
export const add = mutation({
  args: {
    project: v.string(),
    tried: v.string(),
    whyFailed: v.string(),
    fix: v.optional(v.string()),
  },
  handler: async (ctx, { project, tried, whyFailed, fix }) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) throw new Error("Sign in to add a dead end.");

    const cleanProject = slugify(project);
    if (cleanProject.length < 2) throw new Error("Name the project.");

    const cleanTried = tried.trim().slice(0, 160);
    if (cleanTried.length < 4) throw new Error("Say what was tried.");

    const cleanWhy = whyFailed.trim().slice(0, 500);
    if (cleanWhy.length < 4) throw new Error("Say why it failed.");

    const user = await ctx.db.get(userId);
    const author =
      (
        user?.name ??
        user?.email?.split("@")[0] ??
        "Seat"
      )
        .trim()
        .slice(0, 60) || "Seat";

    await ctx.db.insert("deadEnds", {
      project: cleanProject,
      tried: cleanTried,
      whyFailed: cleanWhy,
      fix: fix?.trim().slice(0, 240) || undefined,
      author,
      authorId: userId,
    });

    return cleanProject;
  },
});
