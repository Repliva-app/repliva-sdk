import { createHmac } from "node:crypto";

/**
 * The `hash` for a signed-in user of the chat widget:
 * hex(HMAC-SHA256(identitySecret, String(userId))). Compute it on your
 * server with the widget's identity secret (`wis_…`) and pass it to the
 * browser with the user's id; never send the secret itself.
 */
export function signIdentity(userId: string | number, secret: string): string {
  if (!secret)
    throw new Error("Repliva: the widget identity secret (wis_…) is required.");
  return createHmac("sha256", secret).update(String(userId)).digest("hex");
}
