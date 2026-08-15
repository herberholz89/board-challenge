# Notes

## Key decisions

- Chose React + Typescript + Vite for the client to keep the frontend lightweight and Node.js + Typescript + Express for the server to provide a simple API. 
- I used Prisma with PostgreSQL for typed database access and persistent board state.
- I used HTTP requests for creating, updating, and deleting notes. WebSockets are used for broadcasting note changes and presence updates to all connected clients in real-time.
- Chose **per-note optimistic concurrency** instead of CRDT. Each note has a `version`, updates send `expectedVersion`, and the server returns `409` plus the latest note when the client's version is stale.
- Made the conflict policy deliberately simple: on conflict, the latest server note wins and the client surfaces an error instead of attempting an automatic text merge.
- Kept presence minimal in the shipped UI: collaborator count plus connection status. That met the "someone else is here" requirement without spending most of the time budget on richer avatars/cursors.
- Added note deletion as a normal board action and broadcast delete events in realtime so other clients remove the note immediately. Not in initial spec but inclusion of this would make the live demo go smoother.

## What I'd do differently with more time

- I would not send a PATCH request for every textarea keystroke. I would keep the text as a local draft and only save when user has finished to help reduce network traffic.
- I would make delete operations use the same version checking as note updates so edit/delete conflicts are handled consistently.
- Finish the richer presence path already started in the transport layer by rendering remote cursors and drag indicators in the client.
- Add reconnect/resync behavior after websocket drops so the client can recover more gracefully than just showing a disconnected state.

## Anything I didn't get to

- Showing remote cursors and drag activity in the UI. The end result of note movement is visible to other clients, but the intermediate drag state is not.
- A better conflict UX than "show an error and replace local state with the latest server copy."
- General UI polish.
- More end-to-end multi-client browser coverage beyond the server/client tests around realtime events and conflict handling.
- I covered the scenario of two clients editing the same note through unit tests but did not have time to test it in a real browser with two clients open at the same time.
- I did not get to implement being able to run the production build. It works in dev mode, but when running `npm run build` and `npm run preview -w client` it does not start correctly due to CORS.

## Time Allocation
- Part 1: ~2 hours
- Part 2: ~1 hour