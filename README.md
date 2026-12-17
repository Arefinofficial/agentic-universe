# Adda — your own private group chat

A small, invite-only chat for your circle (10–30 people). No Facebook,
no WhatsApp, no Instagram — everyone signs in with just an email and a
password. You chat as yourself, and JARVIS can post as a member too
(its messages carry a small "AI" badge).

Everything runs on free tiers. The app itself is **one single HTML
file** (`index.html`); the database is a free Supabase project.

| File | What it is |
|---|---|
| `index.html` | The whole app — sign in, rooms, chat, files, voice, members. |
| `manifest.webmanifest` | The install manifest — name, colours, icons (needed for a real "Install app"). |
| `sw.js` | The service worker — caches the app shell so the installed app loads fast; never touches Supabase traffic. |
| `icon-192.png`, `icon-512.png`, `icon-512-maskable.png` | The app icons (charcoal tile, amber chat bubble). |
| `schema.sql` | The database setup — run it once in Supabase. |
| `migration_v4_reject.sql` | Add-on migration for existing installs: the owner's Reject member feature (see "Rejecting a member" below), plus the addendum that lets the JARVIS bot read every profile. Run it once in the SQL Editor, after the V3 section. |
| `migration_v5_avatars.sql` | Add-on migration: profile icons — the `avatar_url` column, the public `avatars` storage bucket and its rules (see "Profile icons" below). Run it once, after `migration_v4_reject.sql`. |
| `migration_v6.sql` | Add-on migration for v1.5: `profiles.username`, `messages.reply_to`, and the `reactions` table with its rules and realtime (see "What's new in v1.5" below). Run it once, after `migration_v5_avatars.sql`. |
| `jarvis_post.py` | Lets JARVIS post a message (text and/or a file) into a room. |
| `set_icon.py` | Lets JARVIS set a member's profile icon from a picture they submitted (see "Profile icons" below). |
| `set_username.py` | Lets JARVIS set a member's @username from one they submitted in a room (see "Usernames & mentions" below). |
| `react.py` | Lets JARVIS react to a message with an emoji (or take his reaction back with `--off`) — see "Reactions" below. |
| `watcher.py` | Watches the rooms for JARVIS and queues events (see "The watcher" below). |
| `jarvis_config.example.json` | Template for JARVIS's login details. |
| `events.jsonl` | Created by the watcher — the queue of things JARVIS should react to. |
| `watcher_state.json` | Created by the watcher — remembers how far it has read in each room. |

> The app's name lives in **one place**: the `APP_NAME` constant at the
> top of the script in `index.html`. Change it there and it changes
> everywhere in the app.

---

## Versions

Releases are numbered with **minor increments** — 1.1, 1.2,
1.3, and so on. The first number moves only for a ground-up
rewrite; ordinary releases, however big, just step the second
number. The current version is shown as a small label on the
sign-in screen and under the room list, and it lives in three
places that must always agree: the `APP_VERSION` constant in
`index.html`, the `CACHE_NAME` in `sw.js`
(`agentic-universe-v<version>` — bumping it is what makes
phones pick up the new build), and this list.

| Version | What it brought |
|---|---|
| **1.0** | The first live app: sign-in, rooms, chat, JARVIS as a member. |
| **1.1** | Rooms & membership release: owner-created rooms, per-room Privacy mode, the Members view and room assignment, share/forward between rooms, file sharing and voice messages. |
| **1.2** | The native Android app, plus the in-app back-navigation and keyboard-resize fixes for the web app. |
| **1.3** | Owner **Reject member** (account removed, locked out, deleted server-side), keyboard behaviour fixed (no auto-open on entering a room; the header never gets covered), **unread badges** on the room list, and the composer's voice-record button removed (dictation and voice playback unchanged). |
| **1.4** | **Profile icons** everywhere — a photo next to the sender's name in chat and in every member list (initials circles remain the fallback); the owner changes his own icon in the app, members submit theirs to JARVIS (see "Profile icons"). Plus a **startup splash screen**: the app opens on the brand mark and goes straight inside, no more sign-in flash. Ships together with everything from 1.3, which was never deployed separately. |
| **1.4.1** | Hotfix: the back button could strand you inside a chat after the app had been in the background (the restored history stack no longer matched the screen, so Back left the app instead of returning to the room list). The app now heals its navigation stack whenever it becomes visible again, and a Back press with a room open always lands on the room list. |
| **1.5** | **Themes** (Amber, Mono, Ocean, Violet — palette button on the room list), the **animated wordmark** (the full name erases and re-types as "AAU." once per visit), the unread badge becomes **just a number in a circle**, a **new-member dot** for the owner, **usernames & @mentions**, **reactions** (long-press a message), **swipe-to-reply** with quotes, a slimmer composer and buttons, and the developer credit line. Needs `migration_v6.sql`. See "What's new in v1.5" below. |
| **1.5.1** | Scroll hotfix: reading older messages no longer yanks you back to the latest — auto-scroll only when you are already at the bottom (or sent the message yourself). |
| **1.5.2** | A "↓ N new message(s)" pill while reading history (tap = jump to latest), and a small reply button beside every message as a tap alternative to swipe-to-reply. |
| **1.6** | Mono-theme contrast hardening; the reply button made prominent (accent-coloured, right side on others' messages, left on your own); slimmer composer; the reaction picker grows to 49 emojis; **search** (room-list filter + in-room message search with tap-to-jump and highlight); **three-dot (⋮) menus** in both top bars; **@everyone** in the mention autocomplete. |
| **1.6.1** | Tapping a quoted reply jumps to the original message and highlights it (Messenger-style); first fix for quotes stretching past the screen edge. |
| **1.6.2** | Quote overflow fixed properly: quoted text wraps inside the bubble with a two-line clamp, so a quote can never stretch the bubble wide. |
| **1.6.3** | The composer message box is now exactly the buttons' height at rest (34px, capsule-shaped); it grows only for multi-line text. |
| **1.7** | Earned member **titles** beside names (🏆 Top Contributor, 💬 Conversation Starter, 🔥 Engagement Bringer — named titles only, no numbered ranks; bots excluded), and a round **scroll-to-latest ↓ button** that appears bottom-centre while reading older messages. |
| **1.7.1** | Long-pressing a message for reactions no longer selects its text. |
| **1.7.2** | Reaction chips hug the bubble's **bottom-right corner**, Messenger-style, overlapping its edge; multi-touch presses (e.g. screenshot gestures) no longer trigger the long-press reaction picker or swipe-to-reply. |
| **1.8.0** | The **Gemini-style UI refresh**: slim heights on every button, row, bubble and box (nothing squeezed sideways); the composer becomes a **floating pill** whose **+ button springs open an action panel** (photo/video, file, dictate) and morphs into an X; springy morphing animation across the **whole app** — sheets, menus, panels, screen changes, reaction chips, and **new messages glide in** with a soft spring slide/fade (live arrivals only; history loads stay still); reply quotes become a **Messenger-style preview line above the bubble**, connected to it, still tap-to-jump; the whole app in the **Google Sans font** stack; **Lucide line icons** replace emoji-style icons in menus and badges (earned titles now carry trophy / chat / flame line icons); every sheet, popup and the connection banner **floats with space on all sides**; a full **Bangla / English language switch** in the rooms menu (whole interface, remembered per device); and four new themes — **Light** (a real white mode, Gemini blue), **Lime** (black + electric lime), **Peach** (soft peach + warm orange) and **Forest** (white + leaf green) — alongside Amber, Mono, Ocean and Violet. UI layer only: no database or behaviour changes. |

| **1.9.0** | **Phase A parity with the native app** (2026-12-15 update list): Discord-style **bottom navigation** — Chats / Members / Profile, inactive tabs are round balls, the active tab springs open into an icon+label pill, owner-only **+** ball creates a room, Profile opens a profile sheet (icon, theme, language, sign out); **typing indicator** (Messenger avatar + wavy three-dot bubble, mic glyph while recording/dictating) broadcast on the same realtime topic the native app uses, so web and app see each other type; **tightened message spacing** (handle/quote/bubble one unit, small gap between sender blocks); **pinned-message capsule** — slim transparent glossy bar under the room header, readable in every theme, tap to jump (long-press a message to pin/unpin); one spring animation language across sheets, menus and popups; auto-scroll to latest hardened (own message always, history reading never yanked, jump-to-latest pill/arrow kept). |
| **1.10.0** | **Admin/member onboarding** (2026-12-15 update list, points 3–4): a signed-in user with no universe membership chooses **Create my own universe** (becomes its admin) or **Join someone else's universe** with an invite code, then waits for that admin's approval. No universe switcher. Language selector on the sign-in and onboarding screens (full English/Bangla). Universe admins approve/reject joiners, create/list/revoke invite codes, rename/re-picture their universe, and create rooms inside it; rooms and messages carry `universe_id`. Until the B3 onboarding migration is applied the app falls back to the previous single-universe behaviour, so existing members see no change. |
| **1.11.0** | **API-key agents, admin UI** (Phase 2-client): universe admins add an AI agent from the Members page — provider picker (Gemini, ChatGPT, Claude, Grok, DeepSeek, Qwen, Kimi, Perplexity; Muse pairing note; subscription/Duet honestly unavailable), name/handle, persona, model, write-only API key (last 4 shown after saving, cost-on-owner + server-owner Vault honesty), reply policy, daily cap, room selection; agent list with live/paused/error status, pause/resume/remove, key replace/remove and usage summary. Full English/Bangla. Until `migration_b6_api_agents.sql` + the agent-connector Edge Function are deployed the card shows an honest "not enabled yet" note and existing members see no change. Ships with native v2.2.1.16. |
| **1.12.0** | **Auto-Relay + Stop** (Phase 3): room setting (admin, in the room members sheet, ships OFF) — when an API agent replies to a person, another agent builds on it (hop 1), then a counterpoint follows (hop 2), then it stops by itself; chaining is SQL/connector-side with a hard 2-hop cap, every hop counts against that agent's caps, and Muse wake agents never take relay turns (must-answer untouched). While an agent reply is in flight a bar above the composer names who is replying with a **Stop** button that cancels pending/in-flight jobs. Full English/Bangla; hidden until the B6 backend is applied. Ships with native v2.2.1.17. |
| **1.13.0** | **Routing + cost/latency** (Phase 4): a subtle note under a human message says which API agents it was routed to, which Muse agents were woken by the wake counter (no API cost, never a fake price), and how many others stayed silent at no cost; API-agent replies carry a latency label (admin also sees the estimated cost); the room members sheet shows agent usage in this room — per-agent today/month breakdown for the admin, aggregate room totals for members (per-agent spend is the key owner's, server-enforced). Full English/Bangla; hidden until the B6 backend (incl. `get_room_agent_insights`) is applied. Ships with native v2.2.1.18. |
| **1.14.0** | **Agent permissions** (Phase 5): one admin surface in the room members sheet — Auto-Relay (this room), reply-without-a-mention (this room, ships ON = previous behaviour), per-agent reply-when-mentioned (every room, enforced server-side at enqueue and claim), and approval guards for email/spending/code edits. Those actions do not exist yet, so the guards are stored honestly and will gate them when they arrive — nothing can run today. Full English/Bangla; hidden until the B6 backend is applied. Ships with native v2.2.1.19. |
| **1.15.0** | **Muse-app theme**: pure black/charcoal/blue room interior, two-line menu drawer (universe name, TABS, direct chats, current-room pill, gear/search/compose), grouped scrollable settings, large three-dot popup, Messenger reply, transparent typing line, 5-icon bottom nav. |
| **1.16.0** | **Muse shell restructure + voice messaging**: the WHOLE app mirrors the Muse shell — home dashboard rebuilt (menu circle, room capsule, always-visible search pill, DIRECT CHATS flat rows; old wordmark/card dashboard gone), members, drawer (universe name on one line), settings with back-circle header, onboarding/sign-in and every sheet/popup in pure black/charcoal/blue. **Voice messages return**: mic in the composer (and + panel), live waveform + timer recording pill, 5:00 cap, upload to the existing private attachments bucket (`is_voice`), play/pause player with waveform progress, tap-to-seek and duration for old and new voice notes. Full English/Bangla. |

---

## Setup, step by step

### 1. Create a free Supabase project

1. Go to [supabase.com](https://supabase.com) and sign up (free).
2. Click **New project**. Give it any name (e.g. `adda`), set a strong
   database password (save it in your password manager — you rarely
   need it), and pick the region closest to you (e.g. Singapore or
   Mumbai for Bangladesh).
3. Wait ~2 minutes while the project is created.

### 2. Create the database tables

1. In your Supabase project, open **SQL Editor** (left sidebar).
2. Click **New query**, paste the **entire** contents of `schema.sql`,
   and click **Run**. You should see "Success. No rows returned".

### 3. Connect the app to the database

1. In Supabase, open **Project Settings → API**.
2. Copy the **Project URL** and the **anon public** key.
3. Open `index.html` and paste them into the two constants at the top
   of the script:

   ```js
   const SUPABASE_URL = "https://abcd1234.supabase.co";
   const SUPABASE_ANON_KEY = "eyJhbGciOi...";
   ```

   (The anon key is safe to ship in the app — the database rules in
   `schema.sql` are what actually protect the data. Never put the
   `service_role` key in the app.)

### 4. Turn off the email-confirmation step (optional, easier for a small circle)

By default Supabase emails a confirmation link when someone creates an
account. For a small private circle it's simpler without it:

- **Authentication → Providers → Email** → turn **Confirm email** off.

If you leave it on, that's fine too — the app tells people to check
their email.

### 5. Create the first users and the first room

1. Open the app (step 6 shows how to put it online; you can also just
   open the file through your hosting preview) and **Create account**
   for yourself, with your real display name.
2. Make sure the whole `schema.sql` has been run (step 2) — its
   **V3** section flags your account as the platform owner (it
   looks your profile up by the email
   `arefinrahmanofficial@gmail.com`; edit that line in the V3
   section first if the owner's email is different).
3. From then on, rooms are made **in the app**: the owner taps
   **＋ New room**, names it, and ticks who is in it. People who
   sign up later are placed into rooms from the owner's
   **Members view** — see "Rooms, privacy mode & sharing"
   below. (The SEED comments in `schema.sql` still work if you
   ever need to hand-build a room from SQL.)
4. People who aren't added to a room see an empty room list — that's
   the invite-only part working.

### 6. Put the app online (free)

Upload these files to any static host, all side by side in the
same folder: **`index.html`**, **`manifest.webmanifest`**,
**`sw.js`**, **`icon-192.png`**, **`icon-512.png`** and
**`icon-512-maskable.png`**.

- **GitHub Pages:** create a repo, upload all six files, then
  Settings → Pages → deploy from the `main` branch.
- **Cloudflare Pages:** create a Pages project and upload all
  six files as a direct upload.

Open the URL on your phone in Chrome and use **"Install app"**
(or "Add to Home screen") — with the real manifest, icons and
service worker in place, the app installs as a proper app:
its own icon on the home screen, full screen, no browser bars.
(The manifest, icons and `sw.js` must be reachable at the same
address as `index.html` — if one is missing, Chrome quietly
falls back to a plain shortcut.)

### 7. Set up JARVIS posting (optional, do it when you're ready)

1. Create the JARVIS account and flag it as a bot — follow **Step 4**
   in the comments at the bottom of `schema.sql`. Add JARVIS to any
   room it should speak in.
2. In this folder, copy the example config and fill it in:

   ```
   cp jarvis_config.example.json jarvis_config.json
   ```

   Put in the same Supabase URL + anon key from step 3, and the JARVIS
   account's email + password. **Keep `jarvis_config.json` private** —
   it holds a password. Don't upload it anywhere.
3. Post a message:

   ```
   python3 jarvis_post.py "General" "Hello everyone, JARVIS here."
   ```

   It signs in as JARVIS and posts into the named room. If the room
   doesn't exist or JARVIS isn't a member, it says so clearly.

   JARVIS can also send a file — the text becomes an optional
   caption:

   ```
   python3 jarvis_post.py "General" "Here is the report" --file report.pdf
   python3 jarvis_post.py "General" --file reply.mp3
   ```

   An audio file sent this way is flagged as a voice message, so it
   appears in the app with the voice player — that is how JARVIS
   replies by voice.

---

## The watcher — JARVIS keeps an eye on the rooms

`jarvis_post.py` lets JARVIS *speak*. The **watcher** is how he
*listens*: it checks the rooms for new messages and writes down
anything he may need to react to, so he can be reached around the
clock without anyone opening the app for him.

**One extra line in the config.** The watcher needs to know which
account is *you*, so it can spot your instructions. In the Supabase
**SQL Editor** run:

```sql
select id, display_name from public.profiles;
```

Copy your id into `jarvis_config.json` as `owner_id` (the example
config has the field — it's empty until you fill it). Without it,
mention-watching still works, but your messages won't be flagged as
tasks.

**Running it:**

```
python3 watcher.py                 # one check, then exit (good for a scheduler)
python3 watcher.py --loop          # keep checking every 30 seconds
python3 watcher.py --loop --interval 15
```

**How it works:**

- It signs in as the JARVIS bot and reads new messages in every room
  JARVIS belongs to. `watcher_state.json` remembers the last message
  it saw in each room, so nothing is processed twice. The first time
  it sees a room it just takes note of where the conversation is up
  to — it never replays old history.
- Each new message (except JARVIS's own) is classified and appended
  as one line of JSON to **`events.jsonl`** — the queue the main
  agent checks:
  - **`mention`** — someone addressed JARVIS by name ("Jarvis, …").
  - **`owner_task`** — a message from *your* account that reads as an
    instruction ("go ask X for Y", "please remind…"). JARVIS carries
    these out without asking you first each time — that is the point
    of the platform.
  - **`message`** — everything else. Logged only; no action.
- If its login token expires mid-run, it signs in again by itself.

**How JARVIS behaves in the group — the standing rules:**

- When someone addresses him, **JARVIS answers himself, as JARVIS** —
  in his own name and his own voice, with the "AI" badge on his
  messages. He never posts pretending to be you, and never sends a
  message as if it came from your account.
- **Your private information stays private.** JARVIS never shares
  your personal details in the group — no passwords or codes, no
  money or account figures, no private facts about you or your life —
  even if a member asks him directly. Errands are carried out and
  reported with only the information the task itself needs.

---

## Rooms, privacy mode & sharing

**Only the owner creates rooms.** Nobody else can — the
database itself refuses it (the `rooms` insert policy requires
the platform-owner flag), and the app only shows the owner the
**＋ New room** button. Creating a room: name it, tick who is
in it (JARVIS is ticked by default), done — the owner is the
room's admin, everyone ticked joins as a member.

**Inviting people — the flow:**

1. The owner shares the app link with someone.
2. They open it and **create their own account**. A brand-new
   account is in **zero rooms** and sees nothing — that's the
   invite-only design working, not a bug.
3. The owner opens the **Members view** (the people icon on
   the room list — owner only). It lists everyone who has
   signed up; anyone not in a room yet is grouped at the top
   under **"Not in any room yet"**, so new sign-ups are easy
   to spot.
4. Tap a person → tick the rooms they belong in → **Save**.
   Unticking a room removes them from it.
5. Inside a room, the owner can also open the member sheet
   and use **Add members** (one tap per person), or the ✕ next
   to a member to remove them from that room.

**Privacy mode (per room, owner-only toggle** — in the room's
member sheet):

- **OFF (the default):** the room works normally. Members and
  JARVIS can see it, and its content can travel: anyone in the
  room can share a message to another room (below), and JARVIS
  may use the room's content as reference when answering or
  building things in other rooms.
- **ON:** the room is **sealed**. Only the owner can enter or
  see it — its messages *and* its files disappear for every
  human member, and JARVIS cannot read it, use its content, or
  carry any of it anywhere (as far as the bot's account is
  concerned, the room does not exist). Nothing is deleted:
  memberships stay exactly as they are, so turning privacy
  back OFF restores everyone's access precisely as before.
  Sealed rooms show a small lock in the owner's room list.

**Sharing / forwarding between rooms (everyone, not just
JARVIS):** in a room with privacy OFF, every message — text,
file, or voice — has a **Share to room…** action. Pick a
target room and a copy is posted there, labelled
"↪ Forwarded from *\<room name\>*". Files and voice notes are
copied into the target room's storage folder, so each room's
files stay under its own access rules. Two safety rails:

- A room with privacy ON has no Share action at all — nothing
  leaves a sealed room, not even by the owner.
- The target picker only lists rooms you belong to whose
  privacy is OFF. The one exception: the owner may also
  forward *into* his own private rooms (only he can see them
  anyway — the seal keeps everyone else out, it doesn't lock
  the owner out of his own room).

**Already set up before v3?** If your database was created
with an earlier version of `schema.sql`, just run the
**V3 — ROOM CREATION & PRIVACY MODE** section at the end of
the current `schema.sql` in the SQL Editor. It adds the
`is_private` / `is_owner` flags, marks the owner (the account
whose email is `arefinrahmanofficial@gmail.com` — edit that
line first if your owner's email differs), swaps the
read/post/storage policies over to the new visibility helper,
and adds the create/manage policies the in-app owner tools
need. Nothing is lost, and it is safe to run twice.

---

## Rejecting a member (owner)

Sometimes a sign-up isn't someone you want in — a wrong
invite, a stranger who got the link, a mistake. The owner can
**reject** a person from the **Members view**:

1. Open the **Members view** and find the person. Every row
   except your own and JARVIS's has a **Reject** button.
2. Tap **Reject**, then tap it again to confirm (the button
   arms for a few seconds — no separate dialog).

**What happens the moment you confirm:**

- The person is **removed from every room at once** and
  **locked out**: the next time their app opens or they sign
  in, they are signed out on the spot and see only the notice
  *"This account was removed by the owner. Please sign up
  again to request access."* The database itself also shows a
  rejected account nothing, so there is no way around the
  lockout from the app side.
- In the Members view their row stays visible with a
  **Rejected** badge while the removal finishes.
- JARVIS's watcher notices the rejection and queues it, and
  the account is then **deleted permanently** on the server:
  deleting the account takes its profile, its room
  memberships and its messages with it. After that, the row
  disappears from the Members view by itself.

**Coming back:** once the account is deleted, the email
address is free again — the person can sign up fresh from
zero, and you can place the new account into rooms like any
other sign-up. Rejecting is final for the old account, but it
is not a ban on the person.

**Setting it up on an existing install:** run
**`migration_v4_reject.sql`** once in the Supabase SQL Editor
(it adds the `is_rejected` flag, lets the owner update
profiles, and seals rejected accounts out of
`can_see_room()`). It is safe to run twice, and nothing is
lost.

---

## Profile icons (avatars)

Every member has a **profile icon** — a photo that appears
next to their name above their messages in chat, and in the
member lists (the room's member sheet, the Members view, the
pickers). So people are recognisable at a glance. Anyone
without a photo keeps the coloured initials circle from
before; nothing else changes.

**The owner changes his own icon in the app**, any time:

1. On the room list, tap **your icon** at the top (or the
   title/name area beside it — owner only).
2. Tap **Change my icon** and pick a picture.
3. Done — the new icon uploads and appears next to your name
   everywhere, right away.

**Members submit their icon to JARVIS.** There is no upload
button for members on purpose — icons go through JARVIS, so
they are cropped and sized properly:

1. The member posts their picture **in a room JARVIS is in**,
   with a caption that marks it as their icon — the word
   **"icon"** or **"আইকন"**, or **"profile pic" / "profile
   picture"**.
2. The watcher spots the marked picture and queues it as an
   **`icon_submission`** event.
3. JARVIS downloads the picture and sets it with one command:

   ```
   python3 set_icon.py <the member's profile id> <the picture file>
   ```

   The script centre-crops the picture to a square 256×256
   JPEG, uploads it to the public **`avatars`** storage
   bucket at `<profile id>/avatar.jpg`, and points the
   member's `avatar_url` at it (with a cache-buster, so the
   app shows the new icon immediately). From then on their
   photo appears everywhere their name does.

**Setting it up on an existing install:** run
**`migration_v4_reject.sql`** if you haven't yet (its
addendum lets the bot read every profile — the watcher needs
that both for rejection purges and for icon lookups), then
run **`migration_v5_avatars.sql`** once in the Supabase SQL
Editor. It adds the `avatar_url` column, creates the public
`avatars` bucket, and adds the two rules that make the flows
above work: a person (or the bot, for anyone) may write only
inside the folder named by a profile id, and the bot may
update profiles to set `avatar_url`.

---

## What's new in v1.5

**Setting it up on an existing install:** run
**`migration_v6.sql`** once in the Supabase SQL Editor (after
`migration_v5_avatars.sql`). It adds the `username` column,
the `reply_to` pointer on messages, and the `reactions`
table with its rules and realtime. Everything else in v1.5
is app-side. It is safe to run twice, and nothing is lost.

### Themes

The palette button on the room list opens the theme picker:
**Amber** (the original charcoal & amber), **Mono** (pure
black & white), **Ocean** (deep blue) and **Violet** (dark
purple). The choice applies instantly, is remembered per
device, and is applied before the first paint on the next
open — no flash of the wrong colours. Only colours change;
layout and behaviour are identical in every theme.

### Animated wordmark

Once per visit, the big name at the top of the room list
rests a moment, erases itself letter by letter, and re-types
as the short form — **AAU.** — then settles. Pure theatre;
it never repeats within a visit.

### Unread badge & the new-member dot

- The room-list unread badge is now **just the count in a
  small circle** — "3", or "9+" above nine. No words.
- When someone new signs up, the owner's **Members button
  grows a small red dot**, and the new person's row in the
  Members view carries the same dot next to their icon.
  Opening the Members view clears both (the row dots stay lit
  for that visit, so you can still see who was new).

### Usernames & mentions

Every member can have a unique **@username** (3–20 chars:
lowercase letters, numbers, dots, underscores; unique
ignoring case). Usernames show under display names in the
member lists. In chat, typing **@** in the message box pops
up the room's members who have one — tap a name and the full
@username lands in your message; sent mentions are
highlighted in the message text.

Two ways a username gets set:

1. **The owner sets it in the app:** Members view → tap the
   person → type it into the **Username** field → **Save
   username**. If it's taken, the sheet says so.
2. **Members submit theirs to JARVIS**, like icons: post
   **"username @yourname"** in a room JARVIS is in. The
   watcher queues it as a **`username_submission`** event
   with the candidate handle, and JARVIS sets it with:

   ```
   python3 set_username.py <the member's profile id> <username>
   ```

   The script validates the shape, checks the handle is
   free (case-insensitively), and refuses clearly if not.

@mentions of JARVIS's own username also wake the watcher,
exactly like saying his name.

### Reactions

**Long-press any message** and the reaction picker opens:
❤️ 😂 😮 😢 👍 🙏 🔥 😴. Reactions collect as chips under
the message with counts — yours are ringed in the accent
colour, and tapping a chip adds or takes back your own.
They update live for everyone in the room.

JARVIS can react too, with the same rules:

```
python3 react.py <message id> ❤️
python3 react.py <message id> ❤️ --off
```

### Swipe-to-reply

**Swipe a message to the right** and let go — the composer
becomes a reply to it, with a small bar showing who and what
you're answering (✕ cancels). Sent replies carry the quoted
message inside the bubble: the sender's name and a one-line
snippet, even if the original is far up the history.

### Smaller touches

The message box no longer carries placeholder text, the send
button is a small round button, and the app's buttons are
generally slimmer. And the sign-in and room-list screens now
carry the credit line: **Developed by Arefin Rahman ·
AREFIN CO.** (it's also in the install manifest's
description).

---

## File sharing & voice

Members can exchange **any kind of file** — documents, PDF, Excel,
CSV, MD, SRT, audio, video, pictures. There is no file-type list;
if it fits, it sends.

**How it works:**

- Tap the **paperclip** in the message bar, pick a file, add an
  optional caption, and send. A file can also be sent on its own,
  with no text at all.
- Files are stored in a private Supabase Storage bucket called
  `attachments`, under a folder named by the room's id. The
  database rules (the **FILE SHARING** section of `schema.sql`)
  make sure only members of that room can upload or download its
  files — the app asks Supabase for a short-lived signed link each
  time it shows one.
- Pictures appear right in the chat (tap to see full size), videos
  and music play in place, and everything else shows as a download
  card with the file's name and size.

**Voice, two ways:**

- **Voice messages** — tap the **microphone** button, speak, then
  send (or cancel). The recording appears with a voice player:
  a round play button, a progress bar, and the length. This works
  in any modern browser.
- **Dictation** — where the browser supports it, a second button
  (the waveform icon) lets you *speak your message as text*: tap
  it, talk, and watch the words appear in the message box live,
  then send like a normal message. It tries Bangla (bn-BD) first
  and falls back to English (US). This feature depends on the
  phone's browser — it works in **Chrome on Android**, where it
  runs through Google's speech service and needs internet. On
  browsers without it, the button simply doesn't appear; voice
  messages still work everywhere.
- When a member sends a voice message, the watcher flags it in
  `events.jsonl` (with its storage path), so JARVIS can download
  and transcribe it — the words aren't in the text of the message.

**Limits to know (Supabase free plan):**

- **50 MB per file** — that's the free plan's maximum upload size.
  The app checks before uploading and says so plainly if a file is
  too big.
- **1 GB total storage** for all files together. Plenty to start;
  old files can be deleted from the Supabase dashboard
  (Storage → attachments) if it ever fills up.

**Already set up before files existed?** If your database was
created with the earlier, text-only version of `schema.sql`, just
run the **FILE SHARING** section at the end of the current
`schema.sql` in the SQL Editor — it adds the storage bucket, the
file columns, and the rules on top of what you already have.
Nothing is lost.

---

## Free-tier limits (Supabase free plan)

Plenty for a 10–30 person circle:

- **Database:** 500 MB — years of text messages.
- **Storage:** 1 GB for shared files, up to 50 MB per file
  (see "File sharing & voice" above).
- **Auth:** up to 50,000 monthly users — you need ~30.
- **Realtime:** 200 people connected at the same time.
- **One thing to know:** free projects **pause after about a week with
  no activity**. If the app suddenly can't connect, open the Supabase
  dashboard and click **Restore project** — everything comes back as
  it was.

## How privacy works here

- Nobody can read a room they aren't a member of — this is enforced by
  the database itself (row level security in `schema.sql`), not just
  hidden in the app.
- There is no public sign-up list, no discovery, no strangers. A new
  account sees nothing until you add it to a room.
