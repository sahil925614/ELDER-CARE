import { useEffect, useState } from "react";
import { apiRequest } from "@/services/api/client";

interface ContactSettings {
  whatsapp: string | null;
  whatsapp_link: string | null;
}

/** Digits for a wa.me link, taken from the number set in the admin panel. */
function whatsappDigits(contact?: ContactSettings) {
  const fromLink = contact?.whatsapp_link?.match(/(?:wa\.me\/|[?&]phone=)\+?(\d+)/)?.[1];
  return fromLink || String(contact?.whatsapp ?? "").replace(/\D/g, "");
}

/** WhatsApp number from website/settings, refreshed when the tab gets focus again. */
export function useWhatsAppNumber() {
  const [number, setNumber] = useState("");

  useEffect(() => {
    let active = true;
    const refresh = () => {
      void apiRequest<{ settings?: { contact?: ContactSettings } }>("website/settings", { cache: "no-store" })
        .then((data) => {
          if (active && data?.settings) setNumber(whatsappDigits(data.settings.contact));
        })
        .catch(() => { /* Keep the last working number when the API is unavailable. */ });
    };
    refresh();
    window.addEventListener("focus", refresh);
    return () => {
      active = false;
      window.removeEventListener("focus", refresh);
    };
  }, []);

  return number;
}
