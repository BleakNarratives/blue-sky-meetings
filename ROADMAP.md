# Roadmap

**Project:** Blue Sky Meeting (singular)
**Updated:** 2026-12-16
**Current:** v0.2, multi-seat prototype. Backend pushed, typechecked, preview
serves. Not visually verified; multi-user flows untested.

Items marked **†** were proposed by the agent and are recorded in
[CONTRIBUTIONS.md](./CONTRIBUTIONS.md).

---

## Shipped

### v0.1 — the room and the instrument

- Sealed rooms with a server-enforced blind pool and permanent simultaneous reveal
- Three-stage protocol: open floor → assessment → authorized, one step at a time
- The Future Runscore: four weighted dimensions, mean of seats, band ladder
- Per-pass asymmetry flag, counted but never scored
- Nods and pushback at equal weight, never scored, never ordering the table
- Iterations (build-ons) and two-parent breeding with lineage and no inherited score
- Declared sources: links and files in Convex storage, prior-art/context labels
- Six-chair board with signed, revisable readings
- Arena bouts with one ballot per seat, for/against cases, a human call, and dissent
- Assignment briefs (explore/deliver) and a declared runscore bar
- Bootstraps as a named asset
- Can / Might / Ought positions, tallied and never averaged **†**
- The Bestiary: kept, not built, with reason, keeper, review date, and restore **†**
- Seeded worked example demonstrating disagreement, a hybrid, a called bout, and a shelf
- Landing, dashboard, auth, 404, brand, and docs

### v0.2 — seats, frames, outcomes, and the record

- **Memberships:** human seats match the sign-in email, agent seats are named
  rows. Roles: owner (host), chair, seat, reader. Removed seats keep their date.
- **Central access checks** in `src/convex/access.ts`, applied to every room query
  and mutation. A room with no seats is owner-only.
- **Reader role:** reads everything revealed, changes nothing.
- **Room settings dialog** for the host: mode, roster, invite a human by email or
  an agent by name, remove a seat, access policy, guest toggle.
- **Room modes:** Blue sky, Red team, Should, Post-mortem. The protocol is the
  same; the standard of a good contribution changes.
- **Outcome loop:** delivered / failed / abandoned / retired with a note, recorded
  in the authorized stage. It does not change the runscore.
- **The lift:** any seat can raise an idea to a bigger form without replacing it.
  A lift names the bigger version, what it adds, and why the idea can carry it. The
  original stays underneath on the room page and in the record, and the record
  opens with the lift.
- **The Record page** (`/room/:roomId/record`): the decision, where the room did
  not agree, the table with every pass and reading, the board, the arena, kept
  ideas, and declared sources. Includes a print/PDF layout.
- **Public record link** (`/r/:token`): host-approved, read-only, revealed rooms
  only, revocable at any time. No emails, no editing, no way into the room.

### Side tool — Dead Ends

- A public page at `/dead-ends`: a ledger of approaches already tried and why they
  failed. Reading is open to all; adding needs a signed-in person.
- One click builds a portable `DEADENDS.md` to save at the root of a repo, so any
  agent can be told to read it before it starts. It can also be fetched directly at
  `GET /deadends?project=<name>` on the Convex site URL as plain Markdown.
- Separate from rooms, scores, and seats. One person gets value in a minute.

---

## Known gaps and next work

1. **Visual check.** No browser pass has been done on the settings dialog, outcome
   dialog, record page, print view, or public record page.
2. **Multi-user test.** Invite a second account, check roles and the reader gate,
   create and revoke a public link.
3. **Publication and consent.** No contributor consent checklist, moderation
   queue, reporting flow, Red Chair review, or expiring invite links.
4. **Export.** Room as JSON or Markdown, including sources, readings, ballots,
   positions, and the Bestiary.
5. **Withdrawal.** A participant cannot yet remove their own contribution.
6. **Calibration view.** Compare forecast bands with recorded outcomes.
7. **Automated tests** for the role × capability matrix.
8. **Model-backed readings.** Needs a provider key, budget, and audit log. Output
   would enter as a signed reading, never as evidence, a score, a vote, or a call.
9. **Protocol spec, license decision, self-host guide.**

---

## Not planned

- Engagement metrics, streaks, leaderboards, or anything that rewards posting volume
- A public gallery or "explore" feed
- Automatic authorization, automatic assignment, or a model that votes/calls
- End-to-end encryption claims on a hosted deployment that can read plaintext
- A pitch-deck builder, outreach automation, or marketing calendar
- Participant capability scores (gameable; briefs and bars are the honest version)
- Deleting ideas for scoring low

---

## Milestones

| Milestone | Definition of done |
| --- | --- |
| **v0.1 — prototype** | Single-owner room, protocol, runscore, instruments, Bestiary, docs (done) |
| **v0.2 — multi-seat** | Memberships, roles, room settings, modes, outcome loop, record page, public record link (current) |
| **v0.3 — publication** | Consent checklist, moderation gate, Red Chair, reporting, audit log, terms |
| **v0.4 — learning** | Calibration view fed by outcomes |
| **v1.0 — institution** | Protocol spec, license, self-host guide, model host with audit |

No dates. Dates create pressure to skip the gates, and the gates are the product.

---

## Risks

- **Permissions are typechecked but not exercised.** Central checks exist; a real
  two-account test has not been run. Mitigation: run that test before inviting
  anyone outside the author's circle.
- **Public record links expose the full revealed record** to anyone holding the
  link. There is no contributor consent checklist yet. Mitigation: publish only
  rooms whose seats agree, and revoke the link when the need ends.
- **Moderation without staff** → legal and ethical exposure. Mitigation: do not
  publish rooms with sensitive or harmful content.
- **Score theater** → a precise-looking number that never learns. Mitigation: the
  outcome loop is now recorded; calibration still needs building.
- **UI never visually verified** → shipped blind spots. Mitigation: a real browser
  pass before calling v0.2 done.
