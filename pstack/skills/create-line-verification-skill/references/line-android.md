# LINE app on a real Android phone via mobile-mcp

What holds for any LINE bot on any Android phone. Verified on Galaxy S25 / Android 16 / LINE 26.19.0 (Phase 4–5, 2026-11-27). Use it in step 3 (device exploration) and when writing feature specs. Values that differ per phone (coordinates, sizes) are measured, never copied from here.

## Screen elements (`mobile_list_elements_on_screen`)

Text messages are listed as text, so a verdict needs no screenshot reading. All ids are prefixed `jp.naver.line.android:id/`.

| Target | How to find it |
|---|---|
| Chat header | `header_title`, `text=<bot display name>` |
| Message bubble | `chat_ui_message_text`, `text=<message>`. A bot bubble's row also has the thumbnail `label="<bot name>님의 프로필"` |
| Message box | `EditText` `chat_ui_message_edit`, `label="메시지 입력"` |
| Send button | `chat_ui_send_button_image`: `label="음성 메시지"` when the box is empty, `label="전송"` with text |
| Menu bar → keyboard | `chat_ui_oa_bottombar_keyboard_button` (shown in rich menu mode) |
| Keyboard → menu bar | `chat_ui_oa_show_bottombar_icon`, `label="키보드 버튼"` |
| Rich menu open/close | `chat_ui_oa_bottombar_promotion_menu_button` (holds the chat bar text). State: `chat_ui_oa_bottombar_menu_closed_icon` / `..._menu_opened_icon` |
| Rich menu image | `oa_richmenu_imageview`: one ImageView for the whole menu |
| Chat feature banner | `header_oa_chat_status_bar`, `text="담당자가 응답합니다."` when the OA chat feature is on. Webhook replies still work |
| Chat activity | `mobile_get_foreground_app` → `jp.naver.line.android` with `...chathistory.ChatHistoryActivity` |

**Labels are from a Korean-language UI.** The templates use `메시지 입력`, `전송`, `님의 프로필`, `키보드 버튼`. In step 3, confirm each one on the phone. If the phone's UI language gives other labels, stop and report it: other locales are not supported in v1 (see `devices-future.md`). Do not edit the generated skill to fit them.

## Getting to the bot chat

- `mobile_launch_app` `jp.naver.line.android` reopens either the **chat list** (5.1 runs) or the last open chat (2 of 2 in the 5.3 run). Wait ~2.5 s, list elements, and handle both.
- Find the row whose text is the bot's display name (from `/v2/bot/info`) and tap it by ref. Never assume the chat is pinned or first, and never tap the row by coordinates. Scroll if it is not visible.
- Other chats in the listing are acceptable. Never screenshot the chat list; screenshots are only taken inside the bot chat.
- If the foreground is already the bot chat (activity + header), do not relaunch.

## Sending text

Tap the message box → `mobile_type_keys` with `submit: false` → tap `전송`. No auto-capitalization was seen. `submit: true` (Enter key) is untried. Type English only: Korean input through mobile-mcp is unverified (Phase 8).

## Reading the reply

- Read the **newest** bot bubble, whatever it says. Never search for the expected text: older correct bubbles stay on screen, and a broken reply would make you land on one of them (caught by the `Helo from bot!` error-injection test in 5.1).
- Tell this run's reply apart by its place: the bot bubble directly below the newest user bubble (rows with the `<bot>님의 프로필` label are the bot's; rows without it are the user's). The event log's `receivedAt` after `since` proves the message was sent in this run. Only an action with no user bubble (a postback without displayText) needs an ISO time in the reply, later than `since` (Phase 7 decision; until then every reply carried a time).
- A reply showed within ~3–4 s. Poll once per second up to 10 s.
- LINE draws dates and numbers in bubbles as blue links. The element `text` is unaffected.

## Rich menus

- The menu is one ImageView with no per-area elements or labels, so areas are tapped by coordinates.
- Get area bounds from the API (LINE Bot MCP `get_rich_menu_list`, or the default menu via the SDK), never from the image.
- Map an area to the screen with the ImageView's `at`/`size` (`x,y,w,h`) and the menu size (e.g. 2500×843):
  `scale = w / menuWidth`, `tapX = x + (area.x + area.width/2) * scale`, `tapY = y + (area.y + area.height/2) * (h / menuHeight)`.
  The generated `richmenu-tap.ts` and the renderer use the same function (`richMenuTapPoint`).
- A postback's `displayText` appears as the user's own bubble but the webhook gets a `postback` event, not a `message`. Do not mistake that bubble for typed text.
- A new default menu can take up to a minute to show and needs the chat reopened.
- On the S25 the chat reopened with the `Menu` bar and the menu expanded in 12 of 12 runs in 5.1, but opened in keyboard mode in the 5.3 run. Never assume the mode; recipes check it before tapping. Record what you observe as a profile note.

## Measuring fast-path coordinates (step 3)

Fast paths replace per-step listings with one `mobile_batch_commands`. Measure on this phone, once the bot chat is open. The chat may open in either mode: if it shows the message box, tap `chat_ui_oa_show_bottombar_icon` (`키보드 버튼`) to get to rich menu mode first, and expand the menu if it is closed.

| Point | Measure |
|---|---|
| `keyboardToggle` | center of `chat_ui_oa_bottombar_keyboard_button` in rich menu mode |
| `messageBox` | center of `chat_ui_message_edit` **after** the keyboard is open (the box moves up) |
| `send` | center of `chat_ui_send_button_image` while the keyboard is open and the box has text |
| `richMenu.view` | `at`/`size` of `oa_richmenu_imageview` with the menu expanded and the keyboard closed |

Center = `at + size/2`. The taps are confirmed in step 5, when the proof run and the first fast-path run use them. A fast path is only trusted after one ref-based run in the same session, and any surprise in its final listing sends the agent back to ref-based steps.

## Tool limits

- `adb shell uiautomator dump` is killed while mobile-mcp is connected. Read the screen only through `mobile_list_elements_on_screen`.
- `mobile_save_screenshot` does not create folders; `evidence.ts start` creates the run's dir first.
- Screenshots come back scaled (923×2000 for a 1080×2340 screen). Use element coordinates, not screenshot pixels.
