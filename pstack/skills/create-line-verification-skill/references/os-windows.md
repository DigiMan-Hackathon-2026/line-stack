# Windows (win32): verified

Verified on Windows 10 Home 10.0.19045 + Git Bash 5.2.15 (MINGW64), Node 22.12, Phase 3–5 (2026-11-27). The renderer copies `templates/scripts/os/win32/proc.ts` and uses the win32 text in `scripts/lib/os-text.ts`; this file explains why.

## Install (README section 3)

| Tool | Command |
|---|---|
| Node.js (≥ 20.12, for `process.loadEnvFile`) | `winget install OpenJS.NodeJS.LTS` |
| adb | `winget install Google.PlatformTools` (lands under `%LOCALAPPDATA%\Microsoft\WinGet\Packages\Google.PlatformTools_...\platform-tools`) |
| cloudflared | `winget install Cloudflare.cloudflared` (`C:\Program Files (x86)\cloudflared`) |
| GitHub CLI | `winget install GitHub.cli` |

Reopen the terminal after installing so PATH picks the tool up.

## Git Bash path conversion

Git Bash rewrites arguments that start with `/` into Windows paths: `cmd /c npx ...` became `cmd C:/ npx ...`, and `taskkill /PID` would break the same way.

- The generated scripts call Windows tools from Node (`execFileSync("taskkill", ["/PID", ...])`), which bypasses the shell. Keep it that way.
- When a human or agent must type such a command in Git Bash, prefix `MSYS_NO_PATHCONV=1`.
- Do not hide secrets in output with `sed` (tokens contain `/`). Discard the output (`>/dev/null`) instead.

## Processes

- Listener on a port: `netstat -ano`, the `LISTENING` row for `:<port>` (exact port; `:30001` must not match `:3000`).
- `tsx` starts a child `node.exe` that owns the port, so Doctor accepts the listener when its parent (`wmic process where ProcessId=<pid> get ParentProcessId /value`) is the recorded server PID.
- Stop with `taskkill /PID <pid> /T /F` (whole tree) on PIDs from `.verify-bot/run.json` only. Never kill `node.exe` or `cloudflared.exe` by name: other projects run them too.
- After stopping a dev server started with `npm start`, the child node can survive and keep port 3000. Find it via `netstat -ano` and kill that PID.

## Network

Windows caches the NXDOMAIN of a just-created `*.trycloudflare.com` host, so `fetch` to the tunnel fails for minutes after Launch. The scripts resolve the tunnel host via 1.1.1.1 (`httpsStatusViaPublicDns` in `common.ts`) and connect to that address.

## MCP servers (Phase 3)

Register npx-based MCP servers through `cmd /c` with path conversion off:

```bash
MSYS_NO_PATHCONV=1 claude mcp add -s local mobile-mcp -- cmd /c npx -y @mobilenext/mobile-mcp@latest
```

The first `line-bot` start downloads the package and can exceed the 30 s `claude mcp list` timeout; check again before treating it as broken. Restart Claude Code for new MCP tools to appear.

## Misc

- `bash.exe.stackdump` files can appear after a crashed Git Bash process; they are noise (`*.stackdump` is gitignored).
