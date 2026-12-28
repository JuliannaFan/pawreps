# Team challenges

## Static relay

In [Teams](https://juliannafan.github.io/pawreps/#teams), copy a relay link. After a camera unlock, a friend can add one exercise and send a new link. The fragment includes a random ID and up to ten exercise initials. Each link is an editable snapshot. It carries no name, timestamp or video and never credits the ledger. Local example rankings remain simulated.

## Optional room server

[Open live rooms](https://pawreps-rooms.onrender.com/#teams) and select **Create room**. Use **Copy room link** to invite a second device. Render's free instance in Singapore can take a minute to wake up. Rooms live in memory and reset on restart. The static site works independently.

Use Node 22.20 and one process. From the repository root run

    (cd web && npm ci --include=dev && npm run build)
    node --test server/rooms.test.mjs
    node server/start.mjs

Open http://127.0.0.1:4212/#teams and copy the room invite to a second browser profile. Anyone with the link can see aliases and scores. The host can export aggregate counts. The shared simulated RM20 room goal is separate from local ledger caps.

* Each ticket belongs to a room and browser cookie. The server picks a hand and cue time, enforces minimum duration and expires tickets after three minutes. SQLite transactions check the pool and prevent double spending. The service checks source, reps, visibility, cue and score. Clients can fabricate summaries or clear their cookies. This cannot authorize real transfers.
* Each browser can open 12 rounds per hour and receive five points per UTC day per room. A room stops at 20 credits. A cookie lasts seven days. Rooms expire after seven days and are purged on subsequent API calls. In-memory data disappears on restart.
* Starting a round sends the exercise. Finishing sends the ticket, cue, completion, count, visibility, score and cue result. Only anonymous identifiers, ticket metadata and outcomes persist. Video and joint tracks stay local. Keep invites private.
* Static builds make no room requests. For a private HTTPS deployment set PUBLIC_ORIGIN and reverse proxy the local port. The optional Render blueprint uses the free Node plan, RENDER_EXTERNAL_URL and PORT. It requires no disk or paid database. An idle instance can stop and reset a room.

## Checks

Two isolated Chrome contexts created and joined a room both locally and on Render. The first could not consume the second browser's ticket. A synthetic submission was rejected. The first browser saw the updated count with the full pool intact. Separate server tests cover eligible rounds, reviews, repeated claims, expiry and simultaneous claims on the last point. No participant data was used.
