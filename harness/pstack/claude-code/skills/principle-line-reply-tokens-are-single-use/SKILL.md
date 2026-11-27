---
name: principle-line-reply-tokens-are-single-use
description: "Apply when a LINE bot replies to an event, or when handling an event takes more than a moment. A reply token works once and only briefly; answer the webhook 200 at once and keep slow work off the request."
disable-model-invocation: true
---

# Reply Tokens Are Single-Use

Each event's `replyToken` can be used once, and only shortly after the event arrives. Send every message for that event in one reply call (up to five message objects). A second reply with the same token fails with `Invalid reply token`.

Answer the webhook with 200 right away and do slow work (external APIs, AI calls, file processing) after it. If the work outlives the token, deliver the result with a push, which costs quota (see **principle-line-reply-before-push**). Never hold the webhook response open while the work runs.
