import { getCurrencyPreference } from '@/features/plans/currencyPreference';
import { useRef, useState, type FormEvent } from 'react';
import { ApiError } from '@/services/api/client';
import { CONTACT_TIMES, submitPlanEnquiry, type ContactTime, type PlanEnquiryPayload } from './planEnquiryApi';

export interface PlanEnquiryState {
  status: 'idle' | 'sending' | 'success' | 'error';
  message: string;
  reference: string;
  errors: Record<string, string>;
}
const initial: PlanEnquiryState = { status: 'idle', message: '', reference: '', errors: {} };

/** Sends the plan enquiry. A retry of the same unchanged form reuses its request id, so a double click or a slow network never makes two enquiries. */
export function usePlanEnquiry(selection: { planId: number | null; priceId: number | null }) {
  const [state, setState] = useState<PlanEnquiryState>(initial);
  const inFlight = useRef(false);
  const attempt = useRef<{ fingerprint: string; id: string } | null>(null);

  const clear = () => { if (!inFlight.current) setState((current) => (current.status === 'error' ? initial : current)); };

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const text = (key: string) => String(fields.get(key) ?? '').trim();
    const age = Number(text('elder_age'));
    const time = text('preferred_contact_time');
    const content: Omit<PlanEnquiryPayload, 'request_id'> = {
      subscription_plan_id: selection.planId, subscription_plan_price_id: selection.priceId, currency: getCurrencyPreference(),
      name: text('name'), email: text('email').toLowerCase(), phone: text('phone'),
      preferred_contact_time: time in CONTACT_TIMES ? (time as ContactTime) : '', preferred_start_date: text('preferred_start_date'),
      relationship: text('relationship'), elder_name: text('elder_name'), elder_age: Number.isFinite(age) && age > 0 ? age : null, elder_gender: text('elder_gender'),
      address: text('address'), city: text('city'), state: text('state'), zip_code: text('zip_code'),
      medical_conditions: text('medical_conditions'), care_needs: text('care_needs'),
      emergency_contact_name: text('emergency_contact_name'), emergency_contact_phone: text('emergency_contact_phone'),
      message: text('message'), consent: fields.has('consent'), website: text('website'),
    };
    const fingerprint = JSON.stringify(content);
    inFlight.current = true;
    setState({ ...initial, status: 'sending' });
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 25000);
    try {
      if (attempt.current?.fingerprint !== fingerprint) attempt.current = { fingerprint, id: crypto.randomUUID() };
      const response = await submitPlanEnquiry({ ...content, request_id: attempt.current.id }, controller.signal);
      if (!response?.reference) throw new Error('Missing enquiry reference');
      setState({ ...initial, status: 'success', reference: response.reference });
      attempt.current = null;
      form.reset();
    } catch (error) {
      const details = error instanceof ApiError ? (error.details as { message?: string; errors?: Record<string, string[]> } | null) : null;
      const errors: Record<string, string> = {};
      if (details?.errors && typeof details.errors === 'object') {
        for (const [key, values] of Object.entries(details.errors)) if (Array.isArray(values) && typeof values[0] === 'string') errors[key] = values[0];
      }
      if (error instanceof ApiError && [409, 422].includes(error.status)) attempt.current = null;
      const message = error instanceof ApiError && error.status === 429
        ? 'You have sent a few enquiries already. Please wait a little and try again.'
        : Object.keys(errors).length ? 'Please check the highlighted fields.' : 'We could not send your enquiry. Please check your connection and try again.';
      setState({ ...initial, status: 'error', errors, message });
      const key = Object.keys(errors)[0];
      const input = key ? form.elements.namedItem(key) : null;
      if (input instanceof HTMLElement) input.focus();
    } finally { window.clearTimeout(timeout); inFlight.current = false; }
  }

  return { state, submit, clear, reset: () => setState(initial) };
}
