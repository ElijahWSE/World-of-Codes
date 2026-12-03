# World of Codes — Project Brief

This file is the single source of truth for the project. Read this at the start of every new session.

---

## What This Project Is

A 2D top-down multiplayer game world (Zelda/Pokemon perspective) that runs in the browser with no install required for players.

There is a **shared town square** where all players can walk around and see each other in real time. Around the town square are **doors** that lead to individual **player rooms**. These rooms — along with mini-games, room music, and other future creation types — are built by players using Gemini AI ("vibe coding"). Players submit their generated code in-game; I manually review and approve it before it joins the shared world.

Beyond sharing and trying out creations, the platform is meant to encourage players to document their creative process, give and receive feedback, and optionally share their code so others can remix it. A public profile page gives each player an overview of everything they've made, without needing to walk the world to find it.

**Current status:** Phases 1–7 are complete and live. Phase 8's core town square redesign is also complete and live as of 2026-07-14 (Singapore-themed rectangular grid city, Town Garden hub, Mario-style backdrop band) — see Phase 8 below for what shipped vs. what's still planned (levels, hub-scene refactor, portal facades, stepped terrain). Phase 9 (Auth + Generalized submission system) is complete and live as of 2026-07-16, and fully closed out as of 2026-07-17 after live in-browser verification surfaced and fixed several real bugs (stale game-submit overlay, room updates not visually refreshing due to ES module caching, `[E]` staying stuck on a live-approved game, unreadable hint text, and owner-mismatch changed from a soft badge to a hard block) — see Phase 9's "Manual UI verification" note for the full list. Google Sign-In gates world entry with real `uid`/`displayName` flowing through multiplayer state; one `kind`-aware submission pipeline (`src/creation-kinds/*`) now serves both rooms and games, replacing the old duplicated pipeline, ready for Phase 11 to add `music`/`object` as new kinds without touching the pipeline itself. Phase 10 (character creator) is complete and live as of 2026-07-17 — new players design a character as a shape-recipe (validated JSON, no admin review needed) before entering the world, with a shared idle-bob/walk-cycle/direction-flip animation applied uniformly by `CharacterRenderer`; see Phase 10's "Manual verification" note for two real bugs found and fixed during testing. Phase 11 (nested creations, room music & objects) is complete and fully closed out as of 2026-07-20 — all 4 milestones (decorative objects + nested links; move/edit/delete; interactive objects; room music) are built and verified live in-browser by the owner, plus a new in-room `[H]` Help window (player guide + copy-paste Gemini Design/Export prompts for objects/music) shipped alongside M4. Live verification of M4 surfaced and fixed two real bugs — see Phase 11's M4 status note for the full list, including a `_music_template.js`/Help-prompt update (`audioCtx.resume()` guidance) added after a real submitted track played silently due to a suspended AudioContext. World size and movable objects, previously open questions, were resolved 2026-07-14 and are now part of Phase 8 and Phase 11's content respectively. Phase 12 (Creative Process Log) is complete and fully closed out as of 2026-07-21 — one past/present/future reflection per room (scope narrowed from the original per-creation wording, see Phase 12 below), server-verified via `curl` and then verified live in-browser by the owner after two real bugs (a `[P]`-toggle/typing conflict, and a stale orphaned overlay DOM element on re-login) were found and fixed — see Phase 12's verification note for both. Phase 13 (Sharing & Remix + Version History) is complete and fully closed out as of 2026-07-21 (scoped to `room`/`game`/`music`/interactive `object` — decorative objects excluded, see Phase 13 below) — server-side logic `curl`-verified, and room sharing (version description, remix dropdown, share checkbox, version-cap picker) confirmed working live in-browser by the owner after one real bug (submission-overlay content taller than the viewport with no scroll, blocking the version-cap picker's Submit button) was found and fixed. Game/music sharing is built and `curl`-verified the same as room but deliberately not yet live-tested, and interactive-object sharing is explicitly out of scope for this phase — both logged in the "Deferred Follow-Ups" section for a later sweep, per the owner's stated plan to finish the full baseline (Phases 1–17) before circling back to polish items.

---

## Tech Stack

| Tool | Purpose |
|---|---|
| Phaser.js v3 | 2D game engine (top-down, arcade physics) |
| Vite | Dev server and bundler |
| Colyseus 0.17 | Multiplayer (real-time player sync) |
| `@colyseus/schema` v4 | State schema shared between server and client |
| `@colyseus/sdk` 0.17 | Browser client for Colyseus |
| Node.js 20 | Runtime |
| GitHub Codespaces | Development environment |

---

## Folder Structure

```
World-of-Codes/
├── index.html                  ← Entry HTML (must be at project root for Vite)
├── vite.config.js              ← Proxies Colyseus traffic through Vite (fixes Codespaces CORS)
├── package.json
├── PROJECT_BRIEF.md            ← This file
├── PLAYER_GUIDE.md             ← Guide for players generating rooms with Gemini
├── public/                     ← Static assets (currently empty)
├── src/
│   ├── engine/
│   │   ├── main.js             ← Boots Phaser, registers scenes
│   │   └── WorldScene.js       ← The shared town square scene (multiplayer)
│   ├── rooms/
│   │   └── _template.js        ← The contract all player rooms must follow
│   ├── room-loader/
│   │   └── RoomLoader.js       ← Validates player room modules (stub, finalized Phase 4)
│   ├── shared/
│   │   └── schema.js           ← Colyseus state schema (used by BOTH server and browser)
│   └── shared-assets/          ← Sprites/tiles all rooms can reference
├── server/
│   └── index.js                ← Colyseus server (port 2567)
└── .devcontainer/
    └── devcontainer.json       ← Node 20, forwards ports 5173 and 2567
```

---

## How to Run

```bash
npm start        # Starts both Vite (port 5173) and Colyseus (port 2567) together
npm run dev      # Vite only
npm run server   # Colyseus only
```

Open port **5173** in the browser. Open two tabs to test multiplayer.

---

## Important Architecture Decisions

### Vite proxies Colyseus (vite.config.js)
In GitHub Codespaces, each port gets its own HTTPS subdomain. The browser blocks cross-origin requests from port 5173 to port 2567. The fix: Vite proxies `/matchmake/*` (HTTP) and `/<processId>/<roomId>` (WebSocket) to Colyseus. The client always connects to the same origin as the page.

### Shared schema (src/shared/schema.js)
`@colyseus/schema` v4 does not initialize MapSchema properties when using reflection mode — they come back as `undefined`. The fix: define `PlayerState` and `WorldState` in a shared file imported by both the server (`server/index.js`) and the browser client (`WorldScene.js`). Pass `WorldState` as the third argument to `client.joinOrCreate()`.

### onStateChange instead of getStateCallbacks
`getStateCallbacks` in schema v4 requires `$refId` to be set on the MapSchema, which only happens after the server sends actual data. An empty MapSchema has no `$refId`, so `onAdd` throws. The fix: use `room.onStateChange(state => { ... })` which fires on every server patch and reconciles the full player list. Simpler and always reliable.

### Room files are manually gated
All player room files are reviewed by me before being added to `src/rooms/`. There is no automated pipeline. Adding a room requires two steps only: drop the file in `src/rooms/` and add one import + one entry in `WorldScene.js`'s DOORS array.

---

## Vocabulary (Phase 9+ vision)

- **Creation** — any approved, code-based artifact that runs inside the shared world: a room, a mini-game, room music, or a future kind not yet invented. Distinct from a **nested link** (an external URL a player attaches to an object in their room — opens in a new tab, not code, not admin-approved).
- **Kind** — a creation's type (`room`, `game`, `music`, ...). The submission system is built so new kinds can be registered without duplicating the approval pipeline.
- **Creative Process Log** — per-creation, in-game structured fields (past / present / future) where a creator reflects on how the creation came to be, what it is now, and what's next. Combines "process documentation" and "reflection journal" into one feature.
- **Feedback** — tagged by source: *online* (submitted by another player, only possible when the feedback toggle is on) or *self-recorded* (typed up by the creator themselves, e.g. summarizing verbal feedback from an in-person session — always available regardless of the toggle).
- **Session mode** — a temporary, invite-only world instance started by the admin for an in-person group. Players in a session see each other; online feedback is live only for the session's duration. When the session ends, creations made in it go through the normal approval pipeline into the main world — self-recorded feedback travels with the creation, session-only online feedback does not.
- **Sharing/remix** — a creator can opt in to let others see and copy their code. There's no automated fork/diff tracking — remixing happens externally in Gemini. A remixer can self-declare "based on X" at submission time, storing a `remixedFrom` pointer. No enforcement, no obligation.

---

## Key Decisions & Rationale (Phase 9–17)

The phase descriptions above say *what* to build. This section records *why* —
the full reasoning, alternatives considered, and open caveats behind each
decision, agreed July 2026. Written to be unambiguous for a future session that
wasn't part of the original discussion.

### What players will be able to create

The original Phase 8/9/10 plan only covered rooms and mini-games. The expanded
vision adds four more player-created things: **character skins** (already
planned, Phase 10, unchanged), **room music**, **external artifact links**
(a player's own website or other vibe-coded creation, attached to an object in
their room for others to open and explore), and **objects** (decorative and
interactive, Phase 11). Plus the explicit expectation that
**more creation types will be added later** — the whole Phase 9 rework exists to
absorb that without redesigning the pipeline each time.

### Approval scope is code, not communication

**Decision:** Only creations that run as code inside the shared world (rooms,
mini-games, room music, and any future kind) go through admin approval. Feedback,
process logs, and reflections are not moderated at this time.

**Why:** the in-game world has fixed parameters (the hook contract, world/room
size, safe-API list) that code must respect to avoid crashing the game or other
players' sessions — that's what the approval gate protects. Player-to-player
communication (feedback text, reflections) doesn't touch those parameters, so it
doesn't need the same gate.

**Not a permanent ruling:** explicitly called out as "can be at the later parts
of the development plan" — i.e. moderation of communication features may be
added later if it becomes necessary (e.g. if the platform opens to a larger or
less-trusted audience). This is a v1 scope decision, not a philosophy.

### Creation-kind extensibility (generalized submission system)

**The problem, in the owner's own words:** "I might add new features that
players can vibecode and send in for approval. Does my current code structure
allow for this flexibility?"

**What was found:** No — not without rework. As of this writing, `server/index.js`
has two entirely separate systems: a `pendingSubmissions` Map with its own
submit/list/fetch/approve/reject endpoints for rooms, and a `pendingGames` Map
with a duplicate set of the same five endpoints for games. `RoomLoader.js` and
`GameLoader.js` are likewise two separate validator/loader files. Adding music as
a third kind the old way means copy-pasting this pattern a third time; each kind
after that repeats the cost.

**Decision:** Phase 9 replaces both with one `submissions` collection carrying a
`kind` field, one set of kind-parameterized endpoints, and a small registry
(`src/creation-kinds/*.js`) where each kind declares its own required
hooks/contract, validator, and loader. `room` and `game` are migrated into the
registry as the first two kinds; `music` and `object` (Phase 11) are added as
the third and fourth without touching the pipeline itself. Any future kind
follows the same pattern: register it, don't rebuild the queue.

### Nested creations — external links vs. in-game creations

Two different things were being discussed under "player-created content attached
to the world," and it's important they stay distinct:

1. **External artifact links** — a player's own website or other vibe-coded
   creation, hosted elsewhere, that they attach to an object in their room. The
   player supplies a URL. Interacting with the object **opens the URL in a new
   browser tab.** This is *not* code submitted to the platform and *not*
   admin-approved — it's just a pointer.
   - **Why new tab, not embedded/iframed:** iframing an arbitrary
     player-submitted URL is a real security/trust risk — clickjacking,
     unvetted third-party scripts, content that can change after approval with
     no way to re-review it. A new-tab link achieves the same "go explore what
     they made" goal without any of that risk, and needs no validation
     pipeline at all.
   - **Still open:** whether the external site itself needs to be vibe-coded,
     or can be literally anything (a deployed app, a GitHub repo, a Notion
     doc). Not restricted so far — treat as unconstrained until told
     otherwise.

2. **In-game creation kinds** (room, game, music, future kinds) — these *are*
   code, submitted through the in-game submission flow, validated, and
   admin-approved, because they become part of the shared world other players'
   sessions run alongside. These always open **in-game**, never in a new tab,
   because they're part of the world itself, not a link out of it.

### Room music

**Decision:** room music is vibe-coded (Gemini-generated Web Audio API / synth
code), not an uploaded audio file. Registered as the `music` kind in the Phase 9
creation-kind registry, with its own hook contract (e.g. a `play(scene)` hook)
validated the same way rooms and games are. Objects (Phase 11) follow the same
pattern, registered as the `object` kind.

**Why code instead of a file upload:** an upload would need entirely new
infrastructure (file storage, size limits, a different validation story since
`node --check` doesn't apply to binary audio) that doesn't exist anywhere in the
project yet. Keeping music as code means it drops into the same pipeline being
generalized in Phase 9 for free.

### Feedback system — two tiers, tagged by source

**Decision:** feedback comes in two flavors, always distinguishable by a
`source` field:
- **online** — submitted by another player, in-game, only possible while the
  admin has switched online feedback **on**
- **self-recorded** — typed up by the creator themselves (e.g. summarizing
  verbal feedback given in person), **always available**, regardless of whether
  online feedback is on or off. When online feedback is off, self-recorded is
  the *only* way feedback gets added.

**Why the toggle exists at all, rather than just "off forever":** the owner's
own reasoning — "there are sometimes when I introduce this to trusted adults, I
can trust them to feedback maturely, and this online feedback system can be a
good system to have." So the toggle isn't a placeholder for a feature to be
built later; it's meant to be switched on deliberately for specific trusted
audiences (e.g. a room of adults) and left off for general/unsupervised play
(e.g. students playing solo online) where unmoderated public comments risk
rude language or bullying.

**Creator can respond** to any feedback entry — a two-message thread (feedback →
creator's response), not an open comment section.

**No moderation queue for feedback content itself**, unlike code submissions —
feedback text can't crash the game or violate fixed world parameters, so it
doesn't need the same safety gate the code pipeline has. This is explicitly a v1
decision, same caveat as the approval-scope decision above: may be revisited if
needed.

### In-person session mode

**Decision:** the admin (owner) starts and ends "sessions" from the (redesigned)
admin panel by picking a roster of registered players. A session spins up a
**separate, temporary world instance** (a distinct Colyseus room from the
persistent main WorldRoom) — not a mode flag on the main world. Players invited
to a session **see each other** while it's active. Online feedback is
**implicitly live for the whole session** — no separate per-session toggle is
needed, since being in a session already means the owner is present and
facilitating.

**Why a separate world instance instead of a flag on the main world:** it lets
online feedback be turned on safely for a specific, supervised, invited group
without exposing unmoderated online feedback to the general/persistent
population who might be playing solo and unsupervised at the same time.

**What happens when a session ends:** creations made during the session go
through the exact same admin-approval pipeline as any other submission (Phase 9)
to join the main, persistent world — no special-cased approval path.

**Feedback carry-over rule, stated precisely:**
- **Self-recorded feedback** attached to a creation during the session
  **carries over** when that creation joins the main world, and the creator can
  keep adding more self-recorded feedback to it afterward, same as any other
  creation.
- **Online feedback given during the session does not carry over.** It exists
  only within that session's scope; once the session ends, it stays behind.
- *Why the asymmetry:* online feedback during a session is trusted specifically
  *because* the owner is there facilitating and it's a closed, known group.
  Once the session ends, that supervision context is gone — publishing it
  permanently into the main world would mean it outlives the conditions that
  made it safe. Self-recorded feedback is already filtered through the creator
  themselves before it's written down, so it doesn't carry the same risk and is
  fine to persist indefinitely.
- **Implementation implication:** feedback entries need a `sessionId` field so
  session-scoped online feedback can be identified and excluded at
  promotion time, while self-recorded entries (which may also have been made
  during a session) are carried through regardless.

### Code sharing & remix attribution

**Starting position, in the owner's own words:** "My initial idea is just for
the player to be able to copy and paste the other player's code into Gemini, and
then to continue vibe coding from there — therefore no attribution link."

**The problem this raises:** if remixing happens entirely outside the platform
(copy-paste into Gemini), there's no way for the platform to *automatically*
detect that a new submission is derived from an earlier one — there's no diffing
or fork mechanism possible.

**Resolution — self-declared attribution:** the submission form gets an
optional "is this based on someone else's shared creation?" field — a picker
over currently-shared (opt-in) creations. If the submitter selects one, the new
creation stores `remixedFrom: <originalCreationId>`. This is honesty-based, not
enforced or verified — the owner confirmed this is an acceptable trade-off
("self declared works well").

**Sharing is opt-in per creation, default off** (`creations/{id}.shared`,
boolean, set by the creator). *Why:* not every creator wants their code exposed
for others to copy — consent-based sharing supports remix culture for those who
want it without assuming everyone does.

### Version history

**Decision:** each creation keeps up to **5 saved versions** (the owner's own
suggestion was "maybe 4 or 5" — 5 was picked as the documented cap; treat as
adjustable if it turns out to feel wrong in practice, not a hard commitment).
Each version carries a short, creator-written description of what changed in
that version. When a submission would create a 6th version, **the creator
chooses which existing version to delete** to make room — the system does not
auto-drop the oldest.

**Why creator-chooses instead of auto-drop-oldest:** an early version might be
more meaningful to keep (e.g. "the first working version") than a more recent
but less significant one — auto-dropping oldest would silently discard
something the creator might want to keep on show as part of their creative
history.

**Re-validation:** every new version goes through the same `node --check` +
hook-contract validation as any other submission — this already exists as
"players can submit updated versions" from Phase 7; version history just keeps
history instead of overwriting in place.

### Creative Process Log (documentation + reflection, merged)

**Two originally separate ideas were merged into one feature:**
1. *Process documentation* — the original idea included letting a creator share
   their Gemini conversation, write about their process in words, or document
   on another site and share the link.
2. *Reflection journal* — past/present/future structured reflection: what was
   learned from earlier creative stages, what the creation is/does now, and
   what's planned next.

**Why merged:** both are driven by the same underlying goal — encouraging
players to reflect on and articulate their own creative process, not just
produce a finished artifact. Building them as one per-creation feature (called
the **Creative Process Log**, with past/present/future fields) avoids
duplicating UI and data model for what is functionally the same reflection.

**Decision for v1: in-game structured fields only.** The player fills in
past/present/future directly in an in-game popup (same interaction pattern as
the current notice-board signposts), editable only by the creation's own
creator. Stored on `creations/{id}.processLog`.

**Explicitly deferred, not rejected:** the "share a Gemini conversation link" or
"document elsewhere and paste the URL" version of this (referred to during
planning as "link-out") is **not** part of v1. It's a real want from the
original brainstorm, deferred purely to keep the first version simple — it can
be layered on later as an alternative/additional way to fill in the Process Log
without changing the underlying data model (the log can gain a `linkedDocUrl`
field alongside the structured text fields whenever it's picked back up).

### Profile page

**Decision:** a page outside the Phaser canvas (a normal web route, not an
in-world popup) aggregating one player's creations, Creative Process Logs, and
feedback received, keyed by `uid`. **Visible to all players by default** — this
is deliberately public, not a private dashboard.

**Visibility control:** there is a hide/show mechanism
(`users/{uid}.profileVisible`), but it is **admin-only** — the owner can hide a
specific player's profile if needed, but **players themselves have no option to
hide their own profile.**

**Why public-by-default with only an admin override:** the whole point of the
profile page is to let anyone see an overview of a player's creations without
needing to physically walk the world to find them — that's a discoverability
goal for the platform. Letting individual players opt out would undermine that
goal one profile at a time; keeping the toggle admin-only preserves the default
while still leaving an escape hatch for a specific situation that calls for it
(decided case-by-case by the owner, not self-service).

**Build ordering:** Phase 16, after Phases 12–14, since it's purely an
aggregation view over data those phases already produce (Process Log, sharing/
remix, feedback) — it introduces no new data model of its own.

---

## Full Original Plan

### PHASE 1 — ENGINE & PROJECT SETUP ✅ COMPLETE

1. `package.json` with Phaser, Vite, scripts: dev, build, preview
2. `index.html` — minimal HTML, black background, centered canvas
3. `src/engine/main.js` — boots Phaser (800×600, arcade physics, zero gravity)
4. `src/engine/WorldScene.js` — green rectangle player, WASD/arrow movement, camera follow, "World loaded ✓" text
5. `src/rooms/_template.js` — empty room template with hooks: name, onLoad, onCreate, onUpdate, onExit (with detailed comments)
6. `src/room-loader/RoomLoader.js` — stub that validates all required hooks exist
7. `.devcontainer/devcontainer.json` — Node 20, forward ports 5173 and 2567, run npm install on create
8. `.gitignore` — Node template
9. `PLAYER_GUIDE.md` — guide for players using Gemini to generate rooms

---

### PHASE 2 — MAIN WORLD & MULTIPLAYER ✅ COMPLETE

1. `WorldScene.js` expanded to full town square:
   - 1600×1200 world with checkerboard green tile floor
   - Physics walls on all 4 sides with 96px door gaps
   - 4 orange doors (Room 1–4), one per wall, labeled inside
   - Console log when player walks into a door
   - "You" name tag floating above local player


   - `server/index.js` — WorldRoom tracks all players (x, y, name) via MapSchema
   - Other players rendered as gray 32×32 rectangles with name labels
   - Positions synced in real time via `move` messages
   - Players join/leave cleanly
   - Game still works (single-player) if server is offline

3. `package.json` scripts: added `server` and `start` (concurrently)

4. Technical fixes applied during Phase 2:
   - Installed `@colyseus/sdk` (correct 0.17 client) instead of `colyseus.js` (0.16, schema v3 mismatch)
   - Created `vite.config.js` to proxy Colyseus through Vite (Codespaces CORS fix)
   - Created `src/shared/schema.js` shared between server and browser
   - Switched from `getStateCallbacks` to `room.onStateChange` for reliable player sync

---

### PHASE 3 — ROOM TEMPLATE & PLAYER GUIDE ✅ COMPLETE

1. Finalize `src/rooms/_template.js`:
   - All 5 hooks (name, onLoad, onCreate, onUpdate, onExit)
   - A working example filled into the template showing a simple room
   - Detailed comments on every line

2. Create `src/rooms/example-room.js`:
   - Uses the template hooks exactly
   - Distinct visual style from the town square
   - Includes an exit trigger that calls `onExit`

3. Write the Gemini prompt template inside `PLAYER_GUIDE.md`:
   - Paste full `_template.js` contents inline
   - Instruct Gemini: fill hooks only, no imports, no libraries, no globals
   - Available objects: scene, scene.add, scene.physics, scene.input, scene.cameras
   - Include exit trigger calling `scene.exitRoom()`
   - Return only the completed JS file, no explanation

4. Polish `PLAYER_GUIDE.md`:
   - Short intro, step-by-step instructions
   - What rooms CAN and CANNOT do

---

### PHASE 4 — ROOM LOADER ✅ COMPLETE

1. Finalize `src/room-loader/RoomLoader.js`:
   - Validate all 5 hooks (name = string, rest = functions)
   - On validation failure: show red in-game error text, return to WorldScene
   - On success: call onLoad → onCreate, wire onUpdate into Phaser update tick
   - Expose `scene.exitRoom()` → calls onExit, transitions back to WorldScene
   - Wrap all hook calls in try/catch (rooms must fail safely, never crash the game)

2. Create `src/engine/RoomScene.js`:
   - Phaser Scene key: "RoomScene"
   - On create: receives room module via scene data, calls RoomLoader.loadRoom()
   - Fixed "back" button always visible, always returns to WorldScene
   - Passes player name into room scene

3. Connect doors in `WorldScene.js` to actual rooms:
   - Import each room module at the top
   - Map each door to its room module in the DOORS array
   - On door entry: `this.scene.start('RoomScene', { room: door.roomModule, returnDoor: door.key })`
   - On return: spawn player at the door they entered

4. Register `RoomScene` in `main.js`

---

### PHASE 5 — ADMIN PANEL FOR ROOM MANAGEMENT ✅ COMPLETE (Option B)

Goal: A password-protected web UI so rooms can be added, swapped, and removed
without touching Codespace or editing files manually.

You remain the gatekeeper — players submit code via Gemini, you review and approve.

#### Option B — Simple Admin Panel ✅ BUILT
- Admin panel at `/admin` (proxied through Vite, accessible via port 5173)
- Default password: `worldofcodes` — change in `server/index.js` line 22
- Still requires a Vite restart (`npm start`) after approving a room

Parts built:
  1. `admin.html` — password-protected UI: paste code, pick door, approve/remove, view active rooms
  2. `server/index.js` — admin routes: `GET /admin`, `GET /admin/rooms`, `POST /admin/approve`,
     `POST /admin/remove`, `POST /admin/validate`
  3. `WorldScene.js` — block markers (`[DOOR-IMPORT:x-start/end]`, `[DOOR-ENTRY:x-start/end]`)
     added around each door's import and DOORS entry for reliable automated patching
  4. `vite.config.js` — `/admin` proxy added

Code validation (runs before every approve):
  - Detects JSX / React / HTML tag syntax
  - Detects import or require statements
  - Checks all 5 required hook exports (name, onLoad, onCreate, onUpdate, onExit)
  - Runs `node --check` for full JavaScript syntax validation
  - On failure: generates a ready-made Gemini fix prompt with the exact errors listed

Known fix applied during build:
  - `toPascalCase()` now strips all non-alphanumeric characters so room names with
    brackets or special chars never produce invalid JS variable names

#### Option A — Full Dynamic System (future upgrade if needed)
- No Vite restart required after approving
- Replaces static imports with JSON config + dynamic imports
- Not yet built — implement if restarting becomes inconvenient

---

### PHASE 6 — IMPROVEMENTS ✅ COMPLETE

#### 6A — Multiplayer Rooms + Player Character System ✅ COMPLETE (May 6 2026)
Players in the same room now see each other in real time.
- Schema tracks `currentRoom`, `roomX`, `roomY` per player
- `enterRoom` / `roomMove` / `exitRoom` server message handlers
- WorldScene uses `scene.launch()` + `scene.sleep()` so Colyseus stays alive inside a room
- Portal occupancy badge: `● N inside` shown below each portal label
- Rooms can export `createOtherPlayer()` to customise how other players are rendered
- Improved Gemini Prompt 1 (safe API list, animation rules, no plain rectangles) integrated into in-game notice board signpost
- `basket-ball-court.js` added as example room with full multiplayer character rendering

#### 6B — Room Size Standardised ✅ COMPLETE (Apr 21 2026)
Room size standardised to 1600×1200 with camera follow inside rooms.
- RoomScene sets physics/camera bounds to 1600×1200
- All Gemini prompts updated with new coordinates
- Admin panel door entry format updated to portal format

#### 6C — Town Square Redesign (Creativity Wonderland) ✅ COMPLETE (Apr 21 2026)
Full visual overhaul of the town square:
- Pokemon/RPG-style perspective with sky, mountains, desert ground, river
- Animated clouds, lightbulb, paper airplane, moon, twinkling stars
- Cacti and colourful book sculptures with y-based depth sorting
- Magical animated spinning portals replace wall doorways
- Walls removed; world bounds used as invisible boundary

#### Mini-Game System ✅ COMPLETE (Apr 21 2026)
Club Penguin–style mini-game overlay:
- `GameScene.js` + `GameLoader.js` — validates game hooks, renders title bar
- Rooms export `gameZoneX`/`gameZoneY`; players press E on proximity to launch
- Game runs as overlay on top of RoomScene; world pauses underneath
- `_template.js` documents optional game exports with full example
- Notice board page 5: Gemini Prompt B for generating mini-games

---

---

### PHASE 7 — DYNAMIC PORTALS, IN-GAME SUBMISSION, ADMIN PENDING QUEUE ✅ COMPLETE

- Dynamic portal system: slots stored in `server/data/slots.json`, fetched at runtime via `/api/portal-slots`, room modules loaded with dynamic `import()` — no Vite restart needed after approving a room
- In-game room submission: players press E near unclaimed portal, paste Gemini-generated code directly in-game
- In-game game submission: players press G inside their approved room to submit a mini-game
- Admin pending queue: separate tabs for pending rooms and pending games, inline code validation, approve/reject with reason
- Players can submit updated versions of their approved world
- All 9 student rooms added: aleshaaa, danielle-world, emmanuel-tan, kristabel, kristabelly, ming-jian, nether, sufina, yi-jasmeen

---

### PHASE 8 — TOWN SQUARE REDESIGN + LEVELS (core redesign ✅ COMPLETE 2026-07-14, levels still PLANNED)

Goal: replace the desert-themed town square with a Singapore-themed hub sized for the platform's growth, plus a mechanism for expanding further without repeatedly resizing the same map. Has no dependency on auth, so it ran before Phase 9.

**Built and live:**
- **New shared file `src/shared/townSquareLayout.js`** — a seeded, deterministic procedural generator (not hand-authored data) that is the single source of truth for the whole layout, imported by both `server/index.js` and `WorldScene.js` so client/server portal positions can never drift out of sync (replaces the old hand-duplicated `PORTAL_SLOT_POSITIONS`/`PORTAL_SLOTS` arrays).
- **World size:** the walkable **city** is 3600×2700 (the originally planned 5× area), unchanged from the first pass. It now sits inside a bigger **5000×4100 total canvas** — the extra space is a 700px non-walkable backdrop band on all four sides (see below). Player room size stays 1600×1200, untouched.
- **Layout — revised from the original plan after live playtesting feedback:** the original radial "streets radiating from the hub in wedges" design produced awkward thin slivers near the centre no matter how the subdivision was tuned. Replaced with a **true rectangular street grid** (12×9 base cells, randomly merged into 1×1 / 2×1 / 1×2 / 2×2 blocks for size variation) — 74 plots currently, all rectangular. Triangular plots were tried and then explicitly dropped per owner feedback ("pose a lot of issues... do not resemble any realistic use of space"). There is no alley/street distinction anymore either — every gap in the grid, big block or small, uses the same ~110px road width (also dropped per feedback, in favour of simplicity and visual consistency).
- **Hub — revised from "community club building" to a Town Garden:** lawn, 8 trees, and an animated fountain (only the fountain itself is a solid obstacle; the lawn is walkable) — the building version read poorly once built, per owner feedback.
- **Backdrop band (new, not in the original plan):** a nonwalkable 700px band surrounds the city on all sides — sky gradient, drifting clouds, moon, stars, and a muted-tone HDB skyline silhouette lining the inner edge of the band on all four sides. Player movement is physically confined to the city (`physics.world.setBounds` on the city rect only); the camera bounds cover the full canvas so the backdrop is visible whenever the player is near the city's edge — a "Mario-style" background layer, added after owner feedback that floating sky decor directly over the ground read as a bug, not depth.
- **Camera zoomed to 0.7×** in `WorldScene._setupCamera()` so more of the city is visible at once, without changing the base 800×600 canvas (that canvas size is part of the existing mini-game contract — student-submitted games hardcode coordinates against it, so it was deliberately left alone).
- **Design workflow actually used:** owner supplied a reference layout image; the final layout was generated procedurally (not hand-traced from the image) once it became clear a real city grid needed to be code-generated for correctness (guaranteed non-overlapping, in-bounds, backward-compatible with existing claimed slot keys) rather than manually authored.
- Verified: all 13 previously-claimed student rooms resolve correctly against the new layout (no orphaned rooms); zero console errors; visually confirmed in-browser via automated screenshots.

**Still planned, not built this pass:**
- **Levels** — a lift at the hub to a separate town-square instance for future growth, instead of resizing the map again. Not started.
- **Reusable "hub scene" class** — `WorldScene` is still one concrete file, not yet refactored into a theme-configurable base class for levels to reuse.
- **Portal facade customization** (players redesigning their own portal's visual appearance) — still deferred, likely a future creation-kind once the Phase 9 registry exists.
- **Stepped/elevation terrain** (added 2026-07-15) — Pokemon-style stepped ground gradients (small climbable/jumpable ledges: one-way hop down, blocked walk-up except via stairs) for the main world, and possibly participant rooms later. Not started, not spec'd. Grouped with Levels/hub-refactor because it's an engine-level movement/collision primitive that's a natural fit to build alongside the `WorldScene` hub-scene refactor rather than on its own. If ever extended to participant rooms, it would change the room contract (`_template.js`) itself, which is riskier than an additive feature since 13 existing rooms are built against flat, uniform ground — needs real design work before touching that.

---

### PHASE 9 — FOUNDATION: AUTH + GENERALIZED SUBMISSION SYSTEM ✅ COMPLETE (split into 9A/9B 2026-07-15, closed out 2026-07-17)

Goal: everything from the original auth plan (Google Auth, Firestore, auto slot assignment), **plus** replacing today's duplicated room/game admin pipeline with one generic, kind-aware system — because Phase 11 adds music and objects as new kinds, and more kinds are expected later. Without this, `RoomLoader.js`/`GameLoader.js` and the server's separate `pendingSubmissions`/`pendingGames` maps would get copy-pasted a third and fourth time.

**Decision (2026-07-15):** built as two sequential sub-phases, 9A then 9B, not simultaneously — full implementation plan approved and saved at `/home/node/.claude/plans/steady-purring-wozniak.md`. Auth (9A) touches `main.js`, `WorldScene.js`, `schema.js`, `WorldRoom.onJoin` — none of which overlap with the submission pipeline (9B) — so building 9A first means the `kind`-aware registry is designed with a real `uid` as a first-class field from day one instead of being retrofitted later, and each sub-phase ships as an independently testable, revertable slice.

Today there is **zero identity or database infrastructure in the repo**: player identity is a random `Player_XXXX` string regenerated every page load; "claiming" a portal is just typing a name with no verification; submissions live in two hand-duplicated in-memory `Map`s lost on server restart; and there are three separate copies of room/game validation rules (server regex, client loaders, and a third inside `admin.html`'s preview UI). This plan replaces all of that, while explicitly not touching the one mechanism that already works well: approved code is written to `src/rooms/*.js` and dynamically `import()`ed client-side with no server restart.

#### 9A — Auth

**New client files:**
- `src/auth/firebase.js` — Firebase app init from `import.meta.env.VITE_FIREBASE_*` vars, exports `auth`.
- `src/auth/googleAuth.js` — `signInWithGoogle()` / `signOutUser()` via `GoogleAuthProvider` + `signInWithPopup`.
- `src/auth/session.js` — singleton `{uid, displayName, photoURL, slotKey, idToken}`, subscribes to `onAuthStateChanged`, exposes `getFreshIdToken()` (ID tokens expire hourly, a play session can outlast that).
- `src/engine/LoginScene.js` — Google Sign-In overlay (same DOM-overlay pattern as the existing claim overlay), POSTs the ID token to `/api/auth/verify`, then `scene.start('WorldScene', {uid, displayName, photoURL})`. Routes straight to `WorldScene` for now — `CharacterScene` (Phase 10) doesn't exist yet, leave a `// TODO Phase 10` marker at the routing point.

**Modified:**
- `src/engine/main.js` — scene order becomes `[LoginScene, WorldScene, RoomScene, GameScene]`.
- `src/engine/WorldScene.js` — `init(data)` receives `{uid, displayName, photoURL}` instead of generating `Player_XXXX`; `_connectMultiplayer()` passes `{name, uid, idToken}` into `joinOrCreate`.
- `src/shared/schema.js` — add `uid: 'string'` to `PlayerState` (constructor + `defineTypes`). The only schema change in all of Phase 9.
- `server/index.js` — init `firebase-admin`; add `POST /api/auth/verify` (verifies token, upserts `users/{uid}` in Firestore, returns existing `slotKey` if any) and a stub `GET /api/character/:uid` (real logic is Phase 10); make `WorldRoom.onJoin` async and verify `options.idToken` server-side before trusting `options.uid` — the one real trust boundary, since `uid` is broadcast to every client via `PlayerState`.
- New deps: `firebase` (client), `firebase-admin` + `dotenv` (server). Service account loaded from an env var, never committed as a JSON file.

**Setup gotcha:** Firebase's Google provider requires the sign-in origin in "Authorized domains." Codespaces forwards Vite on a per-instance HTTPS subdomain that can change on rebuild — handle this as an M0 step rather than hitting `auth/unauthorized-domain` mid-testing.

**M0 status (2026-07-15):** Firebase project (`impactground`) created, Google Sign-In enabled, Firestore created (`asia-southeast1`, Standard edition), web app registered, Codespaces domain authorized. Client env vars and the service account are stored as **GitHub Codespaces secrets** (account-level, scoped to this repo) rather than local `.env`/`serviceAccountKey.json` files — this survives Codespace deletion/recreation and matches the Phase 17 "service account from env var" pattern early, avoiding a rewrite later. Secrets added: `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`, `FIREBASE_SERVICE_ACCOUNT_JSON`.

**M1 status (2026-07-16): complete and verified.** All 7 Codespaces secrets confirmed `SET` after restart; `server/index.js` now loads the service account via `JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON)`; the now-redundant `server/serviceAccountKey.json` and local `.env` were deleted (`.env.example` stays as documentation). Built: `uid` field on `PlayerState`, `LoginScene` (Google Sign-In overlay, gates world entry as the first scene in `main.js`), `/api/auth/verify` (verifies token, upserts `users/{uid}` in Firestore), `WorldRoom.onJoin` verifies `options.idToken` server-side before trusting `options.uid`, and a sign-out control in `WorldScene` that routes back to `LoginScene`. Verified live: two different Google accounts signed in from separate browser sessions, saw each other in the town square and inside rooms, sign-out correctly returned to `LoginScene`. Portal walkthrough of all 13 legacy rooms not yet explicitly re-confirmed post-auth, but multiplayer sync and room entry were exercised live with no errors observed.

#### 9B — Generalized submission system

**New files:**
- `src/creation-kinds/room.js`, `game.js` — each declares `{kind, hooks, validate(code), fileNameFor(...), targetDir}`, wrapping today's `validateRoomCode`/`validateGameCode` and the two loaders' hook lists.
- `src/creation-kinds/index.js` — registry (`getKind(name)`), so Phase 11's `music`/`object` become "add one file + one line."

**Modified:**
- `src/room-loader/RoomLoader.js` / `GameLoader.js` — import hook contracts from the registry instead of duplicating them.
- `server/index.js` — one `submissions` Map (`{id, kind, slotKey, uid, displayName, code, submittedAt, isUpdate}`) replaces `pendingSubmissions`/`pendingGames`; 10 endpoints collapse to 5: `POST /api/submit`, `GET /admin/pending(?kind=)`, `GET /admin/pending/:id/code`, `POST /admin/approve`, `POST /admin/reject`. `/admin/remove-room` and `/admin/assign-room` stay as-is — slot-management tools, not part of this generalization.
- `admin.html` — one Pending tab with a kind filter replaces the two hardcoded tabs; the third hand-duplicated validator (client-side "Validate Code" preview JS) is deleted and routed through the server's existing `/admin/validate` with a `kind` param.
- `WorldScene.js` `_submitClaim()`, `RoomScene.js` `_submitGameCode()`, `admin.html`'s own game-submit form — all three POST call-sites update to `/api/submit` with `{kind: ...}`.

**Legacy linking:** the 13 already-approved rooms stay uid-less indefinitely, no forced migration — every read site treats a missing `uid` as `null`, purely additive. New admin action `POST /admin/link-owner {password, slotKey, uid}` sets `slotAssignments[slotKey].uid` directly, no re-validation, for when an original creator signs in and identifies themselves. **Revised 2026-07-17:** the original plan was a soft, non-blocking mismatch indicator in the admin queue — changed to a hard block instead, per owner decision (the legacy rooms will eventually be deleted, so the "first signed-in update claims an unlinked slot" edge case was accepted as acceptable). `/api/submit` now rejects (403, before a pending entry is even created) any update whose `uid` doesn't match a slot's already-linked owner. `WorldScene` also blocks proactively — a locked portal shows "🔒 Owned by another creator" instead of the `[U] Update World` hint, and pressing `[U]` on one shows a rejection toast without ever opening the submit form. The `ownerMismatch` badge in `admin.html` and `/admin/pending` was removed as dead code, since nothing mismatched can reach the queue anymore.

**Firestore scope decision:** introduce Firestore now, but only for `users/{uid}` (`displayName/email/photoURL/slotKey`), server-only via the Admin SDK — no client-side security-rules surface needed yet. The full expanded model below (`creations/{id}` with versions/remixedFrom/processLog/linkedArtifacts, `objects/{id}`, `feedback/{id}`, `sessions/{id}`) is Phase 11+ territory and deliberately NOT built now — none of those fields have a reader/writer yet, so standing them up early would mean running two parallel sources of truth (a Firestore doc *and* the existing `src/rooms/*.js` file) before necessary. 9B instead extends the already-proven `slotAssignments`/`slots.json` pattern with a `uid` field; Phase 11's eventual migration to `creations/{id}` is a well-scoped one-time move of ~74 slot entries.

**Firestore model (target shape for Phase 11+, not built in 9B):**
```
users/{uid}       → { displayName, email, photoURL, slotKey, characterConfig, profileVisible }
creations/{id}    → { uid, kind, slotKey, name, code,
                       versions: [{ code, description, createdAt }],  // max 5, creator prunes
                       shared: boolean, remixedFrom: creationId|null,
                       processLog: { past, present, future, updatedAt },
                       linkedArtifacts: [{ label, url }],
                       createdAt, updatedAt }
objects/{id}      → { uid, roomCreationId, subKind: 'decorative'|'interactive',
                       shapeData: {...} | code: '...', x, y, movable: boolean,
                       approved: boolean, createdAt }
feedback/{id}     → { creationId, source: 'online'|'self-recorded',
                       authorUid: uid|null, sessionId: id|null, text, createdAt }
sessions/{id}     → { hostUid, roster: [uid], startedAt, endedAt, status }
```

**Milestones (each leaves the app in a working, testable state):**
- **M0 — Setup, no behavior change:** Firebase project + Google provider enabled, Codespaces domain authorized, service account issued, deps installed, env vars in place.
- **M1 — Auth live (9A): ✅ complete (2026-07-16).** `LoginScene` gates world entry, real `uid`/`displayName` flow into `PlayerState`, server verifies tokens, `users/{uid}` upserts in Firestore. Submission pipeline untouched.
- **M2 — Pipeline generalized (9B): ✅ complete (2026-07-16).** `src/creation-kinds/{room,game,index}.js` registry replaces the duplicated `validateRoomCode`/`validateGameCode`/`RoomLoader`/`GameLoader` hook lists. Server's `submissions` Map + 5 endpoints (`POST /api/submit`, `GET /admin/pending(?kind=)`, `GET /admin/pending/:id/code`, `POST /admin/approve`, `POST /admin/reject`) replace the old 10. `admin.html` has one kind-filterable Pending tab; its duplicated client-side `CHECKS`/`GAME_CHECKS` regex arrays are gone — all validation (submission, admin preview, direct-assign) now routes through the same `getKind(kind).validate(code)` + `checkSyntax(code)`. `WorldScene._submitClaim()` and `RoomScene._submitGameCode()` both post to `/api/submit`. Verified live via direct endpoint calls: room submit→approve, game submit→approve (including a new `scene.exitGame()` presence check games didn't have before), reject (confirmed no file write), and a room *update* correctly preserving `gameFileName`/`uid` that a pre-refactor code path would have silently dropped. Re-validated all 13 legacy rooms' hook contracts against the new registry — zero regressions.
- **M3 — Ownership tightens (9B): ✅ complete, revised 2026-07-17.** New claims carry `uid` end-to-end. `POST /admin/link-owner {password, slotKey, uid}` binds a legacy slot to a real account. Originally a non-blocking `ownerMismatch` badge in the admin queue; now a hard block at `/api/submit` plus a proactive client-side lock on `[U]` — see "Legacy linking" above for the full revision.

Why this ordering: Phase 8 (town square) has no such dependency and ran first. From here on, auth must exist before anything can be attributed to a player (feedback, remixing, profiles all need a stable `uid`). The generic submission system must exist before Phase 11 adds more kinds, or the duplication debt compounds.

**Manual UI verification: ✅ complete (2026-07-17).** All 7 checklist items from the 2026-07-16 pass were clicked through live in-browser. Items 1, 2, 3, 4, 6 passed as originally designed. Items 5 and 7 surfaced real bugs, found and fixed during this pass — Phase 9B is now fully closed:

- **Item 5 (room update preserving the linked game)** passed at the data layer, but exposed a separate, worse bug: approved room *updates* never visually changed in-browser at all. Root cause — `fileNameFor()` deliberately reuses the same filename across updates so the module URL stays stable, but the client's `import('/rooms/' + fileName)` had no cache-busting, so the browser's ES module cache kept returning the pre-update module forever. Fixed with a `roomVersion`/`gameVersion` timestamp stamped on every approved write (`server/index.js`), appended as `?v=` on every dynamic `import()` in `WorldScene.js` and `RoomScene.js`.
- **Item 7 (owner mismatch)** also surfaced a related live-approval bug independent of the badge itself: after a game got approved while a player was already standing inside that room, `[E]` stayed stuck on `???` forever — `RoomScene` had no way to learn a game had just been approved. Fixed by having `RoomScene` subscribe to the same `slotsUpdated` broadcast `WorldScene` already used, re-fetching and reloading the game module live.
- Also during this pass: the game-submit overlay's Submit/Cancel buttons stopped responding after visiting more than one room in a session — `RoomScene._createGameOverlay()` recreated its `<div>` on every room entry without ever removing the previous one, so `document.getElementById()` bound the click handlers to a stale, invisible orphan instead of the visible overlay. Fixed by removing any leftover `#woc-game-overlay` at the top of `create()`.
- The `[E]`/`[G]` in-room hints were also hard to read — not just low contrast, but drawn at a fixed `depth: 20` while rooms commonly y-sort their own art up to `depth: 1200`, so hints could render underneath room content sharing the same anchor point. Raised to `depth: 2000` and given a solid background pill.
- Owner-mismatch handling itself was revised from a soft admin badge to a hard block, per the "Legacy linking" section above.

---

### PHASE 10 — CHARACTER CREATOR ✅ COMPLETE (schema revised + built + verified 2026-07-17)

Goal: New players create a custom character via Gemini prompt before entering the world. Character persists in Firestore and renders for all other players. This is deliberately kept simple — it's the first thing a new player must successfully create before they can enter the game at all, so the bar is "quick and can't fail," not maximum expressiveness. More elaborate character editing (see "Deferred" below) is a later phase, once players are already comfortable with the platform.

**Schema decision (2026-07-17):** originally scoped as a fixed enum config (`bodyShape: 'round'|'square'|...`, one `accessory` slot). Revised after comparing against the hand-authored Pooh Bear character already live in `kristabelly.js` (13 layered `fillRect`/`fillCircle` calls, no sprites) — enums capped out well below that level of polish. Replaced with a **shape-recipe list**: a character is an ordered array of primitive shapes, the same technique Pooh already uses, just as data instead of hardcoded Graphics calls. This keeps the same safety profile as Phase 11's decorative objects (pure data, no executable logic, so no admin review needed — validated and rendered instantly) while reaching comparable visual detail.

Character config:
```json
{
  "shapes": [
    { "type": "rect",   "x": -12, "y": -25, "w": 24, "h": 30, "color": "#1e3a8a" },
    { "type": "circle", "x": 0,   "y": -38, "r": 12,           "color": "#ffdbac" },
    { "type": "circle", "x": -4,  "y": -40, "r": 2,            "color": "#222222" },
    { "type": "circle", "x": 4,   "y": -40, "r": 2,            "color": "#222222" }
  ],
  "scale": 1.0
}
```
- Allowed `type`: `rect`, `circle` (`triangle`/`ellipse` possible later if the vocabulary turns out too limiting in practice)
- Shape count capped (~20) for safety/performance, not as a creative constraint — Pooh uses 13
- `scale` clamped to a sane range (e.g. 0.8–1.3) so name-tag offset and the collision circle don't break at the extremes
- Validated the same way rooms/games are (bounds/type checks), but since there's no logic to review, validation is synchronous and instant — no pending-queue step

**Generic animation, shared by every character regardless of its shape list:** idle bob, a walk-cycle leg-swap, and a direction flip when moving left/right, all implemented once inside `CharacterRenderer` itself rather than per-character. This is what gives every character Pooh-level "aliveness" (his idle bob is one `Math.sin()` in `kristabelly.js`'s `onUpdate` today) without requiring any player to write animation logic. Not per-character customizable in this phase — a uniform baseline, deliberately, to keep character creation simple.

**Live preview must be the same code path as in-game rendering**, not a separate preview-only renderer — `CharacterScene` mounts a small Phaser view that calls the exact same `CharacterRenderer.drawCharacter()` and the exact same shared animation tick that `WorldScene`/`RoomScene` use, so what's previewed is guaranteed identical to what other players will actually see. Since there's no real movement on a static creation screen to trigger the walk-cycle/flip naturally, the preview **auto-demos on a repeating loop** (walk a few steps right → flip → walk left → return to idle) with no input required, so a player sees all three animation states before ever saving.

**Built:**
- `src/engine/CharacterRenderer.js` (new) — `sanitizeConfig()` (isomorphic validation/clamping — imported directly by `server/index.js`, no Phaser dependency, same isomorphic pattern as `src/creation-kinds/*.js`), `createCharacter(scene, config, x, y)` (builds a Container + one Graphics child from the shape list), `updateCharacter(container, {moving, facingX, delta})` (the shared idle-bob/walk-cycle/direction-flip tick), `fetchCharacterConfig(uid)` (module-level cache shared across `WorldScene` and `RoomScene`, not per-scene, so a player resolved in one is never re-fetched in the other)
- `src/engine/CharacterScene.js` (new) — forced lobby: Gemini prompt with a Copy button, JSON paste textarea, live animated preview (auto-demo loop: idle → walk right → idle → walk left → idle, repeating), Save & Enter World
- `server/index.js` — `POST /api/auth/save-character` (re-validates with `sanitizeConfig()` before writing — never trusts a client-shaped object straight into Firestore); `GET /api/character/:uid` filled in (was a Phase 9A stub); `/api/auth/verify` now also returns `characterConfig` so `LoginScene` can decide routing without an extra round-trip
- `src/engine/main.js` / `LoginScene.js` — `CharacterScene` registered; routes there if the signed-in account has no saved `characterConfig` yet, straight to `WorldScene` otherwise
- `src/engine/WorldScene.js` / `RoomScene.js` — local + other players both render via `CharacterRenderer`; a room's own `createOtherPlayer()` export still takes priority over a visiting player's real character (preserves existing hand-authored rooms' visitor rendering, e.g. `kristabelly.js`'s Pooh-style residents) — but only for *other* players seen inside that specific room; it has no effect on the player's own character, in that room or anywhere else

**Manual verification: ✅ complete (2026-07-17).** All 10 checklist items passed. Two real bugs were found and fixed during the pass, both regressions from this build rather than pre-existing issues:
- **Two-account visibility** crashed the whole world for every player the instant a second account's character was still loading: `updateCharacter()` read `container.list[0]` before checking whether `container` was even a real character container. The gray placeholder shown for a brand-new player mid-fetch is a plain `Rectangle` with no `.list` property, so the very first frame after a second account joined threw `Cannot read properties of undefined`. Fixed by checking `characterAnim`/`characterConfig` before ever touching `.list`, plus an `animated` flag on both scenes' other-player entries so the update loop doesn't even attempt the call until the swap-in completes.
- **Entering almost any room** left the player's default character orphaned in the scene — still visible, standing static, still physics-enabled — while a *different*, room-authored character (assigned via `scene.player = ...`) was the one actually moving. Root cause: `RoomScene` creates a real character container before `loadRoom()` runs, but `scene.player = /* your character container */;` is the standard pattern taught by the room-creation Gemini prompt itself (`WorldScene.js`'s Prompt 2) — 12 of 13 existing rooms use it to give the local player a themed look. `RoomScene` never accounted for the room replacing its own default. Fixed by keeping a reference to the original container and destroying it if `scene.player` no longer points to it once `loadRoom()` returns.

**Deferred (not this phase):** richer per-character editing (gradients, glow presets, per-shape animation like Phase 11's decorative-object `pulse`/`rotate`/`drift`/`colorCycle`), and/or a full free-form-code character option reusing the Phase 9 creation-kind pipeline for players who want bespoke animation/behavior beyond the shared baseline. Both were discussed and intentionally punted — the former is a natural extension of the shape-recipe once it's live, the latter reintroduces admin-approval latency to something that currently gates world entry, which is a bigger structural change than Phase 10 needs.

---

### PHASE 11 — NESTED CREATIONS, ROOM MUSIC & OBJECTS (✅ COMPLETE — all milestones verified live, closed out 2026-07-20)

Goal: let creators attach external links to objects in their room, add room music as a registered creation kind, and let creators add discrete objects to their world — some approved instantly, some through normal review — without ever needing to resubmit or regenerate the whole room.

**Persistence decision (2026-07-19):** objects get their own new, additive Firestore collection (`objects/{id}`, an in-memory `objectsCache` mirroring `slotAssignments`'s role for `slots.json`) rather than migrating rooms/games into the bigger `creations/{id}` shape sketched in Phase 9B's Firestore scope note. That fuller migration is Phase 13's (version history/remix) concern, not a Phase 11 prerequisite — rooms, games, and music all keep working exactly as they do today, untouched.

**M1 status (2026-07-19): ✅ complete, verified live in-browser by the owner.** Ships decorative objects + nested-link interaction end-to-end:
- `src/engine/ObjectRenderer.js` (new) — generalizes `CharacterRenderer.js`'s shape-recipe technique: `sanitizeObjectConfig()` (isomorphic, reused server-side exactly like `sanitizeConfig`) validates a shape list (`rect`/`circle`/`triangle`/`polygon`, optional 2-color gradient), `createObject()`/`updateObject()` render it and drive one of four animation presets (`pulse`/`rotate`/`drift`/`colorCycle`).
- `server/index.js` — new `objects` Firestore collection + `objectsCache` Map loaded at boot (top-level await); `POST /api/objects/decorative` (idToken + room-owner check, auto-approved instantly, no `submissions` entry — matches the "decorative objects never touch the admin queue" rule); `GET /api/objects?slotKey=`; `POST /api/objects/:id/move` and `DELETE /api/objects/:id` (owner-gated via the object's own `ownerUid`, never admin-reviewed, built alongside M1 since they were cheap given the store already exists — milestone 2 is otherwise unstarted, see below).
- `src/engine/RoomScene.js` — fetches and renders a room's decorative objects on entry, re-fetches on a new `objectsUpdated` broadcast (mirrors `slotsUpdated`); `[E]` near an object with a `linkedArtifacts` entry opens the URL in a new tab (`window.open`, never in-game); room owners get an `[O] Add Object` overlay (paste shape-config JSON, placed at the player's current position, posts straight to `/api/objects/decorative`).
- Verified: full server boot with the new Firestore collection, `npx vite build` clean, every new endpoint's validation branch via direct `curl` (missing idToken → 400, invalid slot → 400, invalid idToken → 401, wrong owner → 403, move/delete on nonexistent id → 404), **and** a live in-browser pass by the owner (2026-07-19): `[O] Add Object` gated correctly to the room's owner, decorative object added and rendered instantly with the chosen animation preset, survived a page refresh (confirms the Firestore round-trip, not just an optimistic client render), and a `linkedArtifacts` object's `[E]` interaction opened the URL in a new tab as designed.
- **M2 status (2026-07-19): ✅ complete, verified live in-browser by the owner.** Ships move, edit, and delete for placed objects, plus a scope simplification:
  - **Design change: the "Movable" checkbox is gone.** Originally decorative objects could be flagged movable or not; the owner decided there's no reason for that distinction (a move/delete can't introduce new code or visuals, so there's nothing to gate) and asked for every decorative object to just always be movable. Server: `/api/objects/decorative` now always stores `movable: true`; `POST /api/objects/:id/move` no longer checks the flag at all. The `movable` field stays in the schema for interactive objects (milestone 3), which may need the real distinction once that lands. Client: the checkbox is gone from the Add Object form.
  - **Move (drag):** `RoomScene.js` grants `setInteractive()` + `setDraggable()` to every object container, but only for `_isRoomOwner` (checked once ownership resolves, and re-checked for objects drawn before that async check lands). Scene-level `dragstart`/`drag`/`dragend` handlers (bound once in `create()`) move the container live during the drag (clamped to room bounds, depth re-sorted to the new y), then POST the final position to `POST /api/objects/:id/move` on `dragend`, re-fetching to snap back to server truth on failure. Player movement freezes during a drag, same as the existing overlay-open freeze.
  - **Edit:** new `POST /api/objects/:id/edit` (owner-gated exactly like move/delete, re-validates via `sanitizeObjectConfig` — still pure data, so still no admin review). The existing Add Object overlay now doubles as an edit form: `[C]` near an owned object opens it pre-filled with that object's current shape-config JSON and link fields; submitting POSTs to the edit endpoint instead of the create one.
  - **Delete:** client UI for the already-existing (M1) `DELETE /api/objects/:id` endpoint, which had no button until now. `[X]` near an owned object deletes it after a `window.confirm()`.
  - **Real bug found and fixed during this pass:** editing an object's shape config saved correctly server-side but didn't visually update — `_fetchAndDrawObjects()` only ever repositioned existing object containers on refetch, never redrew their shapes, because until edit existed a placed object's shape list was assumed static for its whole lifetime. Fixed by adding `ObjectRenderer.setObjectConfig()` (redraws the existing Graphics child in place, preserving drag-interactivity already set up on the container) and calling it from `_fetchAndDrawObjects()` whenever the fetched `shapeConfig` differs from what's currently rendered; the linked-artifact hint is now similarly synced (created/destroyed/relabeled) instead of assumed fixed at creation.
  - Verified live: owner-only `[C]`/`[X]`/drag all correctly gated to room ownership, drag persists across a refresh, an edited object's new shapes render immediately, delete removes the object for all clients via the existing `objectsUpdated` broadcast. `npx vite build` clean throughout.
- **M3 status (2026-07-20): ✅ complete, verified live in-browser by the owner** (server-side logic was `curl`-verified first; a follow-up live pass confirmed submit → admin review → approve → render → `[E]` interact → `[X]` delete with `onRemove` cleanup all work end-to-end, using a test object with a rotating polygon, a color-cycling `onInteract`, and a counter label to make each hook's effect independently visible). Ships the second object sub-kind — interactive objects (real code, admin-reviewed, submitted/approved as an isolated unit, never bundled into a room):
  - `src/creation-kinds/object.js` (new) — `kind: 'object'`, required hooks `onLoad`/`onCreate`/`onUpdate`/`onInteract` (flat top-level exports, mirroring `room.js`'s style rather than `game.js`'s nested-object style), same import/require/fetch/document/localStorage bans, `fileNameFor({id}) → object-${id}.js`. Registered in `src/creation-kinds/index.js`.
  - `src/objects/_template.js` (new) — the interactive-object contract, modeled on `src/rooms/_template.js`. Documents a per-instance `ctx = {x, y, id}` object passed to every hook (the object-level equivalent of `scene.roomData`), and one **optional** hook beyond the original 4-hook sketch: `onRemove(scene, ctx)`, called before a deleted object's entry is torn down so code that created extra `scene.add.*` visuals can clean them up (added because there's no `onExit`-equivalent lifecycle otherwise, and without it a delete would leave orphaned visuals on screen until the room reloads).
  - `server/index.js` — `OBJECTS_DIR` now created at boot and served statically (`app.use('/objects', ...)`, mirrors `/rooms`); `/api/submit` accepts an optional `meta` bag (used for `{x, y}` on object submissions) and **relaxes the "one pending submission per kind+slot" guard specifically for `kind: 'object'`** — a room can have several interactive-object submissions pending review at once, unlike room/game; `isUpdate` is always `false` for objects (create-only this milestone, see below). `/admin/approve` restructured from an `if (room) {...} else {...(assume game)}` into explicit `room`/`game`/`object` branches; the object branch writes the file and persists a new `objects` store record reusing the submission's own id as the object's permanent id (`fileNameFor({id: sub.id})`) — no separate id-generation step needed. Approval requires the target slot to already have an approved room (same rule games already follow).
  - `vite.config.js` — added an `/objects` dev-server proxy entry (mirrors `/rooms`); without it the client's dynamic `import()` of an approved object file would 404 in dev.
  - `src/engine/RoomScene.js` — `_objectContainers` entries now carry a `subKind` and branch throughout: interactive entries dynamically `import()` the approved file (same cache-busting `?v=` pattern as games), call `onLoad`+`onCreate` once, `onUpdate` every frame, and `onInteract` on `[E]` within the same ~70px proximity threshold decorative links use. Owner-only `[X] Delete` works for interactive objects too (reuses the existing generic, subKind-agnostic delete flow built in M1/M2). The `[O]` Add Object overlay gained a Decorative/Interactive mode toggle — Interactive mode swaps the shape-config JSON textarea for a code textarea and posts to `/api/submit` with `kind: 'object'` instead of the decorative-only endpoints.
  - `admin.html` — added an `Object` option to the existing kind filter; the pending-card template needed no changes (already kind-agnostic from Phase 9B).
  - **Explicit scope cuts for M3** (all logged as intentional, not oversights): no editing/resubmitting an approved interactive object's code (create-only — matches the M1→M2 precedent where decorative edit shipped a milestone after decorative create); no drag-move for interactive objects (decorative objects are draggable because `ObjectRenderer.createObject` hands the engine one `Container` it can reposition directly — interactive object code calls `scene.add.*` itself with no single container to grab, so dragging would need a new contract hook); no `linkedArtifacts` support on interactive objects (an object's own `onInteract` can `window.open()` a link itself if the author wants that — `window` isn't banned by `validateCode`, same as today).
  - **Verified this session via `curl` against a live server boot:** incomplete code correctly rejected with per-hook "Missing" errors; a second concurrent interactive-object submission for the same room accepted (not blocked by the per-slot guard); `/admin/pending?kind=object` correctly isolates object submissions from room/game; approval writes `src/objects/object-<id>.js`, creates the `objects` store entry with `subKind: 'interactive'`, and the file is reachable via `GET /objects/...`; rejection removes the submission with no file/store side effects; the unauthenticated-delete guard (built in M1/M2, reused as-is) still 400s without an idToken. `npx vite build` clean; `node --check` clean on all new/changed files; server boots cleanly with the new `/objects` static route and `mkdirSync`. Test data (one submitted-and-approved object) was cleaned up (file removed, Firestore doc deleted) after verification, so the live object count is unchanged from before this session.
  - **Live verification (2026-07-20):** owner walked into an owned room, pressed `[O]`, switched to Interactive mode, submitted a test object, approved it via `/admin` filtered to `kind=object`, confirmed it rendered at the submitted position with a spinning `onUpdate` animation, confirmed `[E]` correctly fired `onInteract` (color cycled, counter label updated), and confirmed `[X]` deleted it with `onRemove` firing (no orphaned visuals left behind). Decorative objects (add/drag/edit/delete) re-verified as a regression check since M3 touched shared `_fetchAndDrawObjects`/`update()` code paths.
- **M4 status (2026-07-20): ✅ built, server-side verified via `curl`; browser-driven verification (hearing the audio, walking in/out of a room) not done this session — the owner should confirm before treating M4 as fully closed out.** Ships the last item from the original Phase 11 sketch — room music (`~/.claude/plans/clever-yawning-torvalds.md`; the M4 implementation plan is at `~/.claude/plans/immutable-finding-parasol.md`):
  - `src/creation-kinds/music.js` (new) — `kind: 'music'`, nested-object export style (`export const music = {musicName, play, stop}`, mirroring `game.js` rather than `room.js`/`object.js`'s flat style, since music — like a game — attaches to an already-approved room). **Both `play(scene)` and `stop(scene)` are required hooks, not optional** — a submission without a working `stop` can't be approved, since a running Web Audio `AudioContext` isn't cleaned up by leaving the room otherwise. `targetDir: 'src/rooms'` (reuses the existing `/rooms` static route — no new dev-server proxy needed). `fileNameFor({slotKey}) → music-${slotKey}.js`, deterministic — one track per room, replaceable via resubmission (has an `isUpdate` flow, unlike objects' create-only M3 scope).
  - `src/rooms/_music_template.js` (new) — the contract doc, modeled on `_template.js`/`src/objects/_template.js`. Explains: no audio file/asset ever — everything is Web Audio API synthesis (`AudioContext`, oscillators, gain nodes); keep a module-level `let` reference (not a per-instance `ctx`, since there's only ever one music instance per room) so `stop()` can reach what `play()` created.
  - `server/index.js` — `buildSlotList()` gained `musicFileName`/`musicVersion` (mirrors `gameFileName`/`gameVersion`); `/api/submit`'s "needs an existing room first" guard and `/admin/approve`'s "slot must still exist" guard both extended to cover `music` alongside `game`/`object`; `/admin/approve` gained a `music` branch (same shape as the `game` branch — sets `slot.musicFileName`/`musicVersion`, persists, broadcasts `slotsUpdated`); `/admin/reject`'s notify-label map extended.
  - `src/engine/WorldScene.js` — `musicFileName`/`musicVersion` added to the `scene.launch('RoomScene', {...})` payload (the `door` object already carries them via `buildSlotList()`'s spread into `doorZones`, so no other WorldScene change was needed).
  - `src/engine/RoomScene.js` — new `_loadMusicModule()`/`_refreshMusicModule()` (mirror `_loadGameModule()`/`_refreshGameModule()` exactly, including the same `?v=` cache-busting import pattern); `music.play(scene)` called once on room entry, `music.stop(scene)` called in **both** copies of `exitRoom()` (the pre-load-failure default and the post-load upgraded version — a real bug class avoided by remembering both exist, per the M3 session's own hard-won lesson about this file). A new `[M] Submit Music` hint (ambient, owner-only, no anchor — stacked above the existing `[O] Add Object` hint) opens a submission overlay copied near-verbatim from the game-submission overlay.
  - **Real bug caught and fixed during this pass (before it ever ran):** the `[H]` Help-overlay toggle was initially wired only in the same place `[O]`/`[G]`/`[M]` are (after the movement-freeze block's early `return`) — which meant `[H]` could open the overlay but could never close it again, since once `_helpOverlayOpen` was true, `update()` would return before ever reaching the `[H]` check again. Fixed by moving the `[H]` toggle check to *before* the freeze-block's `return`, so it can act on itself while frozen; `[O]`/`[G]`/`[M]` stay after the freeze check since they only ever need to *open* their overlay, never close via the same key.
  - **Verified this session via `curl` against a live server boot:** missing-`stop` correctly rejected (`"Missing: music.stop"`); a valid submission accepted, approved, and written to `src/rooms/music-<slotKey>.js`; `buildSlotList()` correctly returns the new `musicFileName`/`musicVersion`; submitting to a slot with no approved room correctly 400s; reject leaves no file and no `objects`-style residue. **A mistake was made and caught during testing:** the first approval test used `slot01`, which turned out to be a real, live student room ("Aleshaaa") rather than a throwaway test slot — caught immediately after approval, and fully reverted (test music file deleted, `musicFileName`/`musicVersion` manually stripped back out of `server/data/slots.json`, server restarted to confirm `slot01` reads back exactly as it did before, `Aleshaaa`'s room itself untouched throughout). Follow-up tests used unclaimed/no-owner slots instead. `npx vite build` and `node --check` clean throughout.
  - **Live verification (2026-07-20), two real bugs found and fixed:**
    1. **Music didn't stop on room exit.** `RoomScene.js` has two separate `exitRoom()` definitions (a pre-load-failure default and a post-successful-load upgrade) — a quirk already known from the M3 session. The fix that added `music.stop()` to both used a `replace_all` edit assuming identical surrounding whitespace, but the two copies are indented differently (the upgraded one is nested one level deeper inside `if (this._loaded) {...}`), so `replace_all` silently patched only one of the two matches. The copy that actually runs for every normally-loading room kept the bug: `this._musicModule?.stop?.(this)` instead of `this._musicModule?.music?.stop?.(this)` (music.js exports `{musicName, play, stop}` nested under `music`, like `game.js`'s `{game}` nesting — not flat like `room.js`/`object.js`). Fixed; both copies now match and were re-verified.
    2. **A real submitted music track (synth chords, generated via the Help window's Export prompt) played nothing at all, with no error.** Diagnosed by ruling out everything checkable server-side (file on disk matched exactly what was submitted, `node --check` clean, slot record correctly updated with a new `musicVersion`) — the remaining explanation was a suspended `AudioContext`: browsers can start a freshly-created context in `'suspended'` state under autoplay policy, and oscillators scheduled on a suspended context don't throw, they just produce silence. This is a particularly easy trap for this exact contract, since `play()` runs after an `await import(...)` — a promise-chain delay from the original triggering keypress, which can be enough for some browsers to no longer treat it as directly gesture-linked. Fixed going forward by adding a **required** `audioCtx.resume()` step to `_music_template.js`'s DO list and Web Audio globals section, and to the `[H]` Help window's Room Music Export prompt template.
    - Also verified: admin `/admin/pending?kind=music` filtering works (the owner's initial "filter doesn't show Music" report turned out to be a stale browser cache of `admin.html`, which is served via `res.sendFile` and never hot-reloads — resolved by a hard refresh, not a code change); the `[H]` Help overlay's page navigation, all 7 pages, and every Copy Prompt button; a full submit → approve → play → stop → resubmit-while-standing-inside → old-stops-new-starts cycle, twice (once with the simple test tone, once with the real synth-chord track after the `.resume()` fix).
  - **Also fixed during this pass, not a Phase 11 scope item but surfaced by it:** the Help window originally shipped with one prompt per kind (page titled just "Prompt — X"), which worked for a single-shot ask but broke down once the owner iterated with Gemini across a conversation — Gemini would sometimes hand back an HTML/canvas preview instead of the raw JSON/code, which then failed to parse client-side (`Invalid JSON: Unexpected token '<', "<!DOCTYPE "...`) when pasted into the Decorative object overlay. Restructured from 4 pages to 7: each kind (decorative object, interactive object, room music) now gets a **Design** prompt (page 1, explicitly invites iteration/previews) followed by an **Export** prompt (page 2 — "convert whatever we've been iterating on into this exact schema, no HTML/canvas/code-fences/commentary"), mirroring the room-creation signpost's existing Prompt-1/Prompt-2 pattern rather than inventing a new convention.
- **In-room Help window (2026-07-20): ✅ built alongside M4, not yet browser-verified.** A new `[H]` overlay in `RoomScene.js`, visible to anyone in any room (owner or visitor, no ownership gate — pure reference content, no server writes) — explicitly requested to live *only* inside a player's own room, never the town-square signpost, since it's about what you can add to a room you're already in. 4 pages, paged HTML-overlay UI (same DOM-div convention as the game/object/music overlays, not WorldScene's separate Phaser-native signpost technique): (1) plain-language orientation covering all 4 things a room owner can add (game/decorative object/interactive object/music) and their keys; (2)–(4) ready-to-copy Gemini prompts for decorative objects, interactive objects, and room music respectively, each ending with an explicit rules list. The decorative-object prompt's numeric limits (`MAX_SHAPES`, `COORD_LIMIT`, `SIZE_LIMIT`, `RADIUS_LIMIT`, `MAX_POLY_POINTS`, scale range) are pulled live from `ObjectRenderer.js`'s exported `OBJECT_LIMITS` rather than hand-copied, so the prompt can never drift out of sync with what the real validator accepts. Uses `navigator.clipboard.writeText`, same technique as the town-square signpost's existing "Copy Prompt" button.

- **Nested creations (external links):** an object in a room can carry a `linkedArtifacts` entry (label + URL). Interacting with it opens the URL in a new tab — no iframing/embedding, since the linked site isn't vetted code.
- **Room music:** vibe-coded (Gemini-generated Web Audio API / synth code, not an uploaded file — keeps it inside the existing code-validation pipeline rather than needing file storage). Registered as kind `music` in the Phase 9 registry, with its own contract (e.g. a `play(scene)` hook) and validator, reusing the generic approval queue.

**Objects (new, decided 2026-07-14):** two distinct sub-types, both registered under the `object` kind in the Phase 9 registry, both submitted and tracked as individual units — never bundled into or requiring resubmission of the room's main code:

1. **Decorative objects — data, not code, auto-approved.** Described as a shape list (rectangles, triangles, polygons, circles), with optional gradients, a glow preset, and a small set of animation presets (`pulse`, `rotate`, `drift`, `colorCycle`) — matching the visual techniques already used by the hand-built town-square decor (portals, paper airplane, sign post), all of which turn out to be expressible as pure data. A static object is one shape list; a simple animation (e.g. a blink or wave) is two shape lists ("frames") swapped on a timer. Because there's no executable logic, a submission can be fully validated automatically — valid shape types, in-bounds coordinates, valid colors — and approved or rejected instantly with no human review and no wait.
2. **Interactive objects — real code, reviewed like a room, but submitted in isolation.** Anything needing actual logic (reacts to the player beyond simple proximity, has physics, generates itself with randomness) is genuine code, so it goes through human review the same way room and game code does today. Critically, it is submitted and reviewed as its own small, standalone unit — a player adding one interactive object never resubmits or regenerates their whole world; the admin reviews just that object's code, the same way game submissions already review separately from the room they attach to.

**Movable objects:** any placed object (decorative or interactive) can be flagged `movable`. Moving one is a `{id, x, y}` position patch against an object that's already approved — never needs admin review, since it can't introduce new code, visuals, or behavior, only relocate something already vetted. Removing an object is likewise never reviewed — deletion can't introduce risk. Persistence: local-only (resets each visit) until Phase 9 auth exists, then server-saved and gated by "does this `uid` match the room's creator" — there's no secure way to check real ownership before that.

**Admin panel implication:** the pending queue only ever shows interactive-object submissions, as small isolated items — decorative objects never appear there, since they're resolved automatically the instant they're submitted.

**Deferred follow-ups (owner decision, 2026-07-20): intentionally NOT picked up now.** Three small gaps remain from M3/M4, none of them broken — just narrower than they could be:
- Editing/resubmitting an interactive object's code (currently create-only; would need a re-review flow)
- Drag-move for interactive objects (needs a new `onMove(scene, ctx, x, y)`-style contract hook, since — unlike decorative objects — there's no single engine-owned `Container` to grab and reposition generically)
- `linkedArtifacts` support on interactive objects (decorative-only today)

The owner's explicit call: finish a full baseline draft first — the rest of the planned phases (12–17) — before circling back to polish items like these. Pick these up only after Phase 16/17 wrap, not before, unless something changes.

---

### PHASE 12 — CREATIVE PROCESS LOG (✅ COMPLETE, verified live in-browser by the owner 2026-07-21)

Goal: past/present/future reflection on a room's whole creative package, editable by the room's owner, visible to anyone viewing the room.

**Scope decision (2026-07-21):** narrowed from the original "per-creation" wording to **one Process Log per room** (not a separate log per room/game/music/object) — the owner's explicit call: this covers "the whole room's creative experience as a package," not four fragmented logs. Games, music, and objects don't get their own logs. Visibility: anyone in-world can view; only the room's owner can edit. No version history on the log itself (single mutable past/present/future snapshot, overwritten in place — distinct from Phase 13's future code-version-history, which tracks the creation's *code*, not this text). No admin moderation — plain text, never touches the pending-queue/approval path.

- New additive Firestore collection `processLogs/{slotKey}` (one doc per room slot, not a `creations/{id}` migration — that bigger migration stays Phase 13's concern), with an in-memory `processLogsCache` write-through-cache exactly mirroring the `objectsCache`/`persistObject` pattern from Phase 11.
- `GET /api/process-log?slotKey=` (public, no auth) and `POST /api/process-log` (idToken-verified, 403 unless `uid` matches the room's owner) added to `server/index.js`, same auth/ownership pattern as the `/api/objects/*` routes.
- Client: `[P]` key in `RoomScene.js` opens a DOM-overlay popup (same convention as the `[H]` Help window) with three Past/Present/Future fields — editable textareas + Save button for the room owner, read-only textareas for visitors. Hint text `[P] Process Log` always visible bottom-right, no proximity gate (reflects the whole room, like Help). Also added a short mention to the Help window's first page for discoverability.
- Surfaces later on the profile page (Phase 16)
- Link-out (documenting elsewhere and pasting a URL instead of using in-game fields) is deferred — a possible future addition, not built now
- **Verification status: ✅ fully verified live in-browser by the owner.** Server-side verified via `curl` first (invalid-slot GET → 400, valid-slot GET → empty defaults, POST without idToken → 400, POST with a bad idToken → 401). **Two real bugs found during live in-browser testing, both fixed and confirmed resolved:**
  1. **`[P]` toggle conflicted with typing.** The original toggle (`[P]` opens, `[P]` again closes — mirroring `[H]` Help) broke because Phaser's Key objects keep tracking keydowns globally even while the browser sends them to a focused DOM textarea (`disableGlobalCapture()` only suppresses `preventDefault()`, not Phaser's own key-state tracking) — so typing any word containing "p" ("past", "present", "process") closed the overlay mid-reflection. Fixed by moving the `[P]` check to open-only, placed after the movement-freeze early-return in `update()` (same position/convention already used by the Music/Object/Game overlays for this exact reason) — closing is now only via the Close button or Esc.
  2. **Stale orphaned overlay DOM element on re-entry/re-login.** `create()` already has a stale-overlay cleanup block (`document.getElementById('woc-*-overlay')?.remove()`, see the comment at `RoomScene.js:343-348`) that removes leftover DOM elements from a *previous* RoomScene instance before creating a new one — because `scene.start()` never destroys the old `document.body`-appended overlay divs, and `getElementById()` silently returns the *first* matching id in the DOM if a stale duplicate is left behind, binding all the field/button lookups to the dead, hidden copy instead of the new visible one. The Process Log overlay was never added to that cleanup list, so logging out and back in (or leaving and re-entering a room) left an invisible orphaned copy that any new overlay's `getElementById` calls would bind to instead of the real one — making the visible popup appear permanently empty regardless of what was actually saved server-side. (Confirmed server-side data was never actually lost — `slot45`'s log was intact in `processLogsCache` throughout the whole debugging session.) Fixed by adding `woc-processlog-overlay` to the same cleanup block.
  - Owner re-ran the full repro after both fixes (typing a "p"-word reflection, save, close via button, reopen, log out/in without a hard reload, view as a different account) and confirmed everything works correctly.

---

### PHASE 13 — SHARING & REMIX + VERSION HISTORY (✅ COMPLETE, verified live in-browser by the owner 2026-07-21)

Goal: opt-in code sharing, self-declared remix attribution, capped version history.

- `creations/{id}.shared` toggle, set by the creator (default off)
- Submission form gains an optional "based on" picker over currently-shared creations → sets `remixedFrom`
- New version submissions append to `versions[]` (max 5); when a 6th would be added, the creator picks which existing version to drop before it's accepted
- Each version carries a short creator-written description of what changed
- Re-validation (existing `node --check` + hook checks) runs on every new version, same as today's "submit updated version" flow — no change to the admin's safety review

**Scope decision:** applies to `room`, `game`, `music`, and interactive `object` — the four kinds that flow through `/api/submit`/`/admin/approve`. Decorative objects are explicitly out of scope: they're pure JSON, auto-approved through a completely separate endpoint pair, and never touch the code-validation pipeline this phase's version history hooks into.

- New additive Firestore collection `creationMeta/{creationKey}`, with an in-memory `creationMetaCache` write-through cache mirroring the `objectsCache`/`processLogsCache` pattern from Phases 11–12 exactly. Since there's no unified `creations/{id}` collection in this codebase (room/game/music live as files + `slotAssignments` fields, objects live as their own Firestore docs), `creationKey` is derived per kind: bare `slotKey` for room, `` `game:${slotKey}` ``/`` `music:${slotKey}` `` for game/music, and the object's own doc id for interactive objects.
- Each version entry stores the full `code` (not just metadata) — disk only ever holds the *current* live file (unchanged from before this phase), so Firestore is the only place old code can survive for a "version history" to mean anything.
- `server/index.js`: `/api/submit` gained a version-cap check (rejects a submission with 400 if the target already has 5 versions and no valid `dropVersionId` is supplied); `/admin/approve` gained a unified post-write block (after the existing per-kind file-write/`slotAssignments`/`objectsCache` logic, unchanged) that evicts the chosen version if at the cap and appends the new one. Three new endpoints: `GET /api/creation-meta` (public, strips `code`), `GET /api/creations/shared` (public, cross-kind list feeding the remix picker), `POST /api/creation-meta/share` (idToken + ownerUid-gated toggle, 404 if nothing's been approved for that creationKey yet — independent of resubmitting code, since flipping a boolean shouldn't force a full re-review).
- Client: new shared helper module `src/engine/creationSharing.js` (justified as shared, not duplicated 4×, since it's the exact same feature at every call site) provides the fetch wrappers and DOM-builder helpers wired into all 4 existing code-submission overlays — room claim (`WorldScene.js`), game/music/interactive-object (`RoomScene.js`). Each overlay gained: a "describe this version" field (copy branches on whether the target already has a version — "Describe this creation" vs. "What changed?"), an optional "based on" dropdown populated from currently-shared creations across all kinds, and (room/game/music only — objects have no way to reopen an already-approved creation this milestone, so there's nowhere to toggle sharing after the fact) a "share this code" checkbox that fires immediately on change, independent of code submission. A version-cap picker (radio list over the existing 5 versions) only renders when the fetched meta shows the cap is already reached, and blocks Submit until a version is chosen.
- `admin.html`: `loadPending()`'s card rendering gained badge lines for `versionDescription`/`remixedFrom`/`dropVersionId` — no server changes needed since `meta` already passed through the pending-submission response as-is; no new admin actions, since sharing/remix/version choice are never admin-moderated (only the code itself still goes through the existing validate/approve/reject gate).
- **Verified via `curl` against a live server boot:** 5 sequential room-update approvals correctly built a 5-entry version history; a 6th submission without `dropVersionId` correctly 400s (and again with an invalid `dropVersionId`); a 6th submission with a valid `dropVersionId` correctly evicted the chosen version and appended the new one, holding at 5 total; a `game` submission citing `remixedFrom` correctly stored and surfaced it under its own `game:${slotKey}` creationKey; an interactive-object approval correctly created a creationMeta doc keyed by the object's own id (confirmed indirectly — a share-toggle attempt against it returned 401 invalid-token rather than 404 not-found); the share-toggle endpoint correctly 400s without an idToken and 404s for an unknown creationKey. All test data (slot assignments, on-disk files, Firestore docs) was cleaned up after verification — `git diff` on `server/data/slots.json` is empty. `npx vite build` and `node --check` clean throughout.
- **Live in-browser verification (2026-07-21) — room sharing confirmed working end-to-end by the owner:** the version-description field, "based on" remix dropdown, and share checkbox on the room claim/update overlay all behave as designed.
- **Real bug found during live verification and fixed, then confirmed resolved by the owner:** the 4 submission overlays are `position:fixed;inset:0;display:flex` centering an inner card with no `max-height`/`overflow-y` — fine before this phase, but the new fields (description input, "based on" dropdown, share checkbox, and especially the 5-row version-cap picker) pushed the card taller than the viewport with nothing scrollable anywhere in the stack, so Submit became genuinely unreachable once the cap picker appeared. Fixed by adding `max-height:90vh;overflow-y:auto` to all 4 overlay inner-card divs (room claim in `WorldScene.js`; game/object/music in `RoomScene.js`).
- **Explicit scope decision (owner, 2026-07-21): interactive-object code sharing/remix deferred, not built now** — logged in the "Deferred Follow-Ups" section near the end of this file, alongside game/music sharing's still-outstanding live verification (already built and `curl`-verified, owner chose to defer *testing* it rather than removing it). See that section for the full list and reasoning.

---

### PHASE 14 — FEEDBACK SYSTEM (✅ COMPLETE, verified live in-browser by the owner 2026-07-22)

Goal: online feedback (togglable) + always-available self-recorded feedback, tagged by source.

**Scope decision (made during planning):** feedback is **per-room** — one thread per room covering its whole creative package (room + game + music + objects), the same scope-narrowing Phase 12's Process Log went through, not a separate thread per creation-kind like Phase 13's sharing/version history. Each entry optionally carries an `about` tag (`room`/`game`/`music`/`object`) instead.

- New additive Firestore collection `feedback/{feedbackId}` (multiple docs per room, `objectsCache`-shaped: `Map<id, record>` filtered by `slotKey` on read) + a `config/global` doc for the admin's online-feedback toggle (`onlineFeedbackEnabled`, off by default), loaded the same way every other cache boots.
- Endpoints: `GET`/`POST /api/feedback`, `POST /api/feedback/:id/respond`, `POST /api/feedback/:id/edit`, `POST /api/feedback/:id/archive`, `GET`/`POST /admin/settings` — all following the existing idToken + ownerUid-match pattern used by `/api/process-log`/`/api/objects/*`.
- Client: new `[F]` hotkey in `RoomScene.js` (open-only, same Process-Log-style fix baked in from the start, since it has textareas), stacked above the `[P]` hint; `admin.html` gained a plain checkbox section for the global toggle (no new tab needed for one boolean).
- **Two tiers, tagged by `source`:** `online` (any signed-in player, only while the toggle is on; `authorUid` set, `authorName` looked up server-side from `users/{uid}`, never trusted from the client) and `self-recorded` (room owner only, always available regardless of the toggle; `authorUid`/`authorName` always `null`).
- **Creator can respond** to any `online` entry (a thread of two) — **self-recorded entries can never be responded to** (there's no other party to reply to; enforced server-side, checked before auth even runs, and the client never renders the reply box for them).
- **Archive, not delete** (explicit owner decision — reversible, nothing ever lost): owner-only toggle per entry; archived entries drop out of the default view and out of every filter tab's count; a "Show archived" checkbox brings them back. `GET /api/feedback` deliberately still returns everything including archived entries — filtering is client-side only, matching this app's existing no-server-side-viewer-filtering precedent (`/api/objects`, `/api/process-log`).
- **Color-coded filter tabs** (All/Room/Game/Music/Object, each with a live count) double as the visual "about" tag on each card — `RoomScene.FEEDBACK_ABOUT_META` is the single color/label source of truth for both, so they can't drift apart.
- **Edit function**: an entry's own text/about tag can be edited by whoever's allowed to — self-recorded → room owner only; online → only the original author (**not** the room owner, unless they happen to be the same person — confirmed via testing that ownership of the room grants no special edit rights over someone else's online feedback). Blocked entirely while archived (unarchive first).
- **Real bug found by the owner during live testing, then fixed:** room owners could originally submit `source: 'online'` feedback about their own room whenever the toggle was on, in addition to self-recorded — fixed both client-side (the form simply isn't offered to owners) and server-side (403 if `uid === ownerUid`, checked before the toggle even matters — server check is the real gate, client is just UX, same principle as every other write endpoint in this file).
- No moderation queue for feedback — only in-world code submissions go through admin approval.
- Verified via curl against a live server boot for every endpoint/permission combination (self-recorded owner-only, online toggle-gated, respond online-only, edit source-dependent-author, archive owner-only-reversible), each round using a scratch room in an unused slot with all test data cleaned up afterward (`git diff` on `slots.json` empty each time). All of it then confirmed live in-browser by the owner.

---

### PHASE 15 — IN-PERSON SESSION MODE (✅ COMPLETE, verified live in-browser by the owner 2026-07-23)

Goal: admin-started, invite-only temporary world instance for a facilitated group.

- Admin panel: "Start session" — pick a roster of registered players; a new `SessionRoom` Colyseus room type spins up, invite-only via `onAuth` (verifies idToken, checks roster), one instance per session via `.filterBy(['sessionDocId'])`. Deliberately **not** a subclass of `WorldRoom` (its `onCreate` hardcodes the singleton `worldRoomInstance = this`, which must never fire for a session) — shared join/leave/movement logic lives in extracted `registerWorldMessages`/`joinWorldPlayer`/`leaveWorldPlayer` helpers instead.
- Players in a session see only each other; online feedback is implicitly live for the session's duration regardless of the global toggle — a signed-in player's uid being in the active session's roster is re-verified server-side on every `/api/feedback` POST, never trusted from the client alone.
- **Room/game/object/music content is shared, global data, not session-forked** — a `SessionRoom` and the main `WorldRoom` both read the exact same `slotAssignments` map; a session only isolates *players* from each other, never content. So a submission approved while inside a session is immediately visible to everyone everywhere, same single pending-submission queue as always, no special-casing needed.
- "End session" is a **60-second grace period**, not an abrupt cut: admin's click broadcasts a `sessionEnding {endsAt}` countdown to the session's clients (session stays fully `active` throughout — feedback bypass, roster checks, etc. keep working normally) and schedules the real finalize (`finalizeSessionEnd`: mark ended, disconnect the room, auto-archive session-tagged online feedback) 60s later. Each player gets their own countdown banner with a "Return to Main World now" button to leave early and independently. Admin also has a **"Force End Now" veto** (`POST /admin/session/end-now`) that clears the timer and finalizes immediately, whether or not the countdown was ever started — for when 60s isn't fast enough.
- **Players are pulled back to the main world regardless of what they're doing** — mid-room, mid-mini-game (`GameScene` launched on top of a paused `RoomScene`), or with an overlay open (feedback/help/object/music/etc.) — not just when they happen to walk into a portal or manually exit. `RoomScene.forceExit()` closes any open overlay (removing its DOM node, which a normal exit never bothers doing — that's lazily swept up by the *next* room's `create()` instead) and runs the room's real `exitRoom()`; `WorldScene._forceOutOfAnyRoom()` sequences `GameScene` → `RoomScene` → world in the right order. Same helper is used both when a session ends (via `room.onLeave`) and when accepting a session invite while already mid-room in the main world.
- A **portal/warp camera transition** (zoom + fade to a portal-tinted color, via `WorldScene._playPortalTransition()`) plays whenever the player's world swaps out from under them — accepting a live invite, or falling back to the main world when a session ends/is vetoed. A persistent top-left badge ("Main World" / "In-Person Session") always shows which world the player is currently in.
- Admin panel gained a **session-scoped tab** — pending submissions filtered to the active session's roster (by submitter uid; a player can only ever submit into an unclaimed slot or one they already own, per `/api/submit`'s ownership check, so "by submitter" and "by room ownership" collapse to the same thing) and a read-only feedback list scoped to the session, reusing the same approve/reject buttons as the main Pending tab. Rendering the same submission in two tabs at once (tab-panes stay in the DOM, just CSS-hidden) required namespacing every card's element ids by tab (`main-`/`session-` prefixes) to avoid `getElementById` collisions.
- `sessions/{id}` tracks roster + status; feedback entries carry `inPersonSessionId` (renamed from a dead, unused `sessionId` field that collided in name — but not in meaning — with the pre-existing Colyseus-connection `sessionId` used everywhere else in `server/index.js`).
- **Real bugs found during live verification, all fixed:** (1) `broadcastSlotsUpdated()`/`broadcastObjectsUpdated()` only ever broadcast to `worldRoomInstance`, never to any `sessionRoomInstances` — session players needed a manual refresh to see newly-approved content. (2) The client hid the online-feedback form based solely on the global toggle, ignoring session membership, even though the server-side bypass was already correct. (3) Ending a session (or the connection dropping) had no client-side `room.onLeave` handler at all — players were left stuck disconnected. (4) Once (3) was fixed, players stuck inside a room/mini-game/overlay still weren't visually pulled out until they manually exited — the underlying reconnect had happened, but nothing forced the visible scene to close (fixed via `forceExit`/`_forceOutOfAnyRoom` above). (5) The mirror-image bug in the *other* direction: accepting a session invite while mid-room deadlocked, because `_forceOutOfAnyRoom()` was called *inside* the portal transition's completion callback — but `WorldScene` is asleep whenever a room is open, so its camera fade can never actually complete (no update loop stepping) without something else waking it first. Fixed by calling `_forceOutOfAnyRoom()` *before* starting the transition, not after.

---

### PHASE 16 — PROFILE PAGE (✅ COMPLETE, verified live in-browser by the owner 2026-07-24)

Goal: a page showing one player's character, creations, Creative Process Logs, and feedback received — visible to all players, and now the default landing spot after login rather than a side destination.

**Build status:** fully complete and closed out. All pieces below are implemented, the client/server build clean (`vite build`, `node --check`), and every flow has been verified live in-browser by the owner: the landing flow (Login/CharacterScene → ProfileScene → Enter World), the in-world "My Profile" HUD button's pause/launch round-trip (Colyseus connection preserved, no visible reconnect), viewing another player via sprite/nametag click and via the "Players Online" sidebar, the sidebar's in-person-session tagging, and the admin `profileVisible` hide/unhide toggle. Two real UI bugs were found and fixed while iterating on the layout live: (1) the original ground-"glow" behind the character was two overlapping flat Phaser circles, which reads as a visible ring/bullseye rather than a soft light (Phaser's basic shapes have hard edges, no blur) — replaced with a single flat contact-shadow ellipse at the character's feet; (2) the character preview sat too far left relative to the newly-right-docked info panel — `PREVIEW_X`/`PREVIEW_Y` retuned (210→280, 370→380) to better center it in the visible canvas area. Committed as `d9671b7` ("Implement Phase 16: Profile Page"), pushed to `main`.

**Layout note (2026-07-24):** `ProfileScene`'s DOM panel was redesigned from an always-visible stacked-sections left column into a mobile-RPG-style character-profile layout the owner referenced (large character on the left standing in a ground shadow, a translucent panel docked to the right edge with tabs and clean label:value rows, one prominent action button sticky at the panel's bottom) — same structural language, not the reference's art style (our characters stay flat shape-recipes). Tabs: Creations / Process Log / Feedback, swapped instead of scrolled through. Both Creations and Process Log already handled multi-room players correctly by construction (both are arrays keyed by room, logs get a room-name header once there's more than one) — the one real gap found was Feedback not showing *which* room an entry was about when a player owns more than one room; fixed by appending a `· Room Name` suffix to each feedback card, shown only when `rooms.length > 1` so it stays quiet in the common single-room case.

**Architecture note (supersedes the original "outside the Phaser canvas, a normal web route" framing):** this app has no client router — LoginScene/CharacterScene/WorldScene/RoomScene are all Phaser scenes, some using a DOM-overlay-over-canvas hybrid (LoginScene's sign-in card, CharacterScene's live character preview + form). Profile Page follows that same established pattern as a new **`ProfileScene`**, not a separate static page, so it can reuse `CharacterRenderer` directly and sit inline in the existing scene-transition flow.

- **Character skin, alive:** `ProfileScene` renders the player's saved `characterConfig` via the same `CharacterRenderer.createCharacter`/`updateCharacter` used by CharacterScene/WorldScene/RoomScene, running the shared idle-bob loop continuously (no walk/flip needed here — it's a static display, not a controllable character).
- **Default landing page:** `LoginScene` currently routes straight to `WorldScene` (returning players) or `CharacterScene` (new players, no `characterConfig` yet). That now becomes: new players still go `LoginScene → CharacterScene` first (a profile needs a character to show), then everyone — new and returning — lands on `ProfileScene` before the world. `ProfileScene` gets an **"Enter World"** button that starts `WorldScene`.
- **Return button:** `WorldScene` gained a "My Profile" HUD button that pauses `WorldScene` (never stops it) and launches `ProfileScene` on top in self mode — same `scene.pause`/`scene.launch` technique already used for `GameScene` on top of a paused `RoomScene` (Phase 15), so the live Colyseus connection is preserved rather than dropped and rejoined. "Back" resumes `WorldScene` instead of a fresh join.
- **Shared route, self vs. viewing another player:** `ProfileScene.init()` takes an optional `uid`.
  - No `uid` (or own `uid`) → **self mode**: own creations/processLog/feedback, "Enter World" button, editable where the underlying data already supports owner-only edits (e.g. Process Log).
  - Foreign `uid` → **viewing mode**: read-only, "Back" button returns to wherever the viewer came from instead of "Enter World".
- **Navigating to another player's profile (decided 2026-07-24) — two entry points:**
  1. **Click their sprite/nametag** in `WorldScene` (or any shared room) — only reaches players physically co-present in the same Colyseus room instance as the viewer, same as today's presence model.
  2. **"Players Online" sidebar** in `WorldScene` — a roster of *every* currently-connected player app-wide, not just those in the viewer's own room instance, each entry clickable straight into `ProfileScene` viewing mode. This is the only way to reach a player who's connected but not co-present (see below), and needs a new **cross-room online roster** on the server: `WorldRoom` and `SessionRoom` instances are isolated from each other by design (Phase 15 — "players in a session see only each other"), so nothing today aggregates presence across both. Cheapest implementation: a small endpoint/broadcast built directly off the existing `worldRoomInstance`/`sessionRoomInstances` singletons (Phase 15) reading each room's `state.players`, rather than any new Firestore-backed presence store.
  - **Session tagging:** a player connected via an active `SessionRoom` is still listed in the sidebar for main-world viewers (their profile stays reachable), but tagged with a badge — e.g. "In-Person Session" — reusing the same distinction as the existing per-player top-left "Main World"/"In-Person Session" badge from Phase 15, just shown to *other* players about that player's context instead of their own.
- Reads `creations`, `processLog`, and `feedback` filtered by `uid` — same data sources as originally scoped, no new data model.
- Visible to everyone by default; `users/{uid}.profileVisible` remains an **admin-only** toggle — when off, viewing mode shows a "this profile is hidden" state for other players; never affects the owner's own self-mode view or their post-login landing.
- Built after Phases 12–14 since it's an aggregation view over data those phases produce.

---

### PHASE 17 — DEPLOYMENT (✅ fully complete and closed out 2026-07-25 — was Phase 16, was Phase 10 originally — renumbered twice)

Goal: Deploy frontend to Firebase Hosting (`yourapp.web.app`) and Colyseus to Railway.

Architecture:
- Firebase Hosting → Vite-built frontend (static)
- Railway → Colyseus Node server (persistent WebSocket)
- Firebase Auth + Firestore → already cloud-hosted

**What exploration found already satisfied this, unchanged, correcting a
few things this section originally got wrong before any code existed:**
- Service account is loaded from `FIREBASE_SERVICE_ACCOUNT_JSON`
  (`server/index.js`), not `FIREBASE_SERVICE_ACCOUNT` as originally
  written here — that's the real env var name to set on Railway.
- CORS was already wide open (`Access-Control-Allow-Origin: *`,
  `server/index.js`, added earlier for Codespaces' own cross-origin
  ports) and needed no change — every mutating endpoint authenticates via
  a Firebase ID token carried explicitly in the request body, not an
  ambient cookie, so a permissive origin doesn't introduce CSRF exposure.
- `vite.config.js`'s dev proxy only ever applies to `vite dev`/`vite
  preview` by Vite's own design — it already has zero effect on `vite
  build`'s static output, so no change was needed there either, despite
  this section originally listing it as a "key change."
- `admin.html` is served directly by Express from disk
  (`res.sendFile`) and isn't referenced by `index.html` or bundled by
  Vite — it stays on the Railway origin forever, so none of its ~20
  relative `fetch()` calls needed touching.

**What actually needed to change (the real bulk of the work — every
player-facing scene assumed same-origin via the dev proxy):** a new
shared module, `src/engine/serverUrl.js`, exporting `apiUrl(path)` (returns
`path` unchanged when `VITE_COLYSEUS_URL` is unset — dev, zero behavior
change — otherwise prefixes it) and `wsUrl()` (same idea for the Colyseus
websocket, http→ws / https→wss). Wired into every one of the ~30
`fetch()`/dynamic-`import()` call sites across `WorldScene.js`,
`RoomScene.js` (the biggest, ~17 sites), `creationSharing.js`,
`LoginScene.js`, `CharacterScene.js`, `CharacterRenderer.js`, and
`ProfileScene.js`. One real bug caught before it shipped:
`CharacterRenderer.js` is deliberately server-safe (imported by
`server/index.js` for `sanitizeConfig`, running under plain Node), and
`import.meta.env` doesn't exist under Node at all — `serverUrl.js`
originally read `import.meta.env.VITE_COLYSEUS_URL` (only the property
access guarded, not `import.meta.env` itself), which would have thrown
and crashed the server at boot the moment `CharacterRenderer.js` was
imported. Fixed by optional-chaining `import.meta.env?.` too, confirmed
by restarting the server and watching it boot clean.
- `server/index.js` — `PORT` now reads `process.env.PORT || 2567` (Railway
  assigns its own port); boot log no longer hardcodes "localhost".
- New files: `firebase.json` (`hosting.public: "dist"`, SPA rewrite),
  `.firebaserc` (`default` project `impactground`, from Phase 8's M0
  setup), `railway.json` (`startCommand: "node server/index.js"` —
  deliberately not `npm start`, which also spins up a dev-only `vite
  dev` server that has no place in production).
- `package.json` — added `"deploy": "vite build && npx firebase-tools
  deploy --only hosting"` (`npx` avoids a committed `firebase-tools`
  dependency for one script).
- **`.env.production` was deliberately not created**, unlike this
  section's original plan — Phase 8's M0 setup already established the
  convention of storing client Firebase config as GitHub Codespaces
  secrets rather than a local `.env` file specifically so it survives
  Codespace deletion, and these are already live as process env vars in
  this Codespace with zero `.env` file present. The one new var,
  `VITE_COLYSEUS_URL`, follows the same convention (see step 3 below)
  instead of introducing a second, competing way to configure the same
  kind of value. `.env.example` (already existed from Phase 8, git-
  committed, safe — no secrets) gained a `VITE_COLYSEUS_URL=` line
  documenting it for anyone setting up outside this Codespace.

**Verification done in this session:** `node --check server/index.js`;
`vite build` with `VITE_COLYSEUS_URL` unset succeeds and produces the
same `dist/` shape as before (proves `apiUrl`/`wsUrl` are true no-ops
when unset); restarted both the Colyseus server and Vite dev server and
confirmed clean boot with no errors, and confirmed via `curl` that
`import.meta.env` in dev has no `VITE_COLYSEUS_URL` key (as expected,
since it isn't set anywhere yet). **Live in-browser golden-path
click-through (login with a second/fresh Google account → CharacterScene
→ ProfileScene → WorldScene → enter a room → submit → admin approve) was
completed and verified by the owner (2026-07-25)** — no regressions from
the ~30 mechanically-edited call sites.

**Manual deploy steps completed (2026-07-25):** Railway project created
from the GitHub repo, `FIREBASE_SERVICE_ACCOUNT_JSON` added as a Railway
variable, public domain generated
(`world-of-codes-production.up.railway.app`), `VITE_COLYSEUS_URL` added
as a new GitHub Codespaces secret and picked up after a Codespace
restart, `npx firebase-tools login` completed, `npm run deploy` run
successfully — live at `impactground.web.app`.

**Full end-to-end production verification: ✅ done, live-verified by the
owner (2026-07-25).** A real room-submission click-through against the
deployed Railway backend surfaced one real bug: `checkSyntax()`
(`server/index.js`) used `execSync('node --check ...')`, which resolves
`node` via `$PATH` in a spawned `/bin/sh` — Railway's Nixpacks container
runs the app by invoking node's binary path directly and doesn't expose
that path to subshells, so every submission failed server-side with
`/bin/sh: 1: node: not found` despite the app itself running fine. Fixed
by switching to `execFileSync(process.execPath, ['--check', tmp])`,
which invokes the exact running Node binary directly with no shell/PATH
involved. Committed as `e982b28`, redeployed, re-verified working by the
owner.

**Additional polish done in the same session, beyond Phase 17's original
deployment scope:** browser-tab title renamed "World of Codes" →
"ImpactGround" across `index.html`/`LoginScene.js`/`admin.html`
(`3c04f62`); full visual re-theme from the dark-navy palette to a sunny
"Risa" pastel palette (`#FFD84D`/`#FF7A59`/`#2EC4B6`/`#F7F7FF`/`#2D3047`)
across all DOM-overlay windows — Lilita One for the login wordmark,
Fredoka for panel headings, Nunito for body text, Space Mono for code
previews — Phaser canvas/game-world rendering deliberately left
untouched (`dc31fb6`); and a full-viewport canvas fix — `Phaser.Scale.
ENVELOP` first (removed letterbox bars but over-zoomed/blurred the view,
`be42114`), then superseded by `Phaser.Scale.RESIZE` (`7d6e73e`), which
renders the canvas at the browser's actual pixel resolution so the
town-square/room camera shows a wider field of view at native (unblurred)
scale — with `GameScene`'s own camera explicitly pinned to a centered,
fixed 800x600 viewport since student-submitted mini-games are authored
assuming that exact literal screen-space coordinate system and have no
scrolling camera of their own (unlike rooms/the town square, which are
world-space + camera-follow and were unaffected).

**This was the last phase in the Phases 1–17 baseline draft — now fully
complete. Only the Deferred Follow-Ups sweep (below) remains.**

**Persistent storage on Railway (2026-12-03):** Railway rebuilds the
container from git on every deploy, so creations approved on prod since the
last git sync were wiped (incident 2026-11-26, restored in `5757966`). Fix:
a Railway volume (`world-of-codes-volume`, mount path `/data`). When
`RAILWAY_VOLUME_MOUNT_PATH` (or `PERSIST_DIR`) is set, the server reads and
writes `/data/rooms`, `/data/objects` and `/data/data/slots.json` instead of
the git paths; on boot it copies in any git file the volume lacks (never
overwrites). Consequence: git is no longer the full record of approved
work — the volume is (Firestore `creationMeta` still holds every version's
code as a backup), and editing a room file in git won't change a copy
already on the volume. Local dev without the env var is unchanged.

---

### Admin panel redesign (threaded through Phases 9–16, not a separate phase)

By Phase 15 the admin panel needs, beyond what exists today:
- Kind-agnostic pending queue, decorative objects excluded entirely, interactive objects shown as small isolated items (Phase 9, Phase 11)
- Global online-feedback toggle (Phase 14)
- Session start/end + roster picker (Phase 15)
- Per-user profile-visibility toggle (Phase 16)

Worth doing as one redesign pass once Phase 9's generic submission system lands, rather than incrementally bolting UI onto the current two-tab (Rooms/Games) layout.

---

## Deferred Follow-Ups (revisit once the baseline draft — Phases 1–17 — is complete)

A running list of things intentionally left narrower than they could be, or
left unverified, so they can all be triaged in one pass later instead of
getting lost across individual phase sections. Owner's stated intent: finish
a full baseline draft first, then sweep this list at the end.

**Not yet built (scope deferred):**
- Editing/resubmitting an interactive object's code — currently create-only (Phase 11)
- Drag-move for interactive objects — needs a new `onMove(scene, ctx, x, y)`-style contract hook, since unlike decorative objects there's no single engine-owned `Container` to grab (Phase 11)
- `linkedArtifacts` support on interactive objects — decorative-only today; an object's own `onInteract` can already `window.open()` a link itself if the author wants that (Phase 11)
- Interactive-object code sharing/remix (Phase 13) — would need (1) an edit/reopen flow for interactive objects (same gap as above, since sharing requires something to toggle after approval) and (2) an identifying label for an object, since objects have no `name` field today the way rooms do (the remix picker currently falls back to a version's description or "object by &lt;displayName&gt;")

**Resolved (2026-07-25):**
- Game and music sharing/remix (Phase 13) — live-verified in-browser by the owner: share checkbox, the "based on" remix dropdown picking up the shared creation, and a full remix+submit round-trip, for both game and music (room sharing was already verified in Phase 13 itself). One real bug found and fixed during this pass: `GET /api/creation-meta` synthesizes a `creationKey` for a slot that's never been approved yet (so the "based on" dropdown/version picker have something to key off), but the share checkbox's live-toggle handler treated any truthy key as ready-to-share and called `POST /api/creation-meta/share`, which correctly 404s ("No approved creation found for that key yet") since nothing exists server-side to toggle — surfaced as a confusing raw 404 message instead of blocking the checkbox outright. Fixed by changing the design rather than just hiding the error: the checkbox can now be checked *before* approval too, recorded as `shareOnApproval` in `readSharingFields()`'s return (`src/engine/creationSharing.js`), carried through `/api/submit`'s existing `meta` field, and applied once in `/admin/approve` (`server/index.js`) only on a creationKey's first-ever approval (`existingMeta` null) — later resubmissions don't reapply it, since the standalone share toggle is the sole source of truth for `shared` once something has been approved at least once. `wireShareCheckbox()` now takes the full creationMeta object (not just the key) so it can tell "never approved" (`versions.length === 0`, show "Will share automatically once this is approved") from "already approved" (live-toggle as before).

---

## General Rules (apply to all phases)

- Never block on missing art — use colored rectangles and text for everything visual
- Each file does one job — no mixing concerns
- Short comment at top of every file explaining what it does
- Adding a player room = 2 file changes only: drop file in `src/rooms/`, add one line to `WorldScene.js`
- Room files must be fully self-contained — interact with engine only through the `scene` object
- Hooks (name, onLoad, onCreate, onUpdate, onExit) are THE CONTRACT — never rename or remove them
- Rooms must fail safely — try/catch all hook calls, show friendly error, return to WorldScene
- Asset keys must be namespaced by room name (e.g. `myroom_floor` not `floor`) to avoid cache conflicts
