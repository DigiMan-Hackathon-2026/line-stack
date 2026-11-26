# verify-bot generation profile

This skill was generated for **one environment**. It is not portable. If Doctor reports `REGEN` (exit 20), the environment no longer matches this file: regenerate the skill with `create-line-verification-skill` instead of editing it.

Generated: 2026-11-27 (by hand, Phase 5.1 golden reference)

## Machine-checked fields

Doctor compares these with the current environment.

```json
{
  "platform": "win32",
  "deviceId": "R3KYB00KQJP",
  "deviceModel": "SM-S931N",
  "lineVersion": "26.19.0",
  "botName": "devtest"
}
```

## Recorded environment

| Item | Value |
|---|---|
| OS | Windows 10 (10.0.19045) |
| Shell | Git Bash 5.2 (MINGW64). Args starting with `/` get path-converted; scripts call Windows tools from Node to avoid it |
| Node | v22.12.0 |
| adb | 1.0.41, winget install (`%LOCALAPPDATA%\Microsoft\WinGet\Packages\Google.PlatformTools_...\platform-tools`) |
| cloudflared | 2026.11.2, `C:\Program Files (x86)\cloudflared` (quick tunnel, URL changes every launch) |
| DNS | Windows caches NXDOMAIN for a just-created tunnel host, so `fetch` to the tunnel fails for minutes. Scripts resolve the tunnel host via 1.1.1.1 (`httpsStatusViaPublicDns`) |
| UI dump | `adb shell uiautomator dump` is killed while mobile-mcp is connected. Read the screen only through `mobile_list_elements_on_screen` |
| Process control | `netstat -ano`, `wmic ... ParentProcessId`, `taskkill /PID <pid> /T /F` |
| Device | Galaxy S25 (SM-S931N), Android 16, real device over USB, screen 1080×2340 |
| LINE app | `jp.naver.line.android` 26.19.0 |
| Bot | `line-stack-poc`, `src/server.ts` via tsx, port 3000, webhook path `/webhook`, log `logs/webhook.jsonl` |
| Channel | bot display name `devtest` (from `/v2/bot/info` `displayName`; this is the user's own name for the test bot, not a fixed value). Not assumed to be pinned in the chat list. Chat feature on ("담당자가 응답합니다." in the chat header); webhook replies still work |
| Rich menu | default `hello-bot-ping`, 2500×843, one postback area `action=ping`. On screen: ImageView at `0,1679` size `1080x364` (menu expanded) |
| Chat start state | Reopening the devtest chat showed the `Menu` bar with the rich menu expanded (12 of 12 runs in the 5.1 test) |

## Fixed tap points on this phone (fast path)

Valid only for the device and LINE version above, and only once the bot chat is open (the chat row is always found by name, never by coordinates). Measured in Phase 5.1 (12 runs).

| Target | Tap |
|---|---|
| Keyboard toggle in the Menu bar (`chat_ui_oa_bottombar_keyboard_button` / `chat_ui_oa_show_bottombar_icon`) | `76,2119` |
| Message box while the keyboard is open | `529,1237` |
| Send (`전송`) while the keyboard is open | `1002,1237` |
| PING rich menu (expanded) | `540,1861` |
