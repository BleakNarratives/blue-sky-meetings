import { Link, useParams } from "react-router";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import type { FunctionReturnType } from "convex/server";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import {
  BandChip,
  DimensionReadout,
  KindTag,
  RunscoreValue,
  bandMeta,
} from "@/components/runscore-ui";
import { DIMENSIONS, bandFor, type BandKey } from "@/convex/runscore";
import { stageMeta, chairMeta, trackMeta, declarationMeta } from "@/convex/protocol";
import { modeMeta } from "@/convex/modes";
import { outcomeMeta } from "@/convex/outcomes";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowUpRight,
  Lock,
  Printer,
  Scale,
  Archive,
  Loader2,
} from "lucide-react";

type RecordData = NonNullable<FunctionReturnType<typeof api.rooms.get>>;
type Idea = RecordData["ideas"][number];
type Bout = RecordData["bouts"][number];
type BestiaryEntry = RecordData["bestiary"][number];
type Source = RecordData["sources"][number];

function refFor(roomId: string) {
  return `BSM-${roomId.slice(-6).toUpperCase()}`;
}

function dateOf(ms: number) {
  return new Date(ms).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function SectionTitle({
  index,
  title,
  note,
}: {
  index: string;
  title: string;
  note?: string;
}) {
  return (
    <div className="mb-4 flex items-baseline justify-between gap-4 border-b-2 border-foreground pb-2">
      <div className="flex items-baseline gap-3">
        <span className="num text-[0.65rem] text-muted-foreground">{index}</span>
        <h2 className="display text-2xl leading-none sm:text-3xl">{title}</h2>
      </div>
      {note && <span className="label-sm hidden text-muted-foreground sm:block">{note}</span>}
    </div>
  );
}

function TheLift({ data }: { data: RecordData }) {
  const lifted = data.ideas
    .filter((idea) => idea.lifts.length > 0)
    .sort((a, b) => {
      const lastA = a.lifts[a.lifts.length - 1]?.createdAt ?? 0;
      const lastB = b.lifts[b.lifts.length - 1]?.createdAt ?? 0;
      return lastB - lastA;
    });
  if (lifted.length === 0) return null;

  return (
    <section>
      <SectionTitle index="00" title="The lift" note="What the room raised it to" />
      <div className="flex flex-col gap-4">
        {lifted.map((idea) => (
          <article
            key={idea._id}
            className="record-block border border-foreground bg-card"
          >
            <div className="border-b border-border bg-secondary/40 px-4 py-3 sm:px-5">
              <p className="label-sm text-muted-foreground">Started as</p>
              <p className="mt-0.5 text-[0.95rem] font-medium leading-snug">
                {idea.title}
              </p>
              {idea.thesis && (
                <p className="mt-1 max-w-[42rem] text-[0.75rem] leading-5 text-muted-foreground">
                  {idea.thesis}
                </p>
              )}
            </div>
            <div className="flex flex-col gap-4 px-4 py-4 sm:px-5">
              {idea.lifts.map((lift, index) => (
                <div key={lift._id} className="border-l-2 border-highlight pl-4">
                  <p className="label-sm flex items-center gap-1.5 text-muted-foreground">
                    <ArrowUpRight className="size-3" />
                    Lift {String(index + 1).padStart(2, "0")} · {lift.contributor}
                  </p>
                  <p className="display mt-1.5 text-xl leading-tight sm:text-2xl">
                    {lift.lift}
                  </p>
                  {(lift.adds || lift.why) && (
                    <p className="mt-2 text-[0.78rem] leading-6 text-muted-foreground">
                      {lift.adds && (
                        <>
                          <span className="label-sm text-foreground">Adds</span>{" "}
                          {lift.adds}
                        </>
                      )}
                      {lift.adds && lift.why ? " · " : ""}
                      {lift.why && (
                        <>
                          <span className="label-sm text-foreground">Can carry it</span>{" "}
                          {lift.why}
                        </>
                      )}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function DisagreementStrip({ data }: { data: RecordData }) {
  const asymmetric = data.ideas.reduce((total, idea) => total + idea.asymmetricSeats, 0);
  const contestedOught = data.ideas.filter(
    (idea) => idea.positions.ought.should > 0 && idea.positions.ought.shouldnt > 0,
  ).length;
  const pushback = data.ideas.reduce((total, idea) => total + idea.pushCount, 0);
  const dissented = data.bouts.filter((bout) => {
    if (bout.status !== "called" || !bout.winnerSide) return false;
    const a = bout.ballots.filter((b) => b.side === "a").length;
    const b = bout.ballots.filter((x) => x.side === "b").length;
    if (a === b) return false;
    return (a > b ? "a" : "b") !== bout.winnerSide;
  }).length;

  const cells = [
    {
      label: "Asymmetric calls",
      value: asymmetric,
      note: "Precedent says it probably fails. Upside is not linear.",
    },
    {
      label: "Contested Ought",
      value: contestedOught,
      note: "Ideas where seats split on whether it should exist at all.",
    },
    {
      label: "Pushbacks",
      value: pushback,
      note: "Recorded objection. Never counted in a score.",
    },
    {
      label: "Calls against the room",
      value: dissented,
      note: "A human called a bout the other way. The dissent stays attached.",
    },
  ];

  return (
    <div className="record-block border border-border bg-card">
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5">
        <span className="label flex items-center gap-2 text-muted-foreground">
          <Scale className="size-3.5" />
          Where the room did not agree
        </span>
        <span className="label-sm text-muted-foreground">The point of the room</span>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4">
        {cells.map((cell) => (
          <div
            key={cell.label}
            className="border-b border-r border-border px-4 py-3 last:border-r-0 lg:border-b-0"
          >
            <p className="label-sm text-muted-foreground">{cell.label}</p>
            <p className="num mt-1.5 text-2xl">{cell.value}</p>
            <p className="mt-1 text-[0.65rem] leading-4 text-muted-foreground">{cell.note}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function Decision({ data }: { data: RecordData }) {
  const stage = stageMeta(data.room.stage);
  const authorized = data.ideas.filter((idea) => idea.steward);

  return (
    <section className="record-block border border-foreground bg-foreground text-background">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-background/20 px-5 py-3">
        <span className="label text-background/55">The decision</span>
        <span className="label text-background/55">
          {stage.index} · {stage.label}
        </span>
      </div>

      <div className="px-5 py-5 sm:px-6">
        {data.room.stage === "open" ? (
          <>
            <p className="display text-3xl leading-tight">The floor is still open.</p>
            <p className="mt-2 max-w-[36rem] text-[0.8125rem] leading-6 text-background/65">
              Nothing is graded and nothing is authorized. Contributions are sealed
              until the host closes the floor and reveals them all at once.
            </p>
          </>
        ) : data.room.stage === "assessment" ? (
          <>
            <p className="display text-3xl leading-tight">Assessed, not yet authorized.</p>
            <p className="mt-2 max-w-[36rem] text-[0.8125rem] leading-6 text-background/65">
              The pool is revealed and the room has scored it. No one has been told
              to carry anything yet. A decision to authorize work has not been made
              in this room.
            </p>
          </>
        ) : authorized.length === 0 ? (
          <>
            <p className="display text-3xl leading-tight">Authorized. No steward assigned.</p>
            <p className="mt-2 max-w-[36rem] text-[0.8125rem] leading-6 text-background/65">
              The host authorized the room. No idea has been assigned a steward,
              a brief, or a bar yet.
            </p>
          </>
        ) : (
          <>
            <p className="display text-3xl leading-tight">
              {authorized.length === 1
                ? "One idea was authorized to be carried."
                : `${authorized.length} ideas were authorized to be carried.`}
            </p>
            <p className="mt-2 max-w-[36rem] text-[0.8125rem] leading-6 text-background/65">
              Each one has a named steward, a brief (explore or deliver), and a bar
              set before the work began. Authorship does not own the work, and the
              assignment does not transfer authorship.
            </p>
            <div className="mt-5 flex flex-col divide-y divide-background/15 border-y border-background/15">
              {authorized.map((idea) => (
                <div key={idea._id} className="grid gap-2 py-3 sm:grid-cols-[1fr_auto] sm:items-center">
                  <div className="flex flex-wrap items-center gap-2">
                    <KindTag kind={idea.stewardKind ?? "human"} />
                    <span className="text-[0.9rem] font-medium leading-snug">{idea.title}</span>
                    <span className="label-sm text-background/50">
                      steward · {idea.steward}
                    </span>
                    {idea.assignmentMode && (
                      <span className="label-sm border border-background/25 px-1.5 py-0.5 text-background/70">
                        {idea.assignmentMode === "explore" ? "Exploration" : "Delivery"}
                      </span>
                    )}
                    {idea.bar && (
                      <span className="label-sm text-background/50">
                        bar · {bandMeta(idea.bar as BandKey).label}
                      </span>
                    )}
                  </div>
                  {idea.outcome && (
                    <span className="label-sm inline-flex w-fit items-center gap-1 border border-highlight/60 bg-highlight/15 px-1.5 py-0.5 text-background">
                      Outcome · {outcomeMeta(idea.outcome)?.label}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

function IdeaEntry({ idea, index }: { idea: Idea; index: number }) {
  const bandKey = (idea.bandKey as BandKey | null) ?? null;
  const track = trackMeta(idea.track);
  return (
    <article className="record-entry border border-border bg-card">
      <div className="flex flex-col gap-4 px-4 py-4 sm:flex-row sm:items-start sm:justify-between sm:px-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="num text-[0.65rem] text-muted-foreground">
              #{String(index + 1).padStart(2, "0")}
            </span>
            <span className="label-sm border border-border px-1.5 py-0.5 text-muted-foreground">
              {track.label}
            </span>
            <span className="label text-foreground">{idea.contributor}</span>
            <KindTag kind={idea.kind} />
            {idea.outcome && (
              <span className="label-sm border border-foreground bg-foreground px-1.5 py-0.5 text-background">
                {outcomeMeta(idea.outcome)?.label}
              </span>
            )}
          </div>
          <h3 className="mt-2 text-[1.1rem] font-semibold leading-snug tracking-tight">
            {idea.title}
          </h3>
          {idea.thesis && (
            <p className="mt-1.5 max-w-[40rem] text-[0.8125rem] leading-6 text-muted-foreground">
              {idea.thesis}
            </p>
          )}
          {(idea.parentTitle || idea.bredFromTitles.length > 0) && (
            <p className="label-sm mt-2 text-muted-foreground">
              {idea.parentTitle ? `Builds on ${idea.parentTitle}` : ""}
              {idea.parentTitle && idea.bredFromTitles.length > 0 ? " · " : ""}
              {idea.bredFromTitles.length > 0
                ? `Bred from ${idea.bredFromTitles.join(" + ")}`
                : ""}
            </p>
          )}
          {idea.bootstrap && (
            <p className="mt-1.5 text-[0.75rem] leading-5 text-muted-foreground">
              <span className="label-sm text-foreground">Pulls on</span> {idea.bootstrap}
            </p>
          )}
        </div>

        <div className="flex shrink-0 flex-col items-start gap-1.5 sm:items-end">
          <RunscoreValue score={idea.score} bandKey={bandKey} size="sm" />
          <BandChip bandKey={bandKey} />
          {idea.asymmetricSeats > 0 && (
            <span className="label-sm border border-dashed border-foreground/40 px-1.5 py-0.5">
              Asymmetric · {idea.asymmetricSeats}
            </span>
          )}
        </div>
      </div>

      {idea.lifts.length > 0 && (
        <div className="record-block border-t border-border bg-highlight/25 px-4 py-3.5 sm:px-5">
          <p className="label-sm mb-2 flex items-center gap-1.5 text-foreground">
            <ArrowUpRight className="size-3" />
            Lifted
          </p>
          <div className="flex flex-col gap-2.5">
            {idea.lifts.map((lift) => (
              <div key={lift._id} className="border-l-2 border-foreground/50 pl-3">
                <p className="text-[0.8125rem] leading-6">{lift.lift}</p>
                {(lift.adds || lift.why) && (
                  <p className="mt-1 text-[0.72rem] leading-5 text-muted-foreground">
                    {lift.adds && (
                      <>
                        <span className="label-sm text-foreground">Adds</span>{" "}
                        {lift.adds}
                      </>
                    )}
                    {lift.adds && lift.why ? " · " : ""}
                    {lift.why && (
                      <>
                        <span className="label-sm text-foreground">Can carry it</span>{" "}
                        {lift.why}
                      </>
                    )}
                  </p>
                )}
                <p className="label-sm mt-1 text-muted-foreground">
                  {lift.contributor} · raised {dateOf(lift.createdAt)}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid gap-5 border-t border-border px-4 py-4 sm:grid-cols-[1fr_0.85fr] sm:px-5">
        <div>
          {idea.dimensions ? (
            <div className="flex flex-col gap-2">
              {DIMENSIONS.map((dimension) => (
                <DimensionReadout
                  key={dimension.key}
                  dimensionKey={dimension.key}
                  value={idea.dimensions ? idea.dimensions[dimension.key] : 0}
                />
              ))}
            </div>
          ) : (
            <p className="text-[0.78rem] leading-6 text-muted-foreground">
              Unscored. No seat put a number behind this yet.
            </p>
          )}
        </div>

        <div className="border-border sm:border-l sm:pl-4">
          <p className="label-sm text-muted-foreground">
            Might · Ought <span className="normal-case">({idea.positions.seatCount} seats)</span>
          </p>
          <div className="mt-2 grid grid-cols-2 gap-3 text-[0.72rem] leading-5">
            <div>
              <p className="label-sm text-foreground">Might it happen?</p>
              <p className="num mt-1 text-muted-foreground">
                Unlikely {idea.positions.might.unlikely} · Even {idea.positions.might.even} ·
                Likely {idea.positions.might.likely}
              </p>
            </div>
            <div>
              <p className="label-sm text-foreground">Ought it exist?</p>
              <p className="num mt-1 text-muted-foreground">
                Should {idea.positions.ought.should} · Shouldn&rsquo;t{" "}
                {idea.positions.ought.shouldnt} · Undecided {idea.positions.ought.undecided}
              </p>
            </div>
          </div>
          <p className="mt-3 text-[0.6875rem] leading-5 text-muted-foreground">
            Tallied, never averaged. Neither answer moves the runscore.
          </p>
        </div>
      </div>

      {idea.assessments.length > 0 && (
        <div className="record-block border-t border-border bg-secondary/40 px-4 py-3 sm:px-5">
          <p className="label-sm mb-2 text-muted-foreground">
            {idea.assessments.length} {idea.assessments.length === 1 ? "pass" : "passes"} on the record
          </p>
          <div className="flex flex-col gap-1.5">
            {idea.assessments.map((assessment) => (
              <p key={assessment._id} className="text-[0.75rem] leading-5 text-muted-foreground">
                <span className="label-sm text-foreground">{assessment.contributor}</span>
                <span className="mx-1.5 text-border">/</span>
                <span className="num">
                  N{assessment.novelty} W{assessment.warrant} R{assessment.reach} D
                  {assessment.drag}
                </span>
                {assessment.asymmetric && (
                  <span className="label-sm ml-2 border border-dashed border-foreground/40 px-1 py-0.5 text-foreground">
                    Asymmetric
                  </span>
                )}
                {assessment.note && (
                  <>
                    <span className="mx-1.5 text-border">/</span>
                    {assessment.note}
                  </>
                )}
              </p>
            ))}
          </div>
        </div>
      )}

      {idea.dispositionNote && (
        <p className="border-t border-border bg-secondary/40 px-4 py-3 text-[0.75rem] leading-5 text-muted-foreground sm:px-5">
          <span className="label-sm text-foreground">Outcome note</span> · {idea.dispositionNote}
        </p>
      )}
    </article>
  );
}

function BoutEntry({ bout }: { bout: Bout }) {
  const tally = {
    a: bout.ballots.filter((b) => b.side === "a").length,
    b: bout.ballots.filter((b) => b.side === "b").length,
    draw: bout.ballots.filter((b) => b.side === "draw").length,
  };
  const called = bout.status === "called";
  const majority =
    tally.a > tally.b ? "a" : tally.b > tally.a ? "b" : null;
  const againstRoom = called && majority !== null && bout.winnerSide !== majority;

  return (
    <article className="record-entry border border-border bg-card">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-4 py-3">
        <div className="min-w-0">
          <p className="label-sm text-muted-foreground">Bout · opened by {bout.createdBy}</p>
          <h3 className="mt-1 text-[0.95rem] font-medium leading-snug">{bout.question}</h3>
        </div>
        <div className="flex items-center gap-2">
          {againstRoom && (
            <span className="label-sm border border-foreground bg-highlight px-1.5 py-0.5 text-ink">
              Called against the room
            </span>
          )}
          <span
            className={cn(
              "label-sm border px-1.5 py-0.5",
              called
                ? "border-foreground bg-foreground text-background"
                : "border-border text-muted-foreground",
            )}
          >
            {called ? "Called" : "Open"}
          </span>
        </div>
      </div>

      <div className="grid divide-y divide-border sm:grid-cols-2 sm:divide-x sm:divide-y-0">
        {(["a", "b"] as const).map((side) => {
          const entry = side === "a" ? bout.a : bout.b;
          const winner = bout.winnerSide === side;
          return (
            <div key={side} className={cn("px-4 py-3", winner && "bg-highlight/30")}>
              <div className="flex items-center gap-2">
                <span className="label-sm border border-border px-1.5 py-0.5 text-muted-foreground">
                  {side.toUpperCase()}
                </span>
                <span className="text-[0.8125rem] font-medium leading-snug">{entry.title}</span>
                {winner && <span className="label-sm ml-auto">Called</span>}
              </div>
              <div className="mt-2">
                <RunscoreValue
                  score={entry.score}
                  bandKey={entry.score === null ? null : bandFor(entry.score).key}
                  size="sm"
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="border-t border-border px-4 py-3">
        <p className="label-sm text-muted-foreground">
          Ballots · A {tally.a} · B {tally.b} · Draw {tally.draw}
        </p>
        {bout.ballots.length > 0 ? (
          <div className="mt-2 flex flex-col gap-1.5">
            {bout.ballots.map((ballot) => (
              <p key={ballot._id} className="text-[0.75rem] leading-5 text-muted-foreground">
                <span className="label-sm text-foreground">{ballot.contributor}</span>
                <span className="mx-1.5 text-border">/</span>
                {ballot.side === "a" ? "A" : ballot.side === "b" ? "B" : "Draw"}
                {ballot.forCase && (
                  <>
                    <span className="mx-1.5 text-border">/</span>
                    <span className="text-foreground">For</span> — {ballot.forCase}
                  </>
                )}
                {ballot.againstCase && (
                  <>
                    <span className="mx-1.5 text-border">/</span>
                    Still loses — {ballot.againstCase}
                  </>
                )}
              </p>
            ))}
          </div>
        ) : (
          <p className="mt-1.5 text-[0.75rem] text-muted-foreground">No ballots were cast.</p>
        )}
      </div>

      {called && (
        <div className="record-block border-t border-border bg-foreground px-4 py-3 text-background">
          <p className="label-sm text-background/50">The call</p>
          <p className="mt-1 text-[0.9rem] font-medium">
            {bout.winnerSide === "a" ? bout.a.title : bout.b.title}
          </p>
          {bout.rationale && (
            <p className="mt-1 text-[0.78rem] leading-6 text-background/70">{bout.rationale}</p>
          )}
          <p className="label-sm mt-2 text-background/50">
            Called by {bout.calledBy ?? "a seat"}
          </p>
        </div>
      )}
    </article>
  );
}

function BestiaryEntryCard({ entry }: { entry: BestiaryEntry }) {
  return (
    <article className="record-entry border border-dashed border-border bg-card px-4 py-3.5">
      <div className="flex flex-wrap items-center gap-2">
        <Archive className="size-3.5 text-muted-foreground" />
        <span className="label-sm text-muted-foreground">{trackMeta(entry.track).label}</span>
        <span className="text-[0.9rem] font-medium">{entry.title}</span>
        <span className="label-sm ml-auto text-muted-foreground">
          {entry.score === null ? "Unscored" : `Runscore ${entry.score.toFixed(1)}`}
        </span>
      </div>
      <p className="mt-1.5 text-[0.78rem] leading-6 text-muted-foreground">{entry.thesis}</p>
      {entry.note && (
        <p className="mt-2 border-l-2 border-foreground/40 pl-3 text-[0.78rem] leading-6 text-muted-foreground">
          <span className="label-sm text-foreground">Kept because</span> · {entry.note}
        </p>
      )}
      <p className="label-sm mt-2 text-muted-foreground">
        Kept by {entry.by ?? "a seat"} · {entry.keptAt ? dateOf(entry.keptAt) : ""}
        {entry.reviewAt ? ` · review ${dateOf(entry.reviewAt)}` : ""}
      </p>
    </article>
  );
}

function SourceLine({ source }: { source: Source }) {
  const declared = declarationMeta(source.declared);
  return (
    <li className="flex flex-wrap items-baseline gap-x-2 gap-y-1 border-t border-border py-2 first:border-t-0">
      <span className="label-sm border border-border px-1.5 py-0.5 text-muted-foreground">
        {declared.label}
      </span>
      {source.href ? (
        <a
          href={source.href}
          target="_blank"
          rel="noreferrer"
          className="text-[0.8125rem] text-foreground underline decoration-border underline-offset-2 hover:decoration-foreground"
        >
          {source.name}
        </a>
      ) : (
        <span className="text-[0.8125rem] text-foreground">{source.name}</span>
      )}
      <span className="label-sm text-muted-foreground">{source.contributor}</span>
      {source.note && (
        <span className="text-[0.75rem] leading-5 text-muted-foreground">
          <span className="mx-1 text-border">/</span>
          {source.note}
        </span>
      )}
    </li>
  );
}

function RecordBody({ data }: { data: RecordData }) {
  const room = data.room;
  const mode = modeMeta(room.mode);
  const stage = stageMeta(room.stage);
  const bandKey = (data.stats.averageScore === null
    ? null
    : bandFor(data.stats.averageScore).key) as BandKey | null;

  return (
    <div className="record-sheet mx-auto my-8 w-full max-w-[940px] border border-border bg-card">
      <header className="border-b-2 border-foreground px-5 py-6 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Brand />
            <span className="h-6 w-px bg-border" />
            <span className="label text-muted-foreground">Meeting record</span>
          </div>
          <div className="label-sm text-right text-muted-foreground">
            Ref {refFor(room._id)} · {dateOf(room.createdAt)}
          </div>
        </div>

        <h1 className="display mt-6 text-4xl leading-[0.95] sm:text-6xl">{room.title}</h1>
        {room.premise && (
          <p className="mt-3 max-w-[46rem] text-[0.9rem] leading-7 text-muted-foreground">
            {room.premise}
          </p>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
          <span className="label text-foreground">
            {stage.index} · {stage.label}
          </span>
          <span className="label-sm text-muted-foreground">Mode · {mode.label}</span>
          <span className="label-sm text-muted-foreground">
            {data.stats.ideaCount} {data.stats.ideaCount === 1 ? "idea" : "ideas"} ·{" "}
            {data.stats.scoredCount} scored
          </span>
          <span className="label-sm text-muted-foreground">
            Mean runscore ·{" "}
            <span className="num text-foreground">
              {data.stats.averageScore === null ? "—" : data.stats.averageScore.toFixed(1)}
            </span>
          </span>
          {bandKey && <BandChip bandKey={bandKey} />}
        </div>
      </header>

      <div className="flex flex-col gap-6 px-5 py-6 sm:px-8">
        <TheLift data={data} />
        <Decision data={data} />
        <DisagreementStrip data={data} />

        <section>
          <SectionTitle
            index="01"
            title="The table"
            note={data.sealed ? "Sealed" : "Ranked by Future Runscore"}
          />
          {data.sealed ? (
            <div className="border border-dashed border-border px-5 py-6">
              <p className="display text-2xl">Nothing has been revealed yet.</p>
              <p className="mt-2 max-w-[34rem] text-[0.8125rem] leading-6 text-muted-foreground">
                The pool is sealed. No contribution has been shown to the room, so
                there is no table to record. Close the floor and reveal to open
                the record.
              </p>
            </div>
          ) : data.ideas.length === 0 ? (
            <p className="border border-dashed border-border px-5 py-6 text-[0.8125rem] leading-6 text-muted-foreground">
              The room was opened and nothing was put on the table.
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              {data.ideas.map((idea, index) => (
                <IdeaEntry key={idea._id} idea={idea} index={index} />
              ))}
            </div>
          )}
        </section>

        {data.readings.length > 0 && (
          <section>
            <SectionTitle index="02" title="The board" note="Advice, never a score" />
            <div className="flex flex-col gap-3 border border-border bg-card px-4 py-4 sm:px-5">
              {data.readings.map((reading) => (
                <div key={reading._id} className="border-l-2 border-border pl-3">
                  <p className="label-sm text-muted-foreground">
                    {chairMeta(reading.chair).label} · {chairMeta(reading.chair).tag} ·{" "}
                    {reading.contributor}
                  </p>
                  <p className="mt-1 text-[0.8125rem] leading-6">{reading.body}</p>
                  <p className="label-sm mt-1 text-muted-foreground">
                    On{" "}
                    {data.ideas.find((idea) => idea._id === reading.ideaId)?.title ??
                      "an idea no longer on the table"}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {data.bouts.length > 0 && (
          <section>
            <SectionTitle index="03" title="The arena" note="Ballots advise. A person calls." />
            <div className="flex flex-col gap-3">
              {data.bouts.map((bout) => (
                <BoutEntry key={bout._id} bout={bout} />
              ))}
            </div>
          </section>
        )}

        {data.bestiary.length > 0 && (
          <section>
            <SectionTitle index="04" title="Kept, not built" note="Labelled, dated, never deleted" />
            <div className="flex flex-col gap-3">
              {data.bestiary.map((entry) => (
                <BestiaryEntryCard key={entry._id} entry={entry} />
              ))}
            </div>
          </section>
        )}

        {data.sources.length > 0 && (
          <section>
            <SectionTitle index="05" title="Declared sources" note="Prior art or context, on the record" />
            <ul className="flex flex-col border border-border bg-card px-4 py-2 sm:px-5">
              {data.sources.map((source) => (
                <SourceLine key={source._id} source={source} />
              ))}
            </ul>
          </section>
        )}

        <footer className="mt-2 border-t-2 border-foreground pt-4">
          <p className="label text-muted-foreground">What this record is</p>
          <p className="mt-2 max-w-[52rem] text-[0.75rem] leading-6 text-muted-foreground">
            Every pass in this record was entered by a named seat. A runscore is the
            mean of every seat&rsquo;s pass, so one loud voice cannot manufacture a
            high number. Asymmetry flags, nods, pushbacks and Might/Ought positions
            are recorded beside the score and never counted in it. Blue sky: an idea
            starts where it was put down. A lift raises it to a bigger form without
            replacing it, and no lift changes a score. Every call was made by a
            person. No model voted, authorized, assigned, or called a bout in this
            room. Syntax AI hosts the meeting: it keeps the record and advises. It
            does not decide.
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <span className="label-sm text-muted-foreground">
              Blue Sky Meeting · Ref {refFor(room._id)}
            </span>
            <span className="label-sm text-muted-foreground">
              Record read {new Date().toLocaleDateString()}
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
}

export default function Record() {
  const { roomId } = useParams<{ roomId: string }>();
  const data = useQuery(
    api.rooms.get,
    roomId ? { roomId: roomId as Id<"rooms"> } : "skip",
  );

  if (data === undefined) {
    return (
      <div className="flex min-h-screen items-center justify-center gap-2 bg-background text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" />
        Reading the record…
      </div>
    );
  }

  if (data === null) {
    return (
      <div className="mx-auto flex min-h-screen w-full max-w-[640px] flex-col justify-center px-5">
        <span className="stamp w-fit -rotate-2 text-muted-foreground">
          <span className="mr-1.5 inline-block size-1 rounded-full bg-current" />
          Off the record
        </span>
        <h1 className="display mt-5 text-4xl">This record isn&rsquo;t yours to read.</h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          The room either doesn&rsquo;t exist or you are not a seat in it.
        </p>
        <Button asChild variant="outline" className="mt-6 w-fit">
          <Link to="/dashboard">Back to the board</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="no-print sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-[940px] items-center justify-between gap-3 px-5 py-3">
          <Link
            to={`/room/${data.room._id}`}
            className="label inline-flex items-center gap-2 text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            Back to the room
          </Link>
          <div className="flex items-center gap-2">
            {data.sealed && (
              <span className="label inline-flex items-center gap-1.5 text-muted-foreground">
                <Lock className="size-3" />
                Sealed
              </span>
            )}
            <Button size="sm" onClick={() => window.print()}>
              <Printer className="size-3.5" />
              Print or save PDF
            </Button>
          </div>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="px-3 sm:px-5"
      >
        <RecordBody data={data} />
      </motion.div>
    </div>
  );
}

/**
 * Public record: the same document a seat reads, opened by share token with
 * no account. Read-only. The host can revoke the token at any time.
 */
export function PublicRecordPage() {
  const { token } = useParams<{ token: string }>();
  const data = useQuery(api.rooms.sharedRecord, token ? { token } : "skip");

  if (data === undefined) {
    return (
      <div className="flex min-h-screen items-center justify-center gap-2 bg-background text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" />
        Reading the record…
      </div>
    );
  }

  if (data === null) {
    return (
      <div className="mx-auto flex min-h-screen w-full max-w-[640px] flex-col justify-center px-5">
        <span className="stamp w-fit -rotate-2 text-muted-foreground">
          <span className="mr-1.5 inline-block size-1 rounded-full bg-current" />
          Private record
        </span>
        <h1 className="display mt-5 text-4xl">This record isn&rsquo;t public.</h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          The link is wrong, the host revoked it, or the room is still sealed.
          Ask the host for a new link.
        </p>
        <Button asChild variant="outline" className="mt-6 w-fit">
          <Link to="/">Blue Sky Meeting</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="no-print sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-[940px] items-center justify-between gap-3 px-5 py-3">
          <Brand />
          <div className="flex items-center gap-3">
            <span className="label hidden items-center gap-1.5 text-muted-foreground sm:inline-flex">
              <Lock className="size-3" />
              Public record · read only
            </span>
            <Button size="sm" onClick={() => window.print()}>
              <Printer className="size-3.5" />
              Print or save PDF
            </Button>
          </div>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="px-3 sm:px-5"
      >
        <RecordBody data={data} />
      </motion.div>

      <div className="no-print mx-auto w-full max-w-[940px] px-3 pb-12 sm:px-5">
        <div className="flex flex-col items-start gap-4 border border-border bg-card px-5 py-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="label text-muted-foreground">Hold your own meeting</p>
            <p className="mt-1 max-w-[28rem] text-[0.8125rem] leading-6 text-muted-foreground">
              Sealed ideas, many seats, and one signed record. This one was made
              in Blue Sky Meeting.
            </p>
          </div>
          <Button asChild>
            <Link to="/">Open Blue Sky Meeting</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}