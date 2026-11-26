import express, { type ErrorRequestHandler } from "express";
import { JSONParseError, middleware, SignatureValidationFailed, type webhook } from "@line/bot-sdk";

export interface AppOptions {
  channelSecret: string;
  /** Called after the 200 response is sent. Must not throw. */
  onEvents: (events: webhook.Event[]) => void;
}

export function createApp({ channelSecret, onEvents }: AppOptions) {
  const app = express();

  app.get("/healthz", (_req, res) => {
    res.json({ ok: true });
  });

  // No body parser before this route: the SDK middleware needs the raw body for the signature.
  app.post("/webhook", middleware({ channelSecret }), (req, res) => {
    const body = req.body as webhook.CallbackRequest;
    res.sendStatus(200);
    onEvents(body.events ?? []);
  });

  app.use(webhookErrorHandler);
  return app;
}

const webhookErrorHandler: ErrorRequestHandler = (err, _req, res, next) => {
  if (err instanceof SignatureValidationFailed) {
    res.status(401).send("invalid signature");
    return;
  }
  if (err instanceof JSONParseError) {
    res.status(400).send("invalid body");
    return;
  }
  next(err);
};
