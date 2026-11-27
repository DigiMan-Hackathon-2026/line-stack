# verify-bot generation profile

This skill was generated for **one environment**. It is not portable. If Doctor reports `REGEN` (exit 20), the environment no longer matches this file: regenerate the skill with `create-line-verification-skill` instead of editing it.

Generated: 2026-11-27 (by `create-line-verification-skill`)

## Machine-read fields

The scripts read this block: `match` is compared with the current environment by Doctor, `bot` tells the scripts how to run and observe the bot.

```json
{
  "match": {
    "platform": "win32",
    "deviceId": "R3KYB00KQJP",
    "deviceModel": "SM-S931N",
    "lineVersion": "26.19.0",
    "botName": "devtest"
  },
  "bot": {
    "serverEntry": "src/server.ts",
    "port": 3000,
    "healthPath": "/healthz",
    "webhookPath": "/webhook",
    "logPath": "logs/webhook.jsonl",
    "tokenEnv": "LINE_CHANNEL_ACCESS_TOKEN",
    "richMenuPostbacks": [
      "action=ping"
    ]
  }
}
```

## Recorded environment

| Item | Value |
|---|---|
| OS | Windows 10 Home (10.0.19045) |
| Shell | Git Bash 5.2.15 (MINGW64). Args starting with `/` get path-converted; scripts call Windows tools from Node to avoid it |
| Node | v22.12.0 |
| adb | 1.0.41 (~\AppData\Local\Microsoft\WinGet\Packages\Google.PlatformTools_Microsoft.Winget.Source_8wekyb3d8bbwe\platform-tools\adb.exe) |
| cloudflared | 2026.11.2 (C:\Program Files (x86)\cloudflared\cloudflared.exe) (quick tunnel, URL changes every launch) |
| DNS | Windows caches NXDOMAIN for a just-created tunnel host, so `fetch` to the tunnel fails for minutes. Scripts resolve the tunnel host via 1.1.1.1 (`httpsStatusViaPublicDns`) |
| UI dump | `adb shell uiautomator dump` is killed while mobile-mcp is connected. Read the screen only through `mobile_list_elements_on_screen` |
| Process control | `netstat -ano`, `wmic ... ParentProcessId`, `taskkill /PID <pid> /T /F` |
| Device | Galaxy S25 (SM-S931N), Android 16, real device over USB, screen 1080×2340 |
| LINE app | `jp.naver.line.android` 26.19.0 |
| Bot | `hello-bot`, `src/server.ts` via tsx, port 3000, webhook path `/webhook`, log `logs/webhook.jsonl` |
| Rich menu | default `hello-bot-ping`, 2500×843, postback areas `action=ping`. On screen: ImageView at `0,1679` size `1080x364` (menu expanded) |
| Channel | bot display name `devtest` (from `/v2/bot/info` `displayName`; the user's own name for the test bot, not a fixed value). Not assumed to be pinned in the chat list. Chat feature on ("담당자가 응답합니다." in the chat header); webhook replies still work. Default rich menu `hello-bot-ping` (chat bar text `Menu`) |
| Chat start state | At generation (2026-11-27) the devtest chat was already in the foreground with the `Menu` bar and the rich menu expanded. Tapping the keyboard toggle opened the message box with the soft keyboard and focus in one tap |
| Back from keyboard | Tapping `키보드 버튼` (`chat_ui_oa_show_bottombar_icon`) in keyboard mode returns to the `Menu` bar with the rich menu collapsed (`chat_ui_oa_bottombar_menu_closed_icon`). Tap `chat_ui_oa_bottombar_promotion_menu_button` to expand it before a rich menu tap |
| Unmapped: help | `help` replies a fixed command list with no ISO time, so this run's bubble cannot be told from older ones (bot contract). Not mapped until `src/reply-rules.ts` adds the event time to the help reply |

## Fixed tap points on this phone (fast path)

Valid only for the device and LINE version above, and only once the bot chat is open (the chat row is always found by name, never by coordinates). Measured during generation.

| Target | Tap |
|---|---|
| Keyboard toggle in the Menu bar (`chat_ui_oa_bottombar_keyboard_button` / `chat_ui_oa_show_bottombar_icon`) | `76,2119` |
| Message box while the keyboard is open | `529,1237` |
| Send (`전송`) while the keyboard is open | `1002,1237` |
| Rich menu `action=ping` (expanded) | `540,1861` |
