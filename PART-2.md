# Part 2: The board goes live

Nice work getting Part 1 to a state you're happy with. Here's where it's going.

## Context (treat this as a message from a stakeholder)

> "Quick update — we're demoing the board live tomorrow to two people sitting in the same room, and they'll both be poking at the *same* board at the *same time*, one on each laptop. Right now if two people have the board open and both make changes, whoever saves last wins and the other person's edits just vanish. That's going to be embarrassing on stage. Can we make it so two people editing the same board at once don't clobber each other — and ideally so you can *see* the other person is there and what they're doing?"

That's the whole ask. The rest is your call.

## What Part 2 needs

Building on your existing Part 1 code (please evolve it — don't start over):

- **Concurrent editing without lost updates.** Two browser tabs/clients open on the same board should be able to add, move, and edit notes at the same time without one client's changes silently overwriting the other's. Changes made by one client should show up for the other without a manual refresh.
- **Presence.** A client should be able to tell that someone else is on the board with them — at minimum a live count or list of who's connected, and ideally something spatial like the other person's cursor or the note they're currently dragging/editing.
- **Persistence still holds.** Everything from Part 1 keeps working: reload, or open the link on a third device, and the current state is there.

## What we're looking for

- The **approach and the tradeoffs**, more than a flawless implementation. Polling vs. websockets vs. something else; last-write-wins vs. per-field/per-note merging vs. CRDT; how you handle two people editing the *same note's text* at once — there's no single right answer, but we want to see you reason about it.
- How much of your Part 1 design absorbed this cleanly vs. what you had to rework — and be honest about it. "I'd have modeled state differently in Part 1 if I'd known" is a completely fine and useful thing to say.
- Pragmatism about scope. You do not need bulletproof conflict resolution for every edge case in the time you have. Pick a strategy, get the common case working, and write down where it breaks and what you'd do next.

## Reminder on the submission

Same as Part 1: keep your commits incremental, update `NOTES.md` with your Part 2 decisions (especially the concurrency strategy and its known limits), and make sure your exported AI session logs cover this part too. Note in `NOTES.md` roughly how you split your time across the two parts.

If you run out of time mid–Part 2, that's expected — stop and tell us what you'd do with more.
