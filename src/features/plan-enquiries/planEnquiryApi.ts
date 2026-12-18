import { apiRequest } from '@/services/api/client';

export const CONTACT_TIMES = { anytime: 'Any time', morning: 'Morning (9am - 12pm)', afternoon: 'Afternoon (12pm - 4pm)', evening: 'Evening (4pm - 8pm)' } as const;
export type ContactTime = keyof typeof CONTACT_TIMES;

export interface PlanEnquiryPayload {
  request_id: string;
  currency?: 'INR' | 'USD';
  subscription_plan_id: number | null;
  subscription_plan_price_id: number | null;
  name: string;
  email: string;
  phone: string;
  preferred_contact_time: ContactTime | '';
  preferred_start_date: string;
  relationship: string;
  elder_name: string;
  elder_age: number | null;
  elder_gender: string;
  address: string;
  city: string;
  state: string;
  zip_code: string;
  medical_conditions: string;
  care_needs: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  message: string;
  consent: boolean;
  website: string;
}

export function submitPlanEnquiry(payload: PlanEnquiryPayload, signal?: AbortSignal) {
  return apiRequest<{ reference: string; message: string }>('website/plan-enquiries', { method: 'POST', signal, body: JSON.stringify(payload) });
}

/** A plan the care team accepted after an enquiry: the customer reads the terms, accepts them, then pays. */
export interface PlanOffer {
  id: number;
  subscription_number: string;
  plan_name: string | null;
  elder_name: string | null;
  start_date: string | null;
  end_date: string | null;
  total_months: number;
  payment_status: string;
  requires_terms: boolean;
  terms_accepted: boolean;
  terms_accepted_at: string | null;
  amount: number;
  currency: string;
  formatted_amount: string;
  invoice: { id: number; invoice_number: string } | null;
}

export interface PlanTerms { version: number; title: string; body: string; updated_at: string | null }

export async function fetchPlanOffers() {
  const response = await apiRequest<{ offers: PlanOffer[] }>('customer/plan-offers');
  return response?.offers ?? [];
}

export async function fetchPlanOffer(id: number) {
  return apiRequest<{ offer: PlanOffer; terms: PlanTerms }>('customer/plan-offers/' + id);
}

export async function acceptPlanTerms(id: number, version: number) {
  return apiRequest<{ message: string; offer: PlanOffer }>('customer/plan-offers/' + id + '/accept-terms', {
    method: 'POST',
    body: JSON.stringify({ version, agree: true }),
  });
}
