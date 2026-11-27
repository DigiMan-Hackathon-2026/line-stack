# rich menu ping

The devtest chat shows the default rich menu `hello-bot-ping` (one area covering the whole 2500x843 menu, chat bar text `Menu`). Tapping it sends postback `action=ping`, shows the user's own bubble `ping` (displayText), and the bot replies `pong <ISO time>`.

## Sub-features

- `ping-postback` tapping the menu sends postback `action=ping` (no text event).
- `ping-reply` the bot replies `pong <ISO>`.

## How to get to it (user POV)

- Open the devtest chat, open the `Menu` bar at the bottom, tap the button in the rich menu image.

## Driving it with mobile-mcp

Preconditions:

- Baseline preconditions in `README.md` hold.
- `evidence.ts start richmenu-ping` printed `dir` and `since`.

- **Show the menu bar.** Only if the message box is showing instead of the `Menu` bar, tap `id=jp.naver.line.android:id/chat_ui_oa_show_bottombar_icon` (`label="키보드 버튼"`). The bottom bar shows the chat bar text.
- **Expand the menu.** Only if `id=...:id/chat_ui_oa_bottombar_menu_closed_icon` is listed, tap `id=...:id/chat_ui_oa_bottombar_promotion_menu_button`. Expanded = `..._menu_opened_icon` is listed and `id=...:id/oa_richmenu_imageview` appears (on this phone at `0,1679` size `1080x364`).
- **Compute the tap.** Use the ImageView's actual `at`/`size`:
  ```bash
  npx tsx .claude/skills/verify-bot/scripts/richmenu-tap.ts --view 0,1679,1080,364 --data action=ping
  ```
  It prints `{"x":540,"y":1861}` for the values above.
- **Tap.** `mobile_click_on_screen_at_coordinates` with that x,y. A user bubble `ping` appears.
- **See the reply.** Within ~5 s read the bot bubble directly below the newest user bubble `ping`, whatever it says. Expected to match `^pong \d{4}-\d{2}-\d{2}T`.
- **Fast path** (after one ref-based pass this session). Get the menu expanded first by ref, as above: switching from keyboard mode back to the `Menu` bar leaves it collapsed, so after a text feature this is one or two ref taps. Once the latest listing shows the ImageView at `0,1679` size `1080x364`, run one `mobile_batch_commands` with tap `540,1861` → `delay` (`milliseconds: 3000`) → `mobile_save_screenshot` `<dir>/screen.png`, `listElementsAtEnd: true`. In that listing confirm the header is `devtest`, the ImageView bounds are unchanged, the newest user bubble is `ping`, then read the bot bubble directly below the newest user bubble `ping`, whatever it says.
- **Proof.** `mobile_save_screenshot` → `<dir>/screen.png`, then:
  ```bash
  npx tsx .claude/skills/verify-bot/scripts/evidence.ts check --dir "<dir>" --since "<since>" --type postback --data action=ping --expect '^pong \d{4}-\d{2}-\d{2}T'
  ```
  Pass when exit 0 and the printed `reply` equals the bubble text exactly.

## Gotchas

- The rich menu has no per-button elements or labels in the element list. Never guess coordinates; compute them from the current ImageView bounds.
- A postback's displayText shows as the user's own bubble but is not a text message. The log has a `postback` event and no `message` event for it.
- A changed default rich menu takes up to 1 minute to show and needs the chat reopened.
