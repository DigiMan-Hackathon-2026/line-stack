# macOS (darwin): UNVERIFIED

> **Not run yet.** Written in Phase 5.2 from how the tools are documented to behave, without a macOS run. Phase 9 verifies it on a Mac and removes this banner. Until then, a skill generated on macOS must say in its report that the macOS branch is unverified, and every failure in Launch/Doctor/Cleanup should first be suspected here.

The renderer copies `templates/scripts/os/darwin/proc.ts` and uses the darwin text in `scripts/lib/os-text.ts`.

## Install

| Tool | Command |
|---|---|
| Node.js (≥ 20.12) | `brew install node` |
| adb | `brew install --cask android-platform-tools` |
| cloudflared | `brew install cloudflared` |
| GitHub CLI | `brew install gh` |

## Processes (to verify)

- Listener on a port: `lsof -nP -iTCP:<port> -sTCP:LISTEN -t` (exits 1 when nothing listens; the script treats that as "none").
- Parent PID: `ps -o ppid= -p <pid>`.
- `launch.ts` starts the server and tunnel with `detached: true`, so each leads its own process group. Cleanup sends SIGTERM to `-pid` (the group), which should also end the child `node` under `tsx`.
- Never `pkill node` or `killall cloudflared`.

To verify in Phase 9: the group kill really frees the port; Doctor's parent check sees the child `node`; `lsof` needs no extra permission.

## Network (to verify)

The 1.1.1.1 resolution in `httpsStatusViaPublicDns` was added for a Windows DNS cache problem. It should be harmless on macOS; check whether a corporate network that blocks outside DNS breaks it.

## Shell

zsh by default. No path conversion, so commands with `/` arguments work as written.

## Phone

Same Android phone flow as Windows (adb over USB). The first `adb devices` on a Mac may need the phone's USB debugging prompt accepted again.
