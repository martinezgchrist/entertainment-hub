import { createClient } from "@supabase/supabase-js";
import { createHmac, timingSafeEqual } from "node:crypto";

function validSignature(req, dataId) {
  const secret = process.env.MERCADOPAGO_WEBHOOK_SECRET;
  const signature = req.headers["x-signature"];
  const requestId = req.headers["x-request-id"];
  if (!secret || !signature || !requestId || !dataId) return false;
  const parts = Object.fromEntries(String(signature).split(",").map((part) => part.trim().split("=")));
  if (!parts.ts || !parts.v1) return false;
  const manifest = `id:${String(dataId).toLowerCase()};request-id:${requestId};ts:${parts.ts};`;
  const expected = createHmac("sha256", secret).update(manifest).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(parts.v1);
  return a.length === b.length && timingSafeEqual(a, b);
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();
  const dataId = req.query?.["data.id"] || req.query?.id || req.body?.data?.id;
  if (!validSignature(req, dataId)) return res.status(401).json({ error: "Firma de webhook inválida." });

  const { MERCADOPAGO_ACCESS_TOKEN, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
  if (!MERCADOPAGO_ACCESS_TOKEN || !SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    return res.status(503).json({ error: "Webhook no configurado." });
  }

  try {
    const mpResponse = await fetch(`https://api.mercadopago.com/preapproval/${encodeURIComponent(dataId)}`, {
      headers: { Authorization: `Bearer ${MERCADOPAGO_ACCESS_TOKEN}` }
    });
    if (!mpResponse.ok) return res.status(502).json({ error: "No se pudo verificar la suscripción con Mercado Pago." });
    const subscription = await mpResponse.json();
    const userId = subscription.external_reference;
    if (!userId) return res.status(200).json({ received: true, ignored: true });

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
    const status = subscription.status === "authorized" ? "authorized"
      : subscription.status === "paused" ? "paused"
      : subscription.status === "cancelled" ? "cancelled"
      : "pending";

    const { error } = await supabase.from("subscriptions").upsert({
      user_id: userId,
      mp_preapproval_id: String(subscription.id),
      status,
      plan_amount: subscription.auto_recurring?.transaction_amount ?? 9.9,
      currency: subscription.auto_recurring?.currency_id ?? "PEN",
      current_period_end: subscription.next_payment_date || null,
      updated_at: new Date().toISOString()
    }, { onConflict: "user_id" });
    if (error) {
      console.error("Webhook subscription update failed", error);
      return res.status(500).json({ error: "No se pudo actualizar la membresía." });
    }
    return res.status(200).json({ received: true });
  } catch (error) {
    console.error("Webhook processing error", error);
    return res.status(500).json({ error: "Error procesando la notificación." });
  }
}
