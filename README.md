# Collaborative Board — Take-Home Challenge

Welcome, and thanks for taking the time. This little repo is just the **launcher** — it fetches your challenge spec. Your actual solution can live wherever you like (see below).

## Setup

You'll need Node 18+.

1. **Tell the launcher who you are.** Copy the example env file and paste in the candidate id from your invite email:

   ```
   cp .env.example .env
   ```

   Then open `.env` and set `CANDIDATE_ID` to the id we sent you.

2. **Get Part 1:**

   ```
   npm run start-challenge
   ```

   This writes `README-CHALLENGE.md` into this folder. Open it — that's your Part 1 spec, and it explains everything, including how and when to unlock Part 2.

## The two-part format

This is a **two-part** challenge with a **combined 2–3 hour budget**. You get Part 1 now. When you have a working Part 1 you're happy with, you'll run `npm run phase-2` to unlock Part 2, which builds on what you've built. We're deliberately not telling you what Part 2 is up front — adapting your own design mid-flight is part of what we're looking at. Spend the shared time budget however you see fit.

## Where your code goes

You can build your solution right here in this repo, or start a fresh one — your call. Either way, your submission is a **separate GitHub repo you own** (see the submission section in the Part 1 spec for what to include). Nothing you build needs to be pushed back to *this* launcher repo.

## Trouble?

If a command fails with a network or configuration error, or anything here is unclear, just reply to your invite email and we'll sort it out.
