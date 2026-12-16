import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { loadSeat, requireHost } from "./access";
import { MODES } from "./modes";

export const seatRoleValidator = v.union(
  v.literal("chair"),
  v.literal("seat"),
  v.literal("reader"),
);

/**
 * The roster. A seat that left still appears with the date it left, so the
 * record shows who was in the room and who was not.
 */
export const roster = query({
  args: { roomId: v.id("rooms") },
  handler: async (ctx, { roomId }) => {
    const seat = await loadSeat(ctx, roomId);
    const rows = await ctx.db
      .query("memberships")
      .withIndex("by_room", (q) => q.eq("roomId", roomId))
      .collect();

    const active = rows
      .filter((row) => row.removedAt === undefined)
      .sort((a, b) => a.createdAt - b.createdAt)
      .map((row) => ({
        _id: row._id,
        name: row.name,
        email: seat.isHost ? (row.email ?? null) : null,
        kind: row.kind,
        role: row.role,
        removedAt: null,
        createdAt: row.createdAt,
      }));

    const removed = rows
      .filter((row) => row.removedAt !== undefined)
      .map((row) => ({
        _id: row._id,
        name: row.name,
        email: seat.isHost ? (row.email ?? null) : null,
        kind: row.kind,
        role: row.role,
        removedAt: row.removedAt ?? 0,
        createdAt: row.createdAt,
      }));

    return {
      roomId,
      seats: active,
      removed,
      you: { name: seat.name, role: seat.role },
      isHost: seat.isHost,
    };
  },
});

/**
 * Add a seat. A human seat is keyed by email: the person signs in with that
 * email and is in the room. An agent seat is a named row with no login.
 */
export const invite = mutation({
  args: {
    roomId: v.id("rooms"),
    name: v.string(),
    kind: v.union(v.literal("human"), v.literal("agent")),
    role: seatRoleValidator,
    email: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const seat = await loadSeat(ctx, args.roomId);
    requireHost(seat);

    const cleanName = args.name.trim().slice(0, 60);
    if (cleanName.length < 2) throw new Error("Name the seat.");

    const email = (args.email ?? "").trim().toLowerCase();
    if (args.kind === "human" && email.length < 3) {
      throw new Error("A human seat needs the email they sign in with.");
    }

    const rows = await ctx.db
      .query("memberships")
      .withIndex("by_room", (q) => q.eq("roomId", args.roomId))
      .collect();
    const taken = rows.find((row) => {
      if (row.removedAt !== undefined) return false;
      if (args.kind === "human") {
        return (row.email ?? "").trim().toLowerCase() === email;
      }
      return row.name.trim().toLowerCase() === cleanName.toLowerCase();
    });
    if (taken) throw new Error(`${cleanName} already has a seat here.`);

    return await ctx.db.insert("memberships", {
      roomId: args.roomId,
      email: args.kind === "human" ? email : undefined,
      role: args.role,
      name: cleanName,
      kind: args.kind,
      invitedBy: seat.name,
      createdAt: Date.now(),
    });
  },
});

/** Remove a seat. The host is not removable from their own room. */
export const removeSeat = mutation({
  args: { roomId: v.id("rooms"), membershipId: v.id("memberships") },
  handler: async (ctx, { roomId, membershipId }) => {
    const seat = await loadSeat(ctx, roomId);
    requireHost(seat);

    const row = await ctx.db.get(membershipId);
    if (!row || row.roomId !== roomId) throw new Error("Seat not found.");

    await ctx.db.patch(membershipId, { removedAt: Date.now() });
    return membershipId;
  },
});

/** Change a seat's role without removing it. */
export const setRole = mutation({
  args: {
    roomId: v.id("rooms"),
    membershipId: v.id("memberships"),
    role: seatRoleValidator,
  },
  handler: async (ctx, { roomId, membershipId, role }) => {
    const seat = await loadSeat(ctx, roomId);
    requireHost(seat);

    const row = await ctx.db.get(membershipId);
    if (!row || row.roomId !== roomId) throw new Error("Seat not found.");
    await ctx.db.patch(membershipId, { role });
    return membershipId;
  },
});

/** Change the room's frame. The protocol is the same in every mode. */
export const setMode = mutation({
  args: {
    roomId: v.id("rooms"),
    mode: v.union(...MODES.map((entry) => v.literal(entry.key))),
  },
  handler: async (ctx, { roomId, mode }) => {
    const seat = await loadSeat(ctx, roomId);
    requireHost(seat);
    if (!MODES.some((entry) => entry.key === mode)) {
      throw new Error("That is not a room mode.");
    }
    await ctx.db.patch(roomId, { mode });
    return mode;
  },
});

/** Guest seats: allow anonymous sign-ins into an invited or open room. */
export const setGuestPolicy = mutation({
  args: {
    roomId: v.id("rooms"),
    allowGuests: v.boolean(),
    policy: v.union(v.literal("owner-only"), v.literal("invited"), v.literal("open")),
  },
  handler: async (ctx, { roomId, allowGuests, policy }) => {
    const seat = await loadSeat(ctx, roomId);
    requireHost(seat);
    if (allowGuests && policy === "owner-only") {
      throw new Error("Guest seats need the room to be invited or open.");
    }
    await ctx.db.patch(roomId, { allowGuests, policy });
    return roomId;
  },
});

export type RosterRow = {
  _id: string;
  name: string;
  email: string | null;
  kind: "human" | "agent";
  role: string;
  removedAt: number | null;
  createdAt: number;
};

export type RosterView = {
  roomId: string;
  seats: RosterRow[];
  removed: RosterRow[];
  you: { name: string; role: string };
  isHost: boolean;
};