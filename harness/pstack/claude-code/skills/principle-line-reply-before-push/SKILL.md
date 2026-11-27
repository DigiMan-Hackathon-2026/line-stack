---
name: principle-line-reply-before-push
description: "Apply before sending LINE messages outside a reply (push, multicast, narrowcast, broadcast), in code or through the LINE Bot MCP. Prefer reply; check the quota before anything that counts against it."
disable-model-invocation: true
---

# Reply Before Push

Replies are free. Push, multicast, narrowcast and broadcast count against the channel's monthly quota per recipient, and over the quota they fail. Design flows so the user's action triggers a reply. Use push only when no reply token is left.

Before a send that counts, read the quota and consumption (LINE Bot MCP `get_message_quota`, or the quota endpoints) and say how many messages it will use. A broadcast reaches every friend of the channel: it is a customer message, so it pauses for the human (poteto-mode Autonomy). Never quote prices from memory.
