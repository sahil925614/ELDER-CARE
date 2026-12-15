import { useEffect, useState } from 'react';
import { apiRequest } from '@/services/api/client';
import type { SeoSettings } from '@/features/seo/settings';

export const defaultPlanEnquirySections = {
  banner: {
    label: 'Plan enquiry', title: 'Tell us about the care you need',
    text: 'Plans are arranged with our care team so they fit your family. Send this short form, we will call you, and only then do you decide and pay.',
    image_alt: 'A caregiver supporting an older person at home',
  },
  steps: {
    label: 'What happens next',
    items: [
      { title: 'We call you', text: 'Our care team phones you to understand the needs and answer your questions.' },
      { title: 'We send your pay link', text: 'If it is a good fit we set up your plan and send the link by email, WhatsApp or SMS.' },
      { title: 'You read the terms', text: 'Log in, read the terms and conditions and accept them.' },
      { title: 'You pay and we begin', text: 'Pay securely online. Your plan starts and care visits can be booked.' },
    ],
  },
  reassurance: {
    title: 'Nothing is charged now',
    text: 'You only pay after we have spoken and you have read the terms. Your details are used only to arrange your care.',
  },
  success: {
    title: 'Thank you. We have your enquiry.',
    text: 'We have sent you a confirmation. Our care team will call you soon.',
    button_label: 'Back to plans',
  },
};
export type PlanEnquirySectionsContent = typeof defaultPlanEnquirySections;
export interface PlanEnquiryPageContent {
  slug: 'plan-enquiry'; name: string; path: '/plans/enquire'; seo: SeoSettings; sections: PlanEnquirySectionsContent; images: { banner: string };
}

export function usePlanEnquiryPageContent(enabled: boolean) {
  const [page, setPage] = useState<PlanEnquiryPageContent | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    let revision = 0;
    const refresh = async () => {
      const current = ++revision;
      try {
        const response = await apiRequest<{ page: PlanEnquiryPageContent }>('website/pages/plan-enquiry');
        if (active && current === revision) setPage(response?.page?.slug === 'plan-enquiry' ? response.page : null);
      } catch { if (active && current === revision) setPage(null); }
    };
    void refresh();
    window.addEventListener('focus', refresh);
    return () => { active = false; window.removeEventListener('focus', refresh); };
  }, [enabled]);
  return enabled ? page : null;
}
