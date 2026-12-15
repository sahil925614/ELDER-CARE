import { ArrowUpRight, CircleAlert, LoaderCircle } from 'lucide-react';
import { useEffect, useMemo, type ReactNode } from 'react';
import { PhoneInput } from '@/components/common/PhoneInput';
import { getStoredCustomer } from '@/features/auth/customerSession';
import type { PlanCatalogItem } from '@/features/plans/planCatalog';
import { money } from '@/features/plans/pricing';
import { EnquiryHoneypot } from '@/features/enquiries/EnquiryFeedback';
import { CONTACT_TIMES } from './planEnquiryApi';
import { usePlanEnquiry } from './usePlanEnquiry';

const input = 'mt-2 w-full rounded-xl border border-brand-100 bg-white px-4 py-3 text-base font-normal text-slate-800 transition-colors hover:border-brand-200';
const relations = ['Myself', 'Mother', 'Father', 'Spouse', 'Parent-in-law', 'Grandparent', 'Relative', 'Friend', 'Other'];

function Section({ number, title, text, children }: { number: number; title: string; text: string; children: ReactNode }) {
  return <fieldset className="min-w-0 rounded-[24px] border border-brand-100 bg-white p-5 sm:p-7">
    <legend className="sr-only">{title}</legend>
    <div className="flex items-start gap-4">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-white" aria-hidden="true">{number}</span>
      <div className="min-w-0"><h2 className="text-xl font-semibold text-brand-900">{title}</h2><p className="mt-1 text-sm leading-6 text-slate-600">{text}</p></div>
    </div>
    <div className="mt-6 space-y-5">{children}</div>
  </fieldset>;
}

export function PlanEnquiryForm({ plans, planId, priceId, onSelect, onSent }: {
  plans: PlanCatalogItem[];
  planId: number | null;
  priceId: number | null;
  onSelect: (planId: number | null, priceId: number | null) => void;
  onSent: (reference: string) => void;
}) {
  const { state, submit, clear } = usePlanEnquiry({ planId, priceId });
  const customer = useMemo(() => getStoredCustomer(), []);
  const sending = state.status === 'sending';
  useEffect(() => {
    if (state.status === 'success' && state.reference) onSent(state.reference);
  }, [state.status, state.reference, onSent]);
  const plan = plans.find((item) => item.id === planId) ?? null;
  const field = (name: string) => ({ name, id: 'pe-' + name, 'aria-invalid': Boolean(state.errors[name]), 'aria-describedby': state.errors[name] ? 'pe-' + name + '-error' : undefined });
  const error = (name: string) => state.errors[name] ? <span id={'pe-' + name + '-error'} className="mt-2 block text-sm font-normal text-red-700">{state.errors[name]}</span> : null;
  const label = 'block min-w-0 text-sm font-semibold text-brand-900';
  const optional = <span className="font-normal text-slate-500">(optional)</span>;

  return <form onSubmit={submit} onChange={clear} className="relative space-y-6" aria-busy={sending}>
    <EnquiryHoneypot />
    <fieldset disabled={sending} className="min-w-0 space-y-6">
      <div className="rounded-[24px] border border-brand-100 bg-brand-50/60 p-5 sm:p-7">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">The plan you are asking about</p>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <label className={label}>Plan
            <select value={planId ?? ''} className={input} onChange={(event) => {
              const next = plans.find((item) => item.id === Number(event.target.value)) ?? null;
              onSelect(next?.id ?? null, next?.prices[0]?.id ?? null);
            }}>
              <option value="">Not sure yet, help me choose</option>
              {plans.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
          <label className={label}>Duration
            <select value={priceId ?? ''} disabled={!plan || plan.prices.length === 0} className={input} onChange={(event) => onSelect(planId, event.target.value ? Number(event.target.value) : null)}>
              {plan ? plan.prices.map((price) => <option key={price.id} value={price.id}>{price.duration_months} {price.duration_months === 1 ? 'month' : 'months'}{price.free_months ? ' + ' + price.free_months + ' free' : ''} - {money(price.price, price.currency)}</option>) : <option value="">Choose a plan first</option>}
            </select>
          </label>
        </div>
        <p className="mt-3 text-xs leading-6 text-slate-600">Nothing is charged now. Our care team will call you first to talk it through.</p>
      </div>

      <Section number={1} title="Your details" text="So our team can reach you. We will call you before anything is arranged.">
        <div className="grid gap-5 sm:grid-cols-2">
          <label className={label}>Your name<input {...field('name')} autoComplete="name" required minLength={2} maxLength={100} defaultValue={customer?.name ?? ''} className={input} />{error('name')}</label>
          <label className={label}>Email<input {...field('email')} type="email" autoComplete="email" required maxLength={254} defaultValue={customer?.email ?? ''} className={input} />{error('email')}</label>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <label className={label}>Phone number<PhoneInput name="phone" required defaultValue={customer?.phone ?? ''} className={input} />{error('phone')}<span className="mt-2 block text-xs font-normal text-slate-500">Our team will call you on this number.</span></label>
          <label className={label}>Best time to call
            <select {...field('preferred_contact_time')} defaultValue="anytime" className={input}>{Object.entries(CONTACT_TIMES).map(([key, text]) => <option key={key} value={key}>{text}</option>)}</select>{error('preferred_contact_time')}
          </label>
        </div>
        <label className={label + ' sm:max-w-xs'}>When would you like to start? {optional}<input {...field('preferred_start_date')} type="date" min={new Date().toISOString().slice(0, 10)} className={input} />{error('preferred_start_date')}</label>
      </Section>

      <Section number={2} title="About the elder" text="Tell us who the care is for. A few details help us suggest the right plan.">
        <div className="grid gap-5 sm:grid-cols-2">
          <label className={label}>Elder's full name<input {...field('elder_name')} required minLength={2} maxLength={100} className={input} />{error('elder_name')}</label>
          <label className={label}>Who is this for you?
            <select {...field('relationship')} defaultValue="" className={input}><option value="">Choose</option>{relations.map((item) => <option key={item} value={item}>{item}</option>)}</select>{error('relationship')}
          </label>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <label className={label}>Age {optional}<input {...field('elder_age')} type="number" min={1} max={120} inputMode="numeric" className={input} />{error('elder_age')}</label>
          <label className={label}>Gender {optional}
            <select {...field('elder_gender')} defaultValue="" className={input}><option value="">Prefer not to say</option><option>Female</option><option>Male</option><option>Other</option></select>{error('elder_gender')}
          </label>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <label className={label}>City<input {...field('city')} autoComplete="address-level2" required maxLength={100} className={input} />{error('city')}</label>
          <label className={label}>Pincode {optional}<input {...field('zip_code')} autoComplete="postal-code" maxLength={20} className={input} />{error('zip_code')}</label>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <label className={label}>Address {optional}<input {...field('address')} autoComplete="street-address" maxLength={255} className={input} />{error('address')}</label>
          <label className={label}>State {optional}<input {...field('state')} autoComplete="address-level1" maxLength={100} className={input} />{error('state')}</label>
        </div>
        <label className={label}>Health conditions {optional}<textarea {...field('medical_conditions')} rows={3} maxLength={2000} className={input + ' resize-y'} placeholder="For example diabetes, blood pressure, recent surgery" />{error('medical_conditions')}</label>
        <label className={label}>What care do you need? {optional}<textarea {...field('care_needs')} rows={3} maxLength={2000} className={input + ' resize-y'} placeholder="For example help with walking, regular nurse visits, doctor consultations" />{error('care_needs')}</label>
        <div className="grid gap-5 sm:grid-cols-2">
          <label className={label}>Emergency contact name {optional}<input {...field('emergency_contact_name')} maxLength={100} className={input} />{error('emergency_contact_name')}</label>
          <label className={label}>Emergency contact phone {optional}<PhoneInput name="emergency_contact_phone" className={input} />{error('emergency_contact_phone')}</label>
        </div>
      </Section>

      <Section number={3} title="Anything else?" text="Add anything you would like us to know before we call.">
        <label className={label}>Message {optional}<textarea {...field('message')} rows={4} maxLength={2000} className={input + ' resize-y'} />{error('message')}</label>
        <div><label className="flex items-start gap-3 text-sm leading-6 text-slate-600"><input {...field('consent')} type="checkbox" required className="mt-1 size-4 shrink-0 accent-primary" /><span className="min-w-0">I agree to be contacted about this enquiry by phone, WhatsApp, SMS or email.</span></label>{error('consent')}</div>
        <button type="submit" className="button-primary w-full disabled:cursor-wait disabled:opacity-60" disabled={sending}>
          {sending ? <LoaderCircle size={18} className="shrink-0 animate-spin" aria-hidden="true" /> : <ArrowUpRight size={18} className="shrink-0" aria-hidden="true" />}{sending ? 'Sending...' : 'Send my enquiry'}
        </button>
        {state.status === 'error' && <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-200 bg-white p-4 text-sm leading-6 text-red-700"><CircleAlert size={18} className="mt-0.5 shrink-0" aria-hidden="true" /><p>{state.message}</p></div>}
      </Section>
    </fieldset>
  </form>;
}
