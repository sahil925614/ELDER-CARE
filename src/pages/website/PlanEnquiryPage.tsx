import { CalendarCheck, CheckCircle2, CreditCard, LockKeyhole, PhoneCall, ShieldCheck } from 'lucide-react';
import bannerImage from '@/assets/careplan.webp';
import { PageHero } from './components/PageSections';
import { useEffect, useState } from 'react';
import { Link, useOutletContext, useSearchParams } from 'react-router-dom';
import { defaultPlanEnquirySections, type PlanEnquiryPageContent } from '@/features/cms/planEnquiryPage';
import { PlanEnquiryForm } from '@/features/plan-enquiries/PlanEnquiryForm';
import { getCurrencyPreference } from '@/features/plans/currencyPreference';
import { fetchPlanCatalog, type PlanCatalogItem } from '@/features/plans/planCatalog';

const stepIcons = [PhoneCall, CalendarCheck, ShieldCheck, CreditCard];

export function PlanEnquiryPage() {
  const { planEnquiryPage } = useOutletContext<{ planEnquiryPage: PlanEnquiryPageContent | null }>();
  const content = planEnquiryPage?.sections ?? defaultPlanEnquirySections;
  const steps = content.steps.items.map((item, index) => ({ ...item, icon: stepIcons[index] ?? PhoneCall }));
  const [params] = useSearchParams();
  const [plans, setPlans] = useState<PlanCatalogItem[]>([]);
  const [planId, setPlanId] = useState<number | null>(null);
  const [priceId, setPriceId] = useState<number | null>(null);
  const [reference, setReference] = useState('');

  useEffect(() => {
    let active = true;
    void fetchPlanCatalog(getCurrencyPreference()).then((catalog) => {
      if (!active) return;
      setPlans(catalog.plans);
      const slug = params.get('plan');
      const plan = slug ? catalog.plans.find((item) => item.slug === slug) : undefined;
      if (!plan) return;
      const wanted = Number(params.get('price'));
      setPlanId(plan.id);
      setPriceId(plan.prices.find((price) => price.id === wanted)?.id ?? plan.prices[0]?.id ?? null);
    }).catch(() => { /* The form still works without the plan list: the team asks which plan. */ });
    return () => { active = false; };
  // The address decides the starting choice once; later changes are the visitor's own.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Prices follow the currency chosen in the website header, and the enquiry is sent in that currency.
  useEffect(() => {
    let active = true;
    const refresh = () => {
      void fetchPlanCatalog(getCurrencyPreference()).then((catalog) => { if (active) setPlans(catalog.plans); }).catch(() => undefined);
    };
    window.addEventListener('elder-care-currency-changed', refresh);
    return () => { active = false; window.removeEventListener('elder-care-currency-changed', refresh); };
  }, []);

  useEffect(() => { document.title = 'Plan enquiry | Elder Care'; }, []);

  const hero = <PageHero image={planEnquiryPage?.images.banner || bannerImage} imageFallback={bannerImage} imageAlt={content.banner.image_alt}
    label={content.banner.label} title={content.banner.title} text={content.banner.text} />;

  if (reference) {
    return <>
      {hero}
      <section className="mx-auto max-w-3xl py-14 sm:py-20">
        <div role="status" className="rounded-[28px] border border-brand-100 bg-brand-50/60 p-7 text-center sm:p-12">
          <CheckCircle2 className="mx-auto text-primary" size={44} aria-hidden="true" />
          <h2 className="mt-5 text-3xl font-semibold text-brand-900">{content.success.title}</h2>
          <p className="mt-3 text-sm leading-7 text-slate-600">Your reference is <strong className="text-brand-900">{reference}</strong>. {content.success.text}</p>
          <ol className="mt-8 grid gap-4 text-left sm:grid-cols-2">
            {steps.map((step, index) => <li key={step.title} className="flex gap-3 rounded-2xl bg-white p-4">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-primary"><step.icon size={18} aria-hidden="true" /></span>
              <span className="min-w-0"><strong className="block text-sm text-brand-900">{index + 1}. {step.title}</strong><span className="mt-1 block text-xs leading-6 text-slate-600">{step.text}</span></span>
            </li>)}
          </ol>
          <Link to="/plans" className="button-primary mt-8 inline-flex">{content.success.button_label}</Link>
        </div>
      </section>
    </>;
  }

  return <>
    {hero}
    <section className="grid items-start gap-8 py-12 sm:py-16 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-10">
      <div className="min-w-0"><PlanEnquiryForm plans={plans} planId={planId} priceId={priceId} onSelect={(plan, price) => { setPlanId(plan); setPriceId(price); }} onSent={setReference} /></div>
      <aside className="min-w-0 space-y-5 lg:sticky lg:top-28" aria-label="How it works">
        <div className="rounded-[24px] border border-brand-100 bg-white p-6">
          <p className="section-eyebrow">{content.steps.label}</p>
          <ol className="mt-5 space-y-5">
            {steps.map((step, index) => <li key={step.title} className="flex gap-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-primary"><step.icon size={19} aria-hidden="true" /></span>
              <span className="min-w-0"><strong className="block text-sm text-brand-900">{index + 1}. {step.title}</strong><span className="mt-1 block text-xs leading-6 text-slate-600">{step.text}</span></span>
            </li>)}
          </ol>
        </div>
        <div className="flex gap-3 rounded-[24px] border border-brand-100 bg-brand-50/70 p-5 text-sm leading-6 text-slate-600">
          <LockKeyhole size={20} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
          <p><strong className="block text-brand-900">{content.reassurance.title}</strong>{content.reassurance.text}</p>
        </div>
      </aside>
    </section>
  </>;
}
