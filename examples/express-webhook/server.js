import {
  Repliva,
  verifyWebhook,
  WebhookVerificationError,
} from "@repliva/node";
import express from "express";

const secret = process.env.REPLIVA_WEBHOOK_SECRET;
if (!secret) throw new Error("Set REPLIVA_WEBHOOK_SECRET (whsec_…).");
const repliva = process.env.REPLIVA_API_KEY
  ? new Repliva({ apiKey: process.env.REPLIVA_API_KEY })
  : null;

const app = express();

// The signature covers the exact bytes sent, so read the raw body here and
// do not put express.json() in front of this route.
app.post(
  "/webhooks/repliva",
  express.raw({ type: "application/json" }),
  (req, res) => {
    let event;
    try {
      event = verifyWebhook(req.body, req.headers, secret);
    } catch (error) {
      if (error instanceof WebhookVerificationError) {
        console.warn(`Rejected a webhook: ${error.code}`);
        return res.status(400).send(error.code);
      }
      throw error;
    }

    // Answer quickly (within 8 seconds); do slow work after responding.
    res.sendStatus(204);

    switch (event.event) {
      case "message.received":
        console.log(`${event.data.contact.name}: ${event.data.text}`);
        break;
      case "message.sent":
        console.log(`Sent to ${event.data.contact.name}: ${event.data.text}`);
        break;
      case "conversation.handoff":
        console.log(`Handoff (${event.data.reason})`);
        repliva?.messages
          .send({
            conversationId: event.data.conversationId,
            text: "Thanks for waiting — a teammate will be with you shortly.",
          })
          .catch((error) => console.error(error.status, error.message));
        break;
      case "appointment.booked":
        console.log(`Appointment at ${event.data.startsAt}`);
        break;
    }
  },
);

const port = Number(process.env.PORT ?? 4000);
app.listen(port, () =>
  console.log(`Listening on http://localhost:${port}/webhooks/repliva`),
);
