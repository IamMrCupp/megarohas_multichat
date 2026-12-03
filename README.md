# megarohas_multichat

**English** | [Русский](README.ru.md)

A local aggregator that merges **Twitch + YouTube** chats into one good-looking OBS overlay.
No API keys, no OAuth, no third-party services, **zero dependencies** — a single
Node.js process running on your own machine.

> **This is a fork** of [megarohas/megarohas_multichat](https://github.com/megarohas/megarohas_multichat)
> by megarohas — all the reading, the overlay and the panel are their work, MIT-licensed.
> The fork adds a **reply dock**, so the streamer can answer both chats from one place, and a
> **stream info panel** that sets the title, category and tags on both platforms from one
> form. Reading still needs no keys and no sign-in.

- Paste your stream links — messages from both platforms show up in a single
  chat in arrival order, in real time.
- The overlay is a plain page on `localhost` that OBS displays via a
  Browser Source (with a transparent background).
- Twitch emotes (including BTTV / FFZ / 7TV), YouTube custom emoji,
  Super Chat / Super Sticker, memberships, subs and raids, role badges.
- Moderation is respected: messages deleted by moderators and bans remove
  the messages from the overlay too.
- Messages appear strictly one at a time with a smooth animation (60 fps),
  and the top one is never cut off — if it doesn't fit, it gracefully scrolls away.

## Running

The easiest way is a **prebuilt binary** from the
[Releases](https://github.com/megarohas/megarohas_multichat/releases) page:
a single executable, nothing to install. `config.json`, the
`fonts` folder and `error.log` will appear next to it.

- Windows: `megarohas_multichat-win-x64.exe` — just run it.
- Linux: `chmod +x megarohas_multichat-linux-x64 && ./megarohas_multichat-linux-x64`
- macOS: remove the quarantine flag and run it (the binary is ad-hoc signed, so on
  first launch use right-click → "Open", or `xattr -d com.apple.quarantine <file>`).
  The macOS/Linux builds are cross-compiled and less battle-tested than the Windows one — if anything's off, open an issue.

Running from source requires Node.js 18+, and there are two ways to go:

1. **Portable** (nothing gets installed system-wide): download the zip from
   [nodejs.org](https://nodejs.org/en/download) ("Standalone / Binary", Windows x64)
   and unpack it so that you end up with `runtime\node\node.exe` next to `server.js`.
2. **System-wide**: just install Node.js.

Then, on Windows:

```bat
start.cmd
```

Linux / macOS:

```bash
./start.sh
```

(both scripts pick up the portable Node from `runtime/node` if it's there —
`runtime\node\node.exe` on Windows, `runtime/node/bin/node` on Linux/macOS —
and fall back to the system `node` otherwise).

- Control panel: **http://127.0.0.1:3131/**
- OBS overlay: **http://127.0.0.1:3131/overlay**

If you'd rather have the panel in its own app window than in a browser tab, run
`start-window.cmd` / `./start-window.sh` (it uses the `--app` mode of an
installed Edge/Chrome/Chromium).

### Network and port

- **This fork listens on `127.0.0.1` only by default** — upstream listens on the whole LAN.
  OBS on the same machine needs nothing more. To show the overlay to another PC or a phone,
  set `"host": "0.0.0.0"` in `config.json`: addresses like `http://192.168.x.x:3131/…` are
  then printed to the console and shown in the panel, and Windows will ask for firewall
  permission on first launch. Only the overlay and the feed open up — the panel's controls
  and the reply dock keep working from this machine alone.
- If the port is taken, the server picks the next free one and prints the
  actual address.

## Usage

1. Open the panel and paste your links:
   - Twitch: `twitch.tv/channel` (popout chat and mobile links work too)
   - YouTube: `youtube.com/watch?v=…`, `youtube.com/live/…`, `youtu.be/…`
     or just `youtube.com/@channel/live` — in that case you can add the link
     **before the stream starts**: the tool checks the channel once a minute and
     hooks in automatically when the stream goes live. If `/live` lands on a scheduled
     broadcast first, it keeps looking and moves to whichever one goes live.
2. In OBS, add a "Browser" source with the overlay address (size ~450×700).
3. Use the «Тест-сообщения» ("Test messages") button in the panel to tune the look
   without being live.

Links are saved to `config.json` and restored on restart.

## Reply dock

The overlay is for viewers. The dock is for you — one page where you read both chats and
answer from the same box.

- Dock: **http://127.0.0.1:3131/dock** — in OBS, *Docks → Custom Browser Docks*, paste that URL.
- The merged feed, no fade, with scrollback. Scroll up to read and it stops following;
  a button takes you back to the newest line.
- Pick **Twitch**, **YouTube** or **Both**, type, Enter. Clicking a chat line aims the reply
  at the platform it came from.
- **The dock shows where each reply will go** — `Twitch → #yourchannel`, `YouTube → Your
  Channel · video …` — in the page, above the box. The first source you add for a platform
  becomes its reply target and stays that until you pick another in the dock. Adding more
  sources never moves it; removing it leaves that platform with no target rather than
  hopping to another. A send is refused if the target changed since the dock last showed it.
- A character counter follows the tightest limit of the chats you're aiming at. A message
  too long for one of them is refused before anything is sent to either.
- Your own messages show up when the platform sends them back through the feed — there's no
  local echo, so the dock never shows something your viewers didn't get.
- A platform you haven't signed in to is greyed out, not hidden. Setup lives at
  **http://127.0.0.1:3131/setup**.
- Signing in is once per platform and optional per platform — step by step in
  [docs/SETUP-SENDING.md](docs/SETUP-SENDING.md). **Twitch** needs a client ID from your own
  Twitch application and one click; it asks for a single permission, `user:write:chat`.
  **YouTube** is the heavier one: sending has to go through the official API, so it needs
  your own Google Cloud project. Reading never uses the API — the quota is spent on replies
  only, 20 units each out of 10,000 a day.
- **One copy sends.** If a second copy ends up running from the same folder (the server
  takes the next free port when its own is busy), it reads chat but won't send, and says so.

Tokens live in `secrets.json` beside `config.json`, owner-readable only. They're never
logged and never sent to a page.

## Stream info panel

Going live on two platforms means typing the same title into two web pages. This is one
form for both.

- Panel: **http://127.0.0.1:3131/info** — add it as a second OBS browser dock, same way as
  the reply dock.
- Title, category and tags. Tick the platforms it should go to, **Save**, and each one
  answers for itself: `Twitch: saved`, `YouTube: not saved — …`. One side failing doesn't
  hide the other side working.
- **It shows what each platform has now**, above the form, so a save isn't blind. The form
  starts out filled from that.
- One title and one tag list, checked against every ticked platform before anything is
  saved. Twitch allows 140 characters, 10 tags and no spaces in a tag; YouTube allows 100
  characters and no `<` or `>`. A title that fits one and not the other is saved to neither.
- Categories are separate because they are separate things: Twitch's is searched by name,
  YouTube's is a short menu.
- **Presets** keep a title, categories and tags under a name, in `config.json`. Keeping one
  sends nothing to Twitch or YouTube.
- **Twitch** needs one more permission than chat does, `channel:manage:broadcast`. It isn't
  asked for until you press **Grant** in the panel — one more trip through the same
  device-code sign-in.
- **YouTube** is off until the Google client from sending is set up; it needs no new
  permission. It edits the broadcast that's live on the signed-in channel, or the next
  scheduled one, and says which. A save costs 3 quota units, 52 when the tags change. No
  live or upcoming broadcast means nothing to edit, and it says so.
- Same rules as sending: this machine only, this server's own page, the session token.

Details, permissions and quota arithmetic: [docs/SETUP-SENDING.md](docs/SETUP-SENDING.md#stream-info).

**Sending is local-only.** The send and setup endpoints refuse anything that isn't this
machine: the request has to come from a loopback address, name this server in `Host`, come
from this server's own pages (`Origin`), and carry a token the dock page gets from the
server at load. The panel's own controls — add, remove and reconnect a source, clear, test
messages — sit behind the same gate, because the source list decides where replies go. That
holds even when the server is bound to the whole LAN: the overlay and the feed stay
reachable from another PC, changing anything doesn't. Open the dock or the panel from
another machine and it's read-only.

**What the gate doesn't stop:** another program on this same machine. Anything running
locally — including another user account on a shared computer — can ask the server for the
token the same way the dock does, and then send. Treat it as single-user software on a
machine you trust. Closing that needs a secret only your account can read, carried in the
dock's URL; that's proposed in
[#10](https://github.com/IamMrCupp/megarohas_multichat/issues/10), not built.

## Overlay parameters

Append them to the overlay URL, joined with `&`, for example
`http://127.0.0.1:3131/overlay?size=20&dir=top&fade=30`:

| Parameter | What it does |
|---|---|
| `size=22` | font size, px |
| `font=Name` | font: a system font by name, or a file from the `fonts` folder |
| `bg=88` | how solid the message background is, 0–100. Default 62; higher is darker |
| `dir=top` | chat grows top-down (default is bottom-up) |
| `platform=0` | hide the platform icons (Twitch/YouTube) on messages |
| `badges=0` | hide role badges (moderator, VIP, sub, member, etc.) |
| `fade=20` | hide a message after N seconds |
| `ts=1` | show timestamps |
| `origcolors=1` | native Twitch nickname colors instead of the pastel palette |
| `limit=40` | cap on messages in the DOM (a safety net, default 60) |
| `viewers=1` | show the viewer bar: each platform's graphic and how many are watching. `viewers=top` / `viewers=bottom` pins it; `1` puts it at the edge messages leave by |
| `viewerstyle=inside` | put the number inside the platform graphic (default: beside it) |
| `viewersoffline=hide` | drop a platform's chip while it isn't live |
| `viewersfmt=full` | never abbreviate — `12,345` instead of `12.3K` |

**Custom fonts**: drop a `.ttf` / `.otf` / `.woff` / `.woff2` into the `fonts` folder;
the family name is the file name without the extension: `fonts\Rubik.ttf` → `?font=Rubik`.

**The look** is fully customizable in `public/overlay.css` — the variables are at the top
of the file (bubble background, corner radius, padding, animation durations, etc.).

## Viewer bar

`?viewers=1` adds a strip to the overlay with one chip per platform — the Twitch and YouTube
graphics and the live viewer count, beside the graphic or (`viewerstyle=inside`) inside it. In
the default layout it sits across the top, so chat scrolls up and slides away under it.

- **Counts, not names.** A platform that isn't live says `off`; one the tool can't read says
  `–`. It never shows a zero nobody measured.
- **Twitch** needs the same sign-in as the reply dock (`/setup`) — the count comes from
  Twitch's official API, no extra permission. Not signed in → `–`.
- **YouTube** needs nothing: the count comes from the watch page's own interface, the same
  free path the chat reader uses. No API quota.
- **Skinnable like the rest.** Every colour, size and gap is a `--viewers-*` variable at the
  top of `public/overlay.css` — strip background, alignment, chip padding, the two brand
  fills, the dimming for an offline platform. The chips are plain elements (`.vbar`,
  `.vchip`, `.vshape`, `.vnum`) if you want to go further.

## Free by default, official where you ask for it

Where there's a free way to do something, that's the default. Where the platform's official
API can do the same job, it's an option you switch on — and
[docs/SETUP-SENDING.md](docs/SETUP-SENDING.md) has the steps.

| What | Default | Official option |
|---|---|---|
| Reading Twitch chat | anonymous IRC — free, no sign-in | not built ([#12](https://github.com/IamMrCupp/megarohas_multichat/issues/12)) |
| Reading YouTube chat | the chat page's own interface — free, no quota | not built ([#12](https://github.com/IamMrCupp/megarohas_multichat/issues/12)) |
| YouTube viewer count | the watch page's own interface — free, no quota | `"youtubeViewers": "api"` in `config.json`, or the switch on `/setup` — 1 quota unit a minute |
| Twitch viewer count | — (no free source built) | Twitch's API with the dock's sign-in — always, no cost |
| Sending to either chat | — (there is no free way to send) | the official APIs — always |

## How it works

- **Twitch** — anonymous chat reading through the official IRC gateway
  (`irc.chat.twitch.tv`, login `justinfan…`). This is the standard way to read chat,
  no tokens needed. BTTV/FFZ/7TV emotes are fetched from their public APIs.
- **YouTube** — the same internal API (InnerTube `get_live_chat`) that the chat web
  page itself uses; that's how chat-downloader, yt-dlp and the like work.
  It's unofficial: if YouTube changes its internals, `lib/youtube.js` will need
  an update (the current schema is documented in the comments there).
- The server serves the panel and the overlay and pushes messages over SSE. Everything
  is local; the only outbound requests go to Twitch/YouTube themselves.

## Building the binaries

```bash
node build/build.js all
```

`server.js` is bundled into a single file with esbuild; that file plus `public/*` are
turned into a Node SEA (Single Executable Application) blob, which is injected into
the official Node binaries — Windows, Linux and macOS are all built from one
machine (macOS gets an ad-hoc signature via rcodesign, and the Windows exe gets the
icon embedded). The output goes to `dist/`. Requires an internet connection; the build
tools are installed into `build/node_modules` and don't affect the finished app.

The app icon is `assets/icon.ico` (+ `public/favicon.svg` for the pages):
to use your own, just replace the files; `build/make-icon.js` regenerates
the default one.

## Tests

```bash
npm test
```

`node:test`, no dependencies, no network — the suite starts its own throwaway servers on
loopback.

## Limitations

- Only public chats are read. YouTube members-only chat requires
  authentication and isn't supported.
- YouTube latency is a couple of seconds (polling); Twitch is near zero.
- `config.json`: `host`/`port` can be changed (e.g. `"host": "0.0.0.0"` if OBS
  is on another machine). `replyTo` is written by the dock — it remembers which source
  each platform replies to. `infoPresets` is written by the stream info panel.
