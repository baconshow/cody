# How Cody works

Cody is three small programs on your computer and one page. None of them is an AI: the thinking is done by the
Claude Code you already have. Cody watches it, speaks for it and carries your words to it.

```mermaid
flowchart LR
    you(["You"])
    subgraph computer["Your computer"]
        page["The mascot page<br/>web/ · 3D face, voice, settings"]
        server["Cody server<br/>cody/server.py · 127.0.0.1 only"]
        channel["Voice channel<br/>cody/channel.py · MCP server"]
        claude["Claude Code<br/>your session, your plan"]
        files[("Transcripts, hooks,<br/>Cody's data folder")]
        tray["Cody.exe<br/>tray icon · starts the rest"]
        mini["Mini Cody<br/>cody/overlay.py · points on screen"]
    end
    phone["Your phone"]
    you -- "Hey Cody…" --> page
    page <--> server
    server <--> channel
    channel <--> claude
    claude -- "writes" --> files
    files -- "read every 2 s" --> server
    channel --> mini
    tray --> server
    phone <-- "your own Tailscale network" --> server
```

## The three ways Cody knows what Claude is doing

1. **Transcripts.** Claude Code appends one line per message to its session files. Every two seconds
   [`cody/activity.py`](../cody/activity.py) reads what was added and keeps only what the face needs: which tool
   ran, whether it failed, which sessions are alive. A search puts a magnifier in Cody's hand, an edit puts a
   keyboard under it, a failed test brings the bug.
2. **Hooks.** Three Claude Code hooks ([`cody/hooks.py`](../cody/hooks.py)) tell Cody when a turn starts, when it
   ends and when Claude is waiting for your permission. That is the cheer and the knock on the screen.
3. **Is Claude open at all.** [`cody/claude_process.py`](../cody/claude_process.py) asks the system every 15
   seconds, and only a yes or a no leaves it. Closed: Cody falls asleep.

None of the three costs a token. Cody reads what Claude Code already writes.

## How your voice reaches Claude

```mermaid
sequenceDiagram
    participant You
    participant Page as Mascot page
    participant Server as Cody server
    participant Channel as Voice channel
    participant Claude as Claude Code
    You->>Page: "Hey Cody, start the server"
    Page->>Page: speech to text, wake phrase found
    Page->>Server: POST /api/voice
    Note over Server: a screenshot, a usage check:<br/>answered here, no Claude
    Server->>Channel: the sentence (127.0.0.1)
    Channel->>Claude: a message in the session
    Claude->>Claude: works with your files and tools
    Claude->>Channel: reply tool: one short sentence
    Channel->>Server: the reply
    Server->>Page: the reply
    Page->>You: says it out loud
```

The voice channel ([`cody/channel.py`](../cody/channel.py)) is a Claude Code channel: an MCP server the session starts
as a subprocess, which can push messages into it. It gives Claude a few tools of Cody's own
([`cody/abilities.py`](../cody/abilities.py)): reply, timer, remember, look at the screen, point at a spot, take a
screenshot, open an app from a fixed list, draw a scene. Everything else Claude does with its own tools, under its own
permissions. When it needs your yes, Cody asks you out loud.

Channels are a research preview in Claude Code, so a custom one only loads with a flag, and Claude Code asks you to
confirm it when the voice session starts.

## The pieces

| Piece | Where | What it does |
|---|---|---|
| The page | [`web/`](../web) | The 3D mascot (three.js), the animator that keeps it alive, the wake phrase, the voice, Settings. Plain modules, no build step. |
| The server | [`cody/server.py`](../cody/server.py) | Standard library only, bound to `127.0.0.1`. Serves the page and a small API. The API asks for this run's token; the static files hold no data and need none. |
| The voice channel | [`cody/channel.py`](../cody/channel.py) | The bridge into a Claude Code session. Talks to the server on `127.0.0.1` only. |
| The tray app | [`cody/tray.py`](../cody/tray.py) | `Cody.exe`: starts the server, opens the page and the voice session, lives next to the clock. |
| The mini Cody | [`cody/overlay.py`](../cody/overlay.py) | A window you can click through; it flies to a spot and points (Windows). |
| The phone | [`cody/network.py`](../cody/network.py), [`android/`](../android) | The same page, reached through `tailscale serve` on your own network. Never Funnel. |
| The data folder | [`cody/store.py`](../cody/store.py) | Memory, timers, settings, custom scenes: files on your computer, in `%LOCALAPPDATA%\cody` on Windows. |

## What talks to the outside

| What | When | To whom |
|---|---|---|
| Your words | When you speak to Cody | Your own Claude Code, as if you had typed them |
| Speech to text | While the wake phrase listens | The browser's own speech service |
| The text to speak | Only with your own ElevenLabs key | ElevenLabs |
| The update check | Only if you turn it on, once a day | GitHub's public release list |
| Your phone | Only after you set it up | Your own Tailscale network |

Nothing goes to Cody's author. There is no Cody account and no telemetry.

## The Cody on the website

The landing page has a Cody you can talk to before installing anything. It is the same 3D figure, but it cannot hear a
wake phrase, see a screen or run a command. Its answers come from a small server in [`live/`](../live) that keeps an
API key, answers only that site, limits each visitor and stores nothing. The Cody you install never talks to it.

## Why it is built this way

- **Standard library first.** The server and the channel need nothing but Python. The Windows app adds two libraries
  for the tray icon.
- **Local first.** Every listener binds to `127.0.0.1`. The phone comes in through your private network, not the
  internet.
- **Scenes are data.** A scene is a JSON file, checked field by field, never code. That is how Claude can draw one for
  Cody by voice.
- **Cody does not think.** It has no model of its own. That keeps it small, free, and exactly as capable as the Claude
  Code behind it.
