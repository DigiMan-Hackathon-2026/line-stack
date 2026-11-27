---
name: principle-line-dedupe-webhook-events
description: "Apply when a LINE webhook handler changes state or sends messages. Make it idempotent: the same webhookEventId must not act twice."
disable-model-invocation: true
---

# Dedupe Webhook Events

LINE can deliver an event more than once (webhook redelivery, retries after a non-2xx answer), and a redelivered event keeps its `webhookEventId` and `replyToken`. Record each `webhookEventId` you acted on and skip a repeat, logging it as skipped. Order is not guaranteed either: sort by `timestamp` when order matters.

This is **principle-make-operations-idempotent** applied to webhooks. A handler that runs twice must leave the same state and send the same messages once.
