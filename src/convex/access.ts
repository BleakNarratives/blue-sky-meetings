import { getAuthUserId } from "@convex-dev/auth/server";
import type { QueryCtx, MutationCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { normaliseStage, type Stage } from "./protocol";

export type Ctx = QueryCtx | MutationCtx;

/** Policy defaults for a room written before the membership table existed. */
export const DEFAULT_POLICY = "owner-only";

export type Seat = {
  userId: Id<"users">;
  name: string;
  role: string;
  kind: "human" | "agent";
  policy: "owner-only" | "invited" | "open";
  /** True when the caller is the room's owner or a chair. */
  isHost: boolean;
  /** True when the caller is a reader: may read, may not act. */
  isReader: boolean;
  stage: Stage;
};

export class NotInRoom extends Error {
  constructor(message = "You're not in this room.") {
    super(message);
    this.name = "NotInRoom";
  }
}

function cleanName(value: string | undefined | null): string {
  return (value ?? "").trim().slice(0, 60);
}

/**
 * Resolve the signed-in seat and its role in a room.
 *
 * Every query and mutation calls this before touching data. A room with no
 * membership rows is owner-only, so old rooms and new rooms enforce the same
 * rule. A human seat matches by the email they signed in with; an agent seat
 * is a named row with no login of its own.
 */
export async function loadSeat(
  ctx: Ctx,
  roomId: Id<"rooms">,
): Promise<Seat> {
  const userId = await getAuthUserId(ctx);
  if (userId === null) throw new Error("Sign in to enter a room.");

  const room = await ctx.db.get(roomId);
  if (!room) throw new NotInRoom("Room not found.");

  const policy = (room.policy ?? DEFAULT_POLICY) as Seat["policy"];
  const stage = normaliseStage(room.stage);
  const isOwner = room.ownerId === userId;

  const user = await ctx.db.get(userId);
  const email = (user?.email ?? "").trim().toLowerCase();
  const name = cleanName(user?.name) || email.split("@")[0] || "Seat";

  let role = "owner";
  let kind: Seat["kind"] = "human";

  if (!isOwner) {
    const rows = await ctx.db
      .query("memberships")
      .withIndex("by_room", (q) => q.eq("roomId", roomId))
      .collect();
    const mine = rows.find(
      (row) =>
        row.removedAt === undefined &&
        row.kind === "human" &&
        row.email !== undefined &&
        email.length > 0 &&
        row.email.trim().toLowerCase() === email,
    );

    // "open" lets any signed-in seat in. Guests (anonymous seats) need the
    // host to allow them as well.
    const openToAll =
      policy === "open" && (room.allowGuests === true || user?.isAnonymous !== true);

    if (mine) {
      role = mine.role;
      kind = mine.kind === "agent" ? "agent" : "human";
    } else if (openToAll) {
      role = "seat";
    } else {
      throw new NotInRoom(
        policy === "open"
          ? "This room is open. Sign in with the email the host invited."
          : "This room is sealed to its own seats.",
      );
    }
  }

  return {
    userId,
    name,
    role,
    kind,
    policy,
    isHost: role === "owner" || role === "chair",
    isReader: role === "reader",
    stage,
  };
}

/** A reader sees the record and changes nothing. */
export function requireWriter(seat: Seat): void {
  if (seat.isReader) throw new Error("Readers can't change this room.");
}

/** Contribute only while the floor is open. */
export function requireContribute(seat: Seat): void {
  requireWriter(seat);
  if (seat.stage !== "open") {
    throw new Error("The floor is closed. Contributions open while it is open.");
  }
}

/** Score in the assessment or authorized stage. */
export function requireScore(seat: Seat): void {
  requireWriter(seat);
  if (seat.stage !== "assessment" && seat.stage !== "authorized") {
    throw new Error(
      "The room is still listening. Scoring opens when the floor closes.",
    );
  }
}

/** Move the room, change its roster, and authorize the work. Host only. */
export function requireHost(seat: Seat): void {
  if (seat.isReader) throw new Error("Readers can't change the roster.");
  if (!seat.isHost) throw new Error("Only the host can do that.");
}

/** The seat's name, trimmed and capped, for records. */
export function seatRecord(name: string): string {
  return name.trim().slice(0, 60) || "Unattributed";
}