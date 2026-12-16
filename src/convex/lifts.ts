import { v } from "convex/values";
import { mutation } from "./_generated/server";
import { loadSeat, requireScore, seatRecord } from "./access";

/**
 * Blue sky: raise the idea.
 *
 * A lift does not replace the original and does not score it. It names the
 * bigger version the idea could become, what the lift adds, and why the idea
 * can carry it. The original stays underneath on the record.
 */
export const add = mutation({
  args: {
    ideaId: v.id("ideas"),
    lift: v.string(),
    adds: v.optional(v.string()),
    why: v.optional(v.string()),
  },
  handler: async (ctx, { ideaId, lift, adds, why }) => {
    const idea = await ctx.db.get(ideaId);
    if (!idea) throw new Error("Idea not found.");

    const seat = await loadSeat(ctx, idea.roomId);
    requireScore(seat);

    const clean = lift.trim().slice(0, 400);
    if (clean.length < 8) {
      throw new Error("Say how it gets bigger, in one line.");
    }

    await ctx.db.insert("lifts", {
      roomId: idea.roomId,
      ideaId,
      contributor: seatRecord(seat.name),
      kind: seat.kind,
      lift: clean,
      adds: adds?.trim().slice(0, 240) || undefined,
      why: why?.trim().slice(0, 240) || undefined,
    });
  },
});
