import { useEffect, useState } from 'react';
import { fetchPurchaseMode, type PurchaseMode } from './planCatalog';

/** 'enquiry' until the site says otherwise, so a plan never shows a "buy now" button by mistake. */
export function usePurchaseMode(): PurchaseMode {
  const [mode, setMode] = useState<PurchaseMode>('enquiry');
  useEffect(() => {
    let active = true;
    void fetchPurchaseMode().then((value) => { if (active) setMode(value); });
    return () => { active = false; };
  }, []);
  return mode;
}

export function planEnquiryPath(planSlug?: string | null, priceId?: number | null) {
  if (!planSlug) return '/plans/enquire';
  return '/plans/enquire?plan=' + encodeURIComponent(planSlug) + (priceId ? '&price=' + priceId : '');
}
