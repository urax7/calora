import "server-only";

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable: ${name}`);
  return value;
}

// Production webhook of the [APP] calora workflow, reached through the ngrok tunnel.
// Hardcoded on purpose (owner's choice). Server-only: never imported by client code.
const N8N_WEBHOOK_URL = "https://swung-wrangle-gizmo.ngrok-free.dev/webhook/app/calora";

export const env = {
  get n8nWebhookUrl() {
    return N8N_WEBHOOK_URL;
  },
  get n8nAppSecret() {
    return required("N8N_APP_SECRET");
  },
  get sessionSecret() {
    const value = required("SESSION_SECRET");
    if (value.length < 32) throw new Error("SESSION_SECRET must be at least 32 characters");
    return value;
  },
};
