---
name: principle-line-one-phone-one-webhook
description: "Apply when planning parallel work or delegating on a LINE bot. The phone and the channel's webhook URL are single shared resources; only the lead drives them, one run at a time."
disable-model-invocation: true
---

# One Phone, One Webhook

A channel has one webhook URL and the test account lives on one phone. Two agents launching verify-bot would overwrite each other's webhook and tap over each other's screen. So only the lead runs Launch, Doctor, the device step and Cleanup. Subagents and parallel workers stop at verify-bot Drive ①–③ (types and tests, signed fake webhook, reply validation) and hand the device step back.

This is **principle-separate-before-serializing-shared-state** with a resource that cannot be split: serialize the device runs, and parallelize everything before them.
