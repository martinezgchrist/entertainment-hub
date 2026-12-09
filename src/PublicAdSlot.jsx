import React, { useEffect, useState } from "react";
import { supabase } from "./lib/supabase";

// Public advertising slot. AdSense is rendered only after an administrator
// supplies a real publisher client and slot ID in the monetization dashboard.
export default function PublicAdSlot({ slotKey, premium = false }) {
  const [slot, setSlot] = useState(null);
  useEffect(() => {
    let active = true;
    if (premium || !supabase) return () => { active = false; };
    supabase.from("ad_slots").select("slot_key,label,enabled,provider,ad_client,ad_slot")
      .eq("slot_key", slotKey).eq("enabled", true).maybeSingle()
      .then(({ data }) => { if (active) setSlot(data || null); });
    return () => { active = false; };
  }, [slotKey, premium]);

  useEffect(() => {
    if (!slot || slot.provider !== "adsense" || !slot.ad_client || !slot.ad_slot) return;
    let active = true;
    const render = () => {
      if (!active || !window.adsbygoogle) return;
      try { window.adsbygoogle.push({}); } catch { /* AdSense may reject a duplicate slot render. */ }
    };
    const existing = document.querySelector('script[data-eh-adsense="true"]');
    if (existing) render();
    else {
      const script = document.createElement("script");
      script.async = true;
      script.crossOrigin = "anonymous";
      script.dataset.ehAdsense = "true";
      script.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + encodeURIComponent(slot.ad_client);
      script.onload = render;
      document.head.appendChild(script);
    }
    return () => { active = false; };
  }, [slot]);

  if (!slot || premium) return null;
  if (slot.provider !== "adsense" || !slot.ad_client || !slot.ad_slot) return null;
  return <aside className="public-ad-slot" aria-label="Publicidad">
    <span>PUBLICIDAD</span>
    <ins className="adsbygoogle" style={{ display: "block", minHeight: 90 }}
      data-ad-client={slot.ad_client} data-ad-slot={slot.ad_slot}
      data-ad-format="auto" data-full-width-responsive="true" />
  </aside>;
}
