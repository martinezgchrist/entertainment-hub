import { createClient } from "@supabase/supabase-js";

const PRICE_PEN = 9.9;

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Método no permitido." });
  const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  if (!token) return res.status(401).json({ error: "Inicia sesión para continuar." });

  const { MERCADOPAGO_ACCESS_TOKEN, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
  if (!MERCADOPAGO_ACCESS_TOKEN || !SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    return res.status(503).json({ error: "La pasarela todavía está en configuración. No se ha realizado ningún cobro." });
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
  const { data: { user }, error: authError } = await supabase.auth.getUser(token);
  if (authError || !user) return res.status(401).json({ error: "La sesión no es válida." });
  if (!user.email) return res.status(400).json({ error: "Tu cuenta necesita un correo electrónico verificado." });

  const appUrl = process.env.APP_URL || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "");
  if (!appUrl) return res.status(500).json({ error: "Falta configurar APP_URL en el servidor." });

  try {
    const mpResponse = await fetch("https://api.mercadopago.com/preapproval", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${MERCADOPAGO_ACCESS_TOKEN}`,
        "Content-Type": "application/json",
        "X-Idempotency-Key": `eh-premium-${user.id}-${Date.now()}`
      },
      body: JSON.stringify({
        reason: "Entertainment Hub Plus - suscripción mensual",
        external_reference: user.id,
        payer_email: user.email,
        auto_recurring: {
          frequency: 1,
          frequency_type: "months",
          transaction_amount: PRICE_PEN,
          currency_id: "PEN"
        },
        back_url: `${appUrl}/?premium=return`,
        status: "pending"
      })
    });
    const payload = await mpResponse.json();
    if (!mpResponse.ok) {
      console.error("Mercado Pago subscription creation failed", payload);
      return res.status(502).json({ error: "Mercado Pago no pudo iniciar la suscripción. Inténtalo nuevamente." });
    }
    if (!payload.init_point || !payload.id) return res.status(502).json({ error: "Mercado Pago no devolvió los datos de checkout esperados." });

    const { error: saveError } = await supabase.from("subscriptions").upsert({
      user_id: user.id,
      mp_preapproval_id: String(payload.id),
      status: payload.status || "pending",
      plan_amount: PRICE_PEN,
      currency: "PEN"
    }, { onConflict: "user_id" });
    if (saveError) {
      console.error("Subscription record save failed", saveError);
      return res.status(500).json({ error: "No se pudo guardar la solicitud de suscripción." });
    }
    return res.status(200).json({ init_point: payload.init_point });
  } catch (error) {
    console.error("Checkout error", error);
    return res.status(500).json({ error: "No se pudo conectar con Mercado Pago." });
  }
}
