# menu quick reply

When a user sends `menu` in the devtest chat, the bot replies `Pick a command:` with three quick reply buttons under it: `hello`, `help` and `ping`. `hello` and `help` are message actions: tapping one sends that word as the user's own bubble and the bot answers as if it was typed. `ping` is a postback (`action=ping`, displayText `ping`): it shows the user bubble `ping` and the bot replies `pong <ISO time>`, the same as the rich menu. Matching ignores case and surrounding spaces; `menu please` gets no reply. The buttons disappear after one tap or when any new message arrives.

## Sub-features

- `menu-reply` replies `Pick a command:` with the three quick reply buttons.
- `menu-hello` tapping `hello` sends message `hello` and gets `Hello from bot! <ISO>`.
- `menu-help` tapping `help` sends message `help` and gets the fixed command list.
- `menu-ping` tapping `ping` sends postback `action=ping` (user bubble `ping`) and gets `pong <ISO>`.

## How to get to it (user POV)

- Open the devtest chat, type `menu` in the message box, tap send. Tap one of the round buttons that appear above the message box.

## Driving it with mobile-mcp

Preconditions:

- Baseline preconditions in `README.md` hold.
- `evidence.ts start menu` printed `dir` and `since`. Each button tap is its own run: `evidence.ts start menu-hello` (or `menu-help`, `menu-ping`) right before the tap.

- **Send `menu`.** Open the message box and send `menu` exactly as in `help.md` (Open the box → Type → Send), with text `menu`.
- **See the reply.** Within ~5 s read the bot bubble directly below the newest user bubble `menu`, whatever it says. Expected `Pick a command:`.
- **See the buttons.** In the same listing confirm `RecyclerView id=jp.naver.line.android:id/chat_ui_quick_reply_list` and three `ViewGroup id=...:id/chat_ui_quick_reply_item_root`, each holding a `TextView id=...:id/chat_ui_text` with text `hello`, `help`, `ping` in that order. Any label missing → fail.
- **Proof (menu).** `mobile_save_screenshot` → `<dir>/screen.png` while the buttons show, then:
  ```bash
  npx tsx .claude/skills/verify-bot/scripts/evidence.ts check --dir "<dir>" --since "<since>" --type message --text menu --expect '^Pick a command:$'
  ```
- **Tap a button.** Start the button's evidence run, then tap its `chat_ui_quick_reply_item_root` by ref (the one whose `chat_ui_text` is the label). Wait ~3 s and list. A user bubble with the label appears, the quick reply list is gone, and the bot bubble directly below the newest user bubble is the reply.
- **Proof (button).** `mobile_save_screenshot` → `<dir>/screen.png`, then one of:
  ```bash
  npx tsx .claude/skills/verify-bot/scripts/evidence.ts check --dir "<dir>" --since "<since>" --type message --text hello --expect '^Hello from bot! \d{4}-\d{2}-\d{2}T'
  npx tsx .claude/skills/verify-bot/scripts/evidence.ts check --dir "<dir>" --since "<since>" --type message --text help --expect '^Commands: hello \(greeting with the time\), help \(this list\)\. Tap the rich menu to get pong\.$'
  npx tsx .claude/skills/verify-bot/scripts/evidence.ts check --dir "<dir>" --since "<since>" --type postback --data action=ping --expect '^pong \d{4}-\d{2}-\d{2}T'
  ```
  Pass when exit 0 and the printed `reply` equals the bubble text exactly.
- **Another button.** The buttons are gone after a tap, so send `menu` again first.
- **Fast path** (after one ref-based pass this session; coordinates from `profile.md`). Start condition: the message box is open with the soft keyboard (`chat_ui_message_edit` focused). One `mobile_batch_commands` with tap `529,1237` → `mobile_type_keys` `menu` → tap `1002,1237` → `delay` (`milliseconds: 3000`), `listElementsAtEnd: true`. Confirm the header is `devtest`, the newest user bubble is `menu`, the reply below it, and the three buttons; then tap the button by ref as above. Button positions were `hello` `261,1011` `175x102`, `help` `460,1011` `166x102`, `ping` `650,1011` `168x102`, but tap by ref.

## Gotchas

- On this phone (LINE 26.19.0) the buttons are listed: `chat_ui_quick_reply_list` at `237,963` size `605x198`, item roots with `chat_ui_text` labels. They have no `label=` attribute; match by the child `text`.
- Quick reply does not show on LINE desktop, only on the phone.
- The `hello` and `help` taps are ordinary text messages in the log (`type: message`), indistinguishable from typing. Only the `ping` tap is a `postback`.
- Older `menu` exchanges stay in the chat, but only the newest bot message keeps its buttons. Never tap a button from an older listing.
