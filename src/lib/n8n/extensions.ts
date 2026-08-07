import { callN8n } from "./base";

export function uploadKnowledge(form: FormData) {
  form.set("store_id", process.env.DEMO_STORE_ID || "store_001");
  return callN8n<unknown>({ envKey: "N8N_RAG_UPLOAD_URL", body: form });
}
