import { useEffect, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { MODES } from "@/convex/modes";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  ArrowUpRight,
  Copy,
  ExternalLink,
  Link2,
  Loader2,
  Plus,
  Trash2,
  UserMinus,
} from "lucide-react";
import { OUTCOMES, type Outcome } from "@/convex/outcomes";

const ROLES = [
  { key: "seat", label: "Seat", hint: "Contributes, scores, argues." },
  { key: "chair", label: "Chair", hint: "Runs the room and calls bouts." },
  { key: "reader", label: "Reader", hint: "Reads the record. Changes nothing." },
] as const;

type Role = (typeof ROLES)[number]["key"];

export function RoomSettingsDialog({
  open,
  onOpenChange,
  roomId,
  mode,
  policy,
  allowGuests,
  shareToken,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  roomId: Id<"rooms">;
  mode: string;
  policy: string;
  allowGuests: boolean;
  shareToken: string | null;
}) {
  const data = useQuery(api.members.roster, open ? { roomId } : "skip");
  const invite = useMutation(api.members.invite);
  const removeSeat = useMutation(api.members.removeSeat);
  const setMode = useMutation(api.members.setMode);
  const setGuestPolicy = useMutation(api.members.setGuestPolicy);
  const setShare = useMutation(api.rooms.setShare);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [kind, setKind] = useState<"human" | "agent">("human");
  const [role, setRole] = useState<Role>("seat");
  const [pending, setPending] = useState(false);
  const [localMode, setLocalMode] = useState(mode);
  const [localOpen, setLocalOpen] = useState(policy === "open");
  const [localGuests, setLocalGuests] = useState(allowGuests);
  const [localShare, setLocalShare] = useState<string | null>(shareToken);

  useEffect(() => {
    if (!open) return;
    setLocalMode(mode);
    setLocalOpen(policy === "open");
    setLocalGuests(allowGuests);
    setLocalShare(shareToken);
    setName("");
    setEmail("");
    setKind("human");
    setRole("seat");
  }, [open, mode, policy, allowGuests, shareToken]);

  const submitInvite = async (event: React.FormEvent) => {
    event.preventDefault();
    setPending(true);
    try {
      await invite({
        roomId,
        name,
        kind,
        role,
        email: kind === "human" ? email : undefined,
      });
      toast("Seat added", {
        description:
          kind === "human"
            ? `${name} enters with the email they sign in with.`
            : `${name} sits as an agent seat.`,
      });
      setName("");
      setEmail("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The seat was not added.");
    } finally {
      setPending(false);
    }
  };

  const changeMode = async (next: string) => {
    setLocalMode(next);
    try {
      await setMode({ roomId, mode: next as (typeof MODES)[number]["key"] });
      toast("Room mode changed", { description: "The protocol stays the same." });
    } catch (error) {
      setLocalMode(mode);
      toast.error(error instanceof Error ? error.message : "The mode did not change.");
    }
  };

  const saveAccess = async (open_: boolean, guests: boolean) => {
    setLocalOpen(open_);
    setLocalGuests(guests);
    try {
      await setGuestPolicy({
        roomId,
        allowGuests: guests,
        policy: open_ ? "open" : "invited",
      });
    } catch (error) {
      setLocalOpen(policy === "open");
      setLocalGuests(allowGuests);
      toast.error(error instanceof Error ? error.message : "Access did not change.");
    }
  };

  const remove = async (membershipId: Id<"memberships">) => {
    try {
      await removeSeat({ roomId, membershipId });
      toast("Seat removed", { description: "The record keeps the date they left." });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The seat was not removed.");
    }
  };

  const shareUrl = localShare
    ? `${window.location.origin}/r/${localShare}`
    : null;

  const createShare = async () => {
    const token = crypto.randomUUID().replace(/-/g, "");
    try {
      await setShare({ roomId, token });
      setLocalShare(token);
      toast("Public link created", {
        description: "Anyone with the link can read the record.",
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The link was not created.");
    }
  };

  const revokeShare = async () => {
    try {
      await setShare({ roomId, token: "" });
      setLocalShare(null);
      toast("Public link revoked", { description: "The old link stops working now." });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The link was not revoked.");
    }
  };

  const copyShare = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast("Link copied", { description: shareUrl });
    } catch {
      toast.error("Could not copy. Select the link and copy it.");
    }
  };

  const seats = data?.seats ?? [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <p className="label text-muted-foreground">The room</p>
          <DialogTitle className="display text-3xl">Who is in, and what for</DialogTitle>
          <DialogDescription>
            A room is only as good as the people around it. Add seats, set the
            frame, and keep the record.
          </DialogDescription>
        </DialogHeader>

        <section className="flex flex-col gap-2">
          <Label className="label">Mode</Label>
          <div className="grid gap-2 sm:grid-cols-2">
            {MODES.map((entry) => (
              <button
                key={entry.key}
                type="button"
                aria-pressed={localMode === entry.key}
                onClick={() => changeMode(entry.key)}
                className={cn(
                  "flex flex-col gap-1 border px-3 py-2.5 text-left transition-colors",
                  localMode === entry.key
                    ? "border-foreground bg-secondary"
                    : "border-border hover:border-foreground/40",
                )}
              >
                <span className="label">{entry.label}</span>
                <span className="text-[0.6875rem] leading-4 text-muted-foreground">
                  {entry.hint}
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className="flex flex-col gap-2">
          <Label className="label">Seats</Label>
          {!data ? (
            <p className="text-xs text-muted-foreground">Reading the roster…</p>
          ) : (
            <div className="flex flex-col border border-border">
              {seats.length === 0 && (
                <p className="px-3 py-3 text-xs leading-5 text-muted-foreground">
                  No seats yet. This room is yours alone until you add one.
                </p>
              )}
              {seats.map((row) => (
                <div
                  key={row._id}
                  className="flex items-center gap-3 border-b border-border px-3 py-2.5 last:border-b-0"
                >
                  <span
                    className={cn(
                      "label-sm border px-1.5 py-0.5",
                      row.kind === "agent"
                        ? "border-dashed border-foreground/40 text-foreground"
                        : "border-border text-muted-foreground",
                    )}
                  >
                    {row.kind === "agent" ? "Agent" : "Human"}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[0.8125rem] leading-tight">
                      {row.name}
                    </span>
                    {row.email && (
                      <span className="block truncate text-[0.6875rem] text-muted-foreground">
                        {row.email}
                      </span>
                    )}
                  </span>
                  <span className="label-sm text-muted-foreground">{row.role}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Remove ${row.name}`}
                    onClick={() => remove(row._id as Id<"memberships">)}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          )}

          <form
            onSubmit={submitInvite}
            className="mt-1 flex flex-col gap-3 border border-dashed border-border p-3"
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="seat-name" className="label-sm text-muted-foreground">
                  Name
                </Label>
                <Input
                  id="seat-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Who is sitting here?"
                  maxLength={60}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="seat-email" className="label-sm text-muted-foreground">
                  {kind === "human" ? "Email they sign in with" : "No email for an agent seat"}
                </Label>
                <Input
                  id="seat-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="name@example.com"
                  disabled={kind === "agent"}
                  maxLength={120}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <span className="label-sm text-muted-foreground">Kind</span>
                <div className="grid grid-cols-2 gap-2">
                  {(["human", "agent"] as const).map((option) => (
                    <button
                      key={option}
                      type="button"
                      aria-pressed={kind === option}
                      onClick={() => setKind(option)}
                      className={cn(
                        "label border px-2 py-2 transition-colors",
                        kind === option
                          ? "border-foreground bg-foreground text-background"
                          : "border-border text-muted-foreground hover:border-foreground/40",
                      )}
                    >
                      {option === "human" ? "Human seat" : "Agent seat"}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="label-sm text-muted-foreground">Role</span>
                <div className="grid grid-cols-3 gap-2">
                  {ROLES.map((option) => (
                    <button
                      key={option.key}
                      type="button"
                      aria-pressed={role === option.key}
                      onClick={() => setRole(option.key)}
                      className={cn(
                        "label border px-2 py-2 transition-colors",
                        role === option.key
                          ? "border-foreground bg-secondary"
                          : "border-border text-muted-foreground hover:border-foreground/40",
                      )}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <Button type="submit" size="sm" disabled={pending || name.trim().length < 2} className="self-start">
              {pending ? <Loader2 className="size-3.5 animate-spin" /> : <Plus className="size-3.5" />}
              Add a seat
            </Button>
          </form>
        </section>

        <section className="flex flex-col gap-2 border-t border-border pt-4">
          <Label className="label">Who can walk in</Label>
          <div className="grid gap-2 sm:grid-cols-2">
            {[
              { key: "invited", label: "Invited only", hint: "Named seats from the list above." },
              { key: "open", label: "Open room", hint: "Any signed-in seat can join." },
            ].map((option) => (
              <button
                key={option.key}
                type="button"
                aria-pressed={(option.key === "open") === localOpen}
                onClick={() => saveAccess(option.key === "open", localGuests)}
                className={cn(
                  "flex flex-col gap-1 border px-3 py-2.5 text-left transition-colors",
                  (option.key === "open") === localOpen
                    ? "border-foreground bg-secondary"
                    : "border-border hover:border-foreground/40",
                )}
              >
                <span className="label">{option.label}</span>
                <span className="text-[0.6875rem] leading-4 text-muted-foreground">
                  {option.hint}
                </span>
              </button>
            ))}
          </div>
          <button
            type="button"
            disabled={!localOpen}
            onClick={() => saveAccess(localOpen, !localGuests)}
            className={cn(
              "label border px-3 py-2 text-left transition-colors",
              localGuests
                ? "border-foreground bg-secondary"
                : "border-border text-muted-foreground hover:border-foreground/40",
              !localOpen && "cursor-not-allowed opacity-50",
            )}
          >
            Guest seats {localGuests ? "allowed" : "closed"}
            <span className="ml-2 normal-case tracking-normal text-[0.6875rem] text-muted-foreground">
              Anonymous sign-ins. Needs an open room.
            </span>
          </button>
          <p className="text-[0.6875rem] leading-5 text-muted-foreground">
            Guests are never remembered as a named seat. They can be turned off
            at any moment.
          </p>
        </section>

        <section className="flex flex-col gap-2 border-t border-border pt-4">
          <Label className="label flex items-center gap-2">
            <Link2 className="size-3.5" />
            Public record
          </Label>
          {shareUrl ? (
            <>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  readOnly
                  value={shareUrl}
                  onFocus={(event) => event.target.select()}
                  aria-label="Public record link"
                />
                <div className="flex gap-2">
                  <Button type="button" size="sm" onClick={copyShare}>
                    <Copy className="size-3.5" />
                    Copy
                  </Button>
                  <Button asChild size="sm" variant="outline">
                    <a href={shareUrl} target="_blank" rel="noreferrer">
                      <ExternalLink className="size-3.5" />
                      Open
                    </a>
                  </Button>
                </div>
              </div>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="self-start text-muted-foreground"
                onClick={revokeShare}
              >
                Revoke link
              </Button>
            </>
          ) : (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="self-start"
              onClick={createShare}
            >
              <Link2 className="size-3.5" />
              Create public link
            </Button>
          )}
          <p className="text-[0.6875rem] leading-5 text-muted-foreground">
            A read-only copy of the record for people outside the room. No
            emails, no editing, no way in. The link opens once the pool is
            revealed. Revoke it at any moment.
          </p>
        </section>

        {data && data.removed.length > 0 && (
          <section className="flex flex-col gap-2 border-t border-border pt-4">
            <Label className="label">Left the room</Label>
            <div className="flex flex-col">
              {data.removed.map((row) => (
                <div
                  key={row._id}
                  className="flex items-center gap-2 border-b border-border py-2 last:border-b-0"
                >
                  <UserMinus className="size-3.5 text-muted-foreground" />
                  <span className="text-[0.78rem]">{row.name}</span>
                  <span className="label-sm ml-auto text-muted-foreground">
                    {new Date(row.removedAt).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function OutcomeDialog({
  open,
  onOpenChange,
  idea,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  idea: { _id: Id<"ideas">; title: string; outcome?: string | null; outcomeNote?: string | null } | null;
}) {
  const record = useMutation(api.deliberate.outcome);
  const [outcome, setOutcome] = useState<Outcome>("delivered");
  const [note, setNote] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!open || !idea) return;
    setOutcome((idea.outcome as Outcome | null) ?? "delivered");
    setNote(idea.outcomeNote ?? "");
  }, [open, idea]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!idea) return;
    setPending(true);
    try {
      await record({ ideaId: idea._id, outcome, note: note.trim() || undefined });
      toast("Outcome recorded", {
        description: "The forecast now has a past to answer to.",
      });
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The outcome was not recorded.");
    } finally {
      setPending(false);
    }
  };

  if (!idea) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <p className="label text-muted-foreground">Outcome loop</p>
          <DialogTitle className="display text-3xl leading-tight">{idea.title}</DialogTitle>
          <DialogDescription>
            Record what happened after the work was authorized. This does not
            change the runscore.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            {OUTCOMES.map((entry) => (
              <button
                key={entry.key}
                type="button"
                aria-pressed={outcome === entry.key}
                onClick={() => setOutcome(entry.key)}
                className={cn(
                  "flex flex-col gap-1 border px-3 py-2.5 text-left transition-colors",
                  outcome === entry.key
                    ? "border-foreground bg-secondary"
                    : "border-border hover:border-foreground/40",
                )}
              >
                <span className="label">{entry.label}</span>
                <span className="text-[0.6875rem] leading-4 text-muted-foreground">
                  {entry.hint}
                </span>
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="outcome-note" className="label-sm text-muted-foreground">
              What happened <span className="normal-case">(optional)</span>
            </Label>
            <Input
              id="outcome-note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              maxLength={400}
              placeholder="One line the next room can learn from."
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} disabled={pending}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending && <Loader2 className="size-3.5 animate-spin" />}
              Record it
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function LiftDialog({
  open,
  onOpenChange,
  idea,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  idea: { _id: Id<"ideas">; title: string } | null;
}) {
  const liftIdea = useMutation(api.lifts.add);
  const [lift, setLift] = useState("");
  const [adds, setAdds] = useState("");
  const [why, setWhy] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!open) return;
    setLift("");
    setAdds("");
    setWhy("");
  }, [open]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!idea) return;
    setPending(true);
    try {
      await liftIdea({
        ideaId: idea._id,
        lift,
        adds: adds.trim() || undefined,
        why: why.trim() || undefined,
      });
      toast("Idea lifted", {
        description: "The original stays. The bigger version sits on top.",
      });
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The lift was not recorded.");
    } finally {
      setPending(false);
    }
  };

  if (!idea) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <p className="label flex items-center gap-1.5 text-muted-foreground">
            <ArrowUpRight className="size-3.5" />
            Blue sky
          </p>
          <DialogTitle className="display text-3xl leading-tight">{idea.title}</DialogTitle>
          <DialogDescription>
            Do not replace it. Raise it. Say what this idea becomes at its
            biggest, and what the lift adds.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="lift-text" className="label-sm text-muted-foreground">
              The bigger version
            </Label>
            <Textarea
              id="lift-text"
              value={lift}
              onChange={(event) => setLift(event.target.value)}
              rows={3}
              maxLength={400}
              placeholder="When this grows up, it is…"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="lift-adds" className="label-sm text-muted-foreground">
              What it adds <span className="normal-case">(optional)</span>
            </Label>
            <Input
              id="lift-adds"
              value={adds}
              onChange={(event) => setAdds(event.target.value)}
              maxLength={240}
              placeholder="The new part that was not in the original."
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="lift-why" className="label-sm text-muted-foreground">
              Why it can carry it <span className="normal-case">(optional)</span>
            </Label>
            <Input
              id="lift-why"
              value={why}
              onChange={(event) => setWhy(event.target.value)}
              maxLength={240}
              placeholder="The asset or fact that holds the bigger version up."
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} disabled={pending}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending || lift.trim().length < 8}>
              {pending && <Loader2 className="size-3.5 animate-spin" />}
              Lift it
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}