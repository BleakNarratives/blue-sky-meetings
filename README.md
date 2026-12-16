# Blue Sky Meeting

**A sealed room for the ideas you haven't said out loud yet.**

Blue Sky Meeting (singular) is a working prototype of a meeting room for
unannounced ideas. Put a half-formed thing on the table, hear everyone before
anyone grades it, and decide what deserves to be carried — with a human
authorizing every step.

> **Status: v0.2 — multi-seat prototype.**
> Rooms have seats and roles, room modes, an outcome loop, a printable meeting
> record, and host-approved public record links. No model is wired. The UI is
> typechecked and the preview serves, but it has not been visually verified in the
> authoring workspace, and multi-user flows are untested. Read
> [Privacy & safety](#privacy--safety-current-limits) before exposing it to anyone.

---

## The protocol in one pass

| Stage | What the room allows |
| --- | --- |
| **Open floor** | Contributions go into a sealed pool. The server does not send titles, authors, or order to the client. Room-level sources can be declared. Nothing is scored. |
| **Reveal** | Closing the floor releases everything at once, names attached. The reveal is permanent; reopening the floor later never re-blinds what the room has already seen. |
| **Assessment** | Score, build on an idea, breed two ideas, record board readings, take a Can/Might/Ought position, open arena bouts, declare sources. No assignments. |
| **Authorized** | Assign a steward with a brief (**explore** or **deliver**) and a **bar** (Provisional / Viable / Runaway). Closed to new entries. |

Stages move one step at a time, in either direction. A human moves them. The host
never does.

---

## The Future Runscore

A single 0–100 reading of whether an idea could survive being run in the future.
Each pass scores four dimensions from 0–10; the idea's score is the mean of every
seat's pass, so one confident voice cannot manufacture a high number.

```
score = 10 × (0.25·novelty + 0.35·warrant + 0.20·reach + 0.20·(10 − drag))
```

| Dimension | Weight | Question |
| --- | --- | --- |
| Novelty | 25% | Has this been said before? |
| Warrant | 35% | What stands behind the claim? |
| Reach | 20% | Can it touch anything that already exists? |
| Drag | 20% (inverse) | What does it cost to move? |

Bands: **Dormant** 0–39, **Provisional** 40–64, **Viable** 65–84, **Runaway** 85–100.

Every pass also makes one non-numeric call: **steady bet** or **asymmetric bet**
(precedent says it probably fails; the upside is not linear). Symmetry flags are
counted beside the score and never added to it.

---

## What's in the room

- **Declared sources** — links or uploaded files, attached to the room or an idea,
  labelled **Prior art** or **Context**, attributed, and removable. Files live in
  Convex storage. Deleting an idea or room deletes its files.
- **The board** — six chairs: Chair, Advocate, Operator, Skeptic, Market, Cameo.
  Anyone can sit in one; readings are signed, revisable, and never scored.
- **The arena** — two ideas, one question, one ballot per seat with a case for and a
  case against. A human calls the bout with a rationale; the dissent stays attached
  and the losing idea stays on the table.
- **Breeding** — combine two ideas into a third. The hybrid keeps both lineages and
  inherits no score.
- **Bootstraps** — every idea can name the asset it actually pulls on. A bootstrap is
  not a virtue; it is a thing you can point at.
- **Can / Might / Ought** — the score answers *Can*. Seats record a pair of positions
  on *Might it happen?* and *Ought it exist?* Tallied, never averaged, never folded
  into the score.
- **The Bestiary** — the shelf for ideas that must be kept but not built. A reason, a
  keeper, and a review date. Off the table and out of the mean; still readable, still
  restorable, never deleted.
- **Company, not consensus** — one nod and one pushback per seat, at equal weight and
  identical styling, never affecting the score or the order.
- **Seats and roles** — the host adds human seats by email and agent seats by
  name. A chair can also run the room and call bouts. A reader can see everything
  and change nothing. Removed seats stay on the roster with the date they left.
- **Room modes** — Blue sky, Red team, Should, Post-mortem. The protocol stays the
  same; the prompt and the standard of a good contribution change.
- **Outcome loop** — after authorization, record delivered / failed / abandoned /
  retired with a note. The runscore does not change; the record gets a past.
- **The lift** — blue sky in action. Any seat can raise an idea to a bigger form
  without replacing the original. A lift names the bigger version, what it adds, and
  why the idea can carry it. The original stays underneath on the record.
- **The record** — every room has a one-page meeting record. It opens with the
  lift: what the room raised each idea to. Then the decision, where the room
  disagreed, the table with every pass and reading, the arena, kept ideas, and
  declared sources. Print it or save it as PDF.
- **Public record link** — the host can publish the record read-only at a random
  link and revoke it at any time. It opens only after the pool is revealed.

---

## Dead Ends (side tool in this repo)

`/dead-ends` is a separate, public tool that does not use rooms. It is a ledger of
approaches already tried and why they failed, so an agent or a person does not
propose them again. Reading is open to everyone; adding takes a signed-in person,
so every entry has a name on it. The page builds a portable `DEADENDS.md` with one
click, or fetch it directly at `GET /deadends?project=<name>` on the Convex site
URL (plain Markdown, no account). Save it at the root of a repo and tell your agent
to read it first.

---

## Principles

1. **Hear everything before grading anything.** The floor closes before the first pass.
2. **The machine advises; a human authorizes.** The host never votes, assigns, or calls
   a bout.
3. **One seat, one pass.** Repeating yourself replaces your position instead of
   stacking it.
4. **Advice and evidence are different objects.** Readings, ballots, nods, and
   positions are recorded; only assessments move the score.
5. **Nothing is deleted for losing.** Low scores stay on the record; dangerous ideas go
   to the Bestiary with a label.
6. **Declared, not smuggled.** Anything brought in from outside is listed, labelled,
   and attributable.

---

## Stack

- **Frontend:** Vite 7, React 19, TypeScript, React Router 7, Tailwind CSS v4,
  shadcn/ui, Framer Motion, Lucide
- **Backend / database:** Convex (queries, mutations, file storage)
- **Auth:** Convex Auth (email OTP and anonymous users)
- **Package manager:** Bun
- **Notifications:** Sonner

---

## Data model

| Table | Purpose |
| --- | --- |
| `deadEnds` | Public ledger of failed approaches: project, what was tried, why it failed, optional next direction, author |
| `rooms` | A sealed room: owner, title, premise, stage, permanent `revealed` flag, mode, access policy, guest flag, optional share token |
| `memberships` | Named seats: human by email or agent by name, role owner/chair/seat/reader, removed date |
| `ideas` | Contributions: title, thesis, author, track, lineage (`parentId`, `bredFrom`), bootstrap, disposition, steward, brief, bar, outcome |
| `assessments` | One scoring pass per seat: four dimensions, note, asymmetric flag |
| `nods` | One nod or pushback per seat per idea |
| `sources` | Declared links/files, room- or idea-scoped, with prior/context label |
| `readings` | A seat speaking from a board chair |
| `bouts` | A head-to-head question, its sides, status, call, and rationale |
| `boutVotes` | One ballot per seat per bout, with for/against cases |
| `positions` | One Might/Ought pair per seat per idea |
| `users` | Convex Auth user records |

`src/convex/_generated` is gitignored. Run codegen before typechecking a fresh clone.

---

## Repository layout

```
src/
  convex/           schema, queries, mutations, access, protocol, runscore, seed data
  components/       room instruments, dialogs, app shell, UI primitives
  pages/            Landing, Auth, Dashboard, Room, Record, DeadEnds, NotFound
  hooks/            auth hook
  main.tsx          router and providers
  index.css         theme tokens and print/room styles
public/             logo, manifest
```

Key documents:

- [ROADMAP.md](./ROADMAP.md) — what's next, what's deliberately not planned
- [CONTRIBUTIONS.md](./CONTRIBUTIONS.md) — who asked for what, what the agent
  proposed, the decision record, and the verification ledger

---

## Local development

Requirements: Bun, a Convex account (or a self-hosted Convex deployment), and the
Convex CLI via `bunx`.

```bash
bun install
cp .env.example .env.local
# fill in VITE_CONVEX_URL and CONVEX_DEPLOYMENT
bunx convex dev        # pushes functions, runs codegen, watches for changes
bun run dev            # Vite dev server
```

In a non-interactive environment (CI, this workspace), use:

```bash
bunx convex dev --once
bun tsc -b --noEmit
```

Other scripts: `bun run lint`, `bun run format`, `bun run build`, `bun run preview`.

The Convex deployment needs its own environment for auth. The template expects
`JWKS`, `JWT_PRIVATE_KEY`, and `SITE_URL` on the deployment; keep them out of the
client and out of git. This repo does not include the email OTP provider setup beyond
what is in `src/convex/auth/`; do not modify `emailOtp.ts`, `auth.config.ts`, or
`auth.ts` without understanding the auth flow.

### Environment variables

| Variable | Where | Purpose |
| --- | --- | --- |
| `VITE_CONVEX_URL` | client / `.env.local` | Convex deployment URL |
| `CONVEX_DEPLOYMENT` | CLI / `.env.local` | Deployment used by `convex dev` |
| `CONVEX_SITE_URL` | client / `.env.local` | Auth site URL |
| `JWKS` | Convex deployment | Auth key set |
| `JWT_PRIVATE_KEY` | Convex deployment | Auth signing key |
| `SITE_URL` | Convex deployment | Auth redirect origin |
| `VLY_INTEGRATION_KEY` | Convex deployment (optional) | Host integration gateway; **not used by the current app** |

`.env.local` is gitignored. Never commit deployment keys.

---

## Privacy & safety (current limits)

This is a prototype, and the privacy language must match the implementation.

- **Seats, not single-owner.** The host adds seats by email (humans) or by name
  (agents). Roles: owner, chair, seat, reader. Every query and mutation checks the
  caller's role through `src/convex/access.ts`. A room with no seats is owner-only.
  Guest seats (anonymous sign-ins) are off by default and only possible in an open
  room. There are still no expiring invite links.
- **Access-controlled, not end-to-end encrypted.** A Convex-hosted room is readable by
  the deployment operator. Do not describe it as E2E.
- **Public record link, not a publication gate.** A host can publish a read-only
  copy of the record at a random link. Anyone with the link can read the revealed
  record: seat names, scores, readings, ballots, bestiary entries, and outcomes. No
  email addresses are included. The link can be revoked at any time and does not
  open while the pool is sealed. There is no public gallery, no moderation queue, no
  reporting flow, and no contributor consent checklist. Do not publish rooms with
  sensitive content. There are no expiring invite links.
- **No model.** Syntax AI is copy and a role. No provider key is configured and no
  inference is run. Board readings and asymmetry calls are entered by seats.
- **Uploads** go to Convex storage. There is no virus scanning and no file-type
  allowlist; keep uploads small and trusted.
- **Illegal and gray ideas** can be recorded, scored as ideas, marked *Ought:
  shouldn't*, and shelved in the Bestiary. The app is not a moderation system, and it
  is not a place to operationalize harm. See `CONTRIBUTIONS.md` for the design
  position.

---

## Verification

Passed in the authoring workspace:

```bash
bunx convex dev --once    # schema + functions pushed (including rooms.by_share)
bun tsc -b --noEmit       # exit 0
freebuff-preview restart  # ready; HTTP 200 on /, /room/:roomId/record, /r/:token
```

**Not verified:** no browser click-through and no screenshots. The settings dialog,
outcome dialog, record page, print/PDF layout, and public record page have not been
viewed. The two-account invitation flow, public link create/copy/revoke, uploads,
mobile layout, dark mode, deletion cascades under real data, production build, and
any model call are untested. Treat the UI as compiled and served, not proven.

---

## Repository

Remote: `https://github.com/BleakNarratives/blue-sky-meetings`.

```bash
git status
git add <files>
git commit -m "…"
git push
```

The Freebuff Changes panel can also save, commit, and push. Never commit local
environment files or deployment keys. `.gitignore` excludes them along with
`node_modules`, `dist`, and `src/convex/_generated`.

---

## License

No license has been chosen yet. Until a `LICENSE` file is added, default copyright
applies. The recommendation on record is **MIT for the code** and **CC BY-SA 4.0 for
the protocol text** — open-source the institution, keep deployment keys private.

---

## Name

**Blue Sky Meeting**, singular. The room is the container; the brand is the meeting.
The "Future Runscore" is the instrument, not the product.
