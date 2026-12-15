import { ArrowUpRight, Check, Minus, Star } from "lucide-react";
import { useEffect, useRef, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import type { PlanCatalogItem, PlanPrice, PurchaseMode } from "@/features/plans/planCatalog";
import { allowanceText, money, monthlyRate } from "@/features/plans/pricing";
import { planEnquiryPath } from "@/features/plans/usePurchaseMode";
import "./MembershipPlans.css";
import "./PlanComparison.css";

const accent = (plan: PlanCatalogItem) => (plan.highlight_color ? ({ "--accent": plan.highlight_color } as CSSProperties) : undefined);

/** "Care Prime" is a light "Care" followed by the coloured italic "PRIME", like the plan cards. */
function PlanName({ name }: { name: string }) {
  const [first, ...rest] = name.trim().split(/\s+/);
  return rest.length
    ? <><span className="membership-lead">{first} </span><span className="membership-tail">{rest.join(" ")}</span></>
    : <span className="membership-tail">{first}</span>;
}

function Tick() {
  return <span className="pc-tick" role="img" aria-label="Included"><Check size={17} strokeWidth={2.6} /></span>;
}

function Dash() {
  return <span className="pc-dash" role="img" aria-label="Not included"><Minus size={17} strokeWidth={2.4} /></span>;
}

function Price({ price }: { price?: PlanPrice }) {
  if (!price) return <p className="pc-price"><span>Pricing coming soon</span></p>;
  const months = price.duration_months + (price.free_months || 0);
  return (
    <>
      <p className="pc-price"><strong>{money(monthlyRate(price), price.currency)}</strong><span> / month</span></p>
      {months > 1 && <small className="pc-bill">{money(price.price, price.currency)} for {price.duration_months}{price.free_months ? " + " + price.free_months + " free" : ""} months</small>}
    </>
  );
}

/** What each plan gives, side by side: price, the visits and services with how many, and the other benefits. */
export function PlanComparison({
  plans, currentSlug, durationLabel, purchaseMode,
}: {
  plans: PlanCatalogItem[];
  currentSlug: string;
  durationLabel: string;
  purchaseMode: PurchaseMode;
}) {
  const slider = useRef<HTMLDivElement>(null);
  // On phones the slider opens on the plan being viewed, with its neighbours peeking in.
  useEffect(() => {
    const track = slider.current;
    const card = track?.querySelector<HTMLElement>('[data-here="true"]');
    if (track && card) track.scrollLeft = card.offsetLeft - (track.clientWidth - card.offsetWidth) / 2;
  }, [plans.length, currentSlug]);

  if (plans.length < 2) return null;

  // Every service any plan includes, in the order they first appear, so a plan that lacks one shows a dash.
  const serviceNames: string[] = [];
  for (const plan of plans) {
    for (const service of plan.services) {
      if (!serviceNames.some((name) => name.toLowerCase() === service.name.toLowerCase())) serviceNames.push(service.name);
    }
  }
  const serviceOf = (plan: PlanCatalogItem, name: string) =>
    plan.services.find((service) => service.name.toLowerCase() === name.toLowerCase());
  const priceOf = (plan: PlanCatalogItem) => plan.prices.find((price) => price.label === durationLabel) ?? plan.prices[0];
  const ctaFor = (plan: PlanCatalogItem) => {
    const price = priceOf(plan);
    if (plan.slug === currentSlug) {
      return (
        <Link to={purchaseMode === "direct" && price ? `/customer/checkout?plan=${encodeURIComponent(plan.slug)}&price=${price.id}` : planEnquiryPath(plan.slug, price?.id)} className="membership-cta">
          {purchaseMode === "direct" ? "Choose this plan" : "Enquire now"}<ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      );
    }
    return (
      <Link to={"/plans/" + plan.slug + (durationLabel ? "?duration=" + encodeURIComponent(durationLabel) : "")} className="button-outline w-full justify-center text-sm">
        View {plan.name}<ArrowUpRight size={16} aria-hidden="true" />
      </Link>
    );
  };
  const pill = (plan: PlanCatalogItem) => {
    const here = plan.slug === currentSlug;
    const text = here ? "You are viewing" : plan.is_featured ? "Most popular" : "";
    return <span className="pc-pill" data-here={here} data-empty={!text}>{plan.is_featured && !here && <Star size={12} fill="currentColor" aria-hidden="true" />}{text || "Plan"}</span>;
  };

  const group = "bg-brand-900 px-5 py-3 text-left text-sm font-semibold uppercase tracking-[0.14em] text-white";
  const rowLabel = "sticky left-0 z-10 w-[220px] min-w-[190px] border-t border-brand-100 bg-white px-5 py-4 text-left text-[15px] font-semibold text-brand-900";

  return (
    <section className="pb-16 pt-6 sm:pb-20" aria-labelledby="plan-compare-title">
      <div className="mx-auto max-w-2xl text-center">
        <p className="section-eyebrow">Compare plans</p>
        <h2 id="plan-compare-title" className="section-title">Find the plan that fits your family.</h2>
        <p className="mt-4 text-base leading-8 text-slate-600">
          See exactly what each plan includes{durationLabel ? ", priced for " + durationLabel.toLowerCase() : ""}.
          A tick means it is included. A dash means it is not part of that plan.
        </p>
      </div>

      {/* Tablet and desktop: one table */}
      <div className="mt-10 hidden overflow-x-auto rounded-[28px] border border-brand-100 bg-white shadow-[0_18px_50px_-30px_rgba(23,107,103,0.45)] md:block" tabIndex={0} role="region" aria-label="Plan comparison table">
        <table className="w-full min-w-[860px] border-collapse">
          <caption className="sr-only">Comparison of care plans: price, included services and benefits</caption>
          <thead>
            <tr>
              <th scope="col" className="sticky left-0 z-10 w-[220px] min-w-[190px] bg-white px-5 py-6 text-left align-bottom">
                <span className="text-sm font-semibold uppercase tracking-[0.14em] text-slate-500">What you get</span>
              </th>
              {plans.map((plan) => (
                <th key={plan.id} scope="col" className={"pc-col pc-head" + (plan.slug === currentSlug ? " pc-tint" : "")} style={accent(plan)}>
                  {pill(plan)}
                  <span className="pc-name block"><PlanName name={plan.name} /></span>
                  <Price price={priceOf(plan)} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {serviceNames.length > 0 && <tr><th scope="colgroup" colSpan={plans.length + 1} className={group}>Visits and services</th></tr>}
            {serviceNames.map((name, index) => (
              <tr key={name} className={index % 2 ? "bg-slate-50/70" : ""}>
                <th scope="row" className={rowLabel + (index % 2 ? " !bg-slate-50" : "")}>{name}</th>
                {plans.map((plan) => {
                  const service = serviceOf(plan, name);
                  return (
                    <td key={plan.id} className={"pc-col border-t border-brand-100 px-3 py-4 text-center" + (plan.slug === currentSlug ? " pc-tint" : "")} style={accent(plan)}>
                      <span className="mx-auto inline-flex flex-col items-center gap-1.5">
                        {service ? <Tick /> : <Dash />}
                        {service && <span className="text-sm font-semibold text-brand-900">{allowanceText(service)}</span>}
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}

            <tr><th scope="colgroup" colSpan={plans.length + 1} className={group}>Also included in the plan</th></tr>
            <tr>
              <th scope="row" className={rowLabel}>Benefits</th>
              {plans.map((plan) => (
                <td key={plan.id} className={"pc-col border-t border-brand-100 px-4 py-4 align-top" + (plan.slug === currentSlug ? " pc-tint" : "")} style={accent(plan)}>
                  {plan.features.length ? (
                    <ul className="space-y-2.5">
                      {plan.features.map((feature) => (
                        <li key={feature.title} className="flex items-start gap-2 text-[15px] leading-6 text-slate-700">
                          <Check size={17} strokeWidth={2.6} className="mt-1 shrink-0" style={{ color: "var(--plan)" }} aria-hidden="true" /><span>{feature.title}</span>
                        </li>
                      ))}
                    </ul>
                  ) : <span className="block text-center"><Dash /></span>}
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row" className={rowLabel}><span className="text-sm font-normal text-slate-500">Ready? Pick a plan.</span></th>
              {plans.map((plan) => (
                <td key={plan.id} className={"pc-col border-t border-brand-100 px-3 py-5 text-center" + (plan.slug === currentSlug ? " pc-tint" : "")} style={accent(plan)}>{ctaFor(plan)}</td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>

      {/* Phones: one clear card per plan */}
      <p className="mt-6 text-center text-sm font-medium text-slate-500 md:hidden">Swipe to compare plans</p>
      <div ref={slider} className="pc-slider mt-3 md:hidden" role="region" aria-label="Plan comparison, swipe sideways">
        {plans.map((plan) => (
          <article key={plan.id} className="pc-col pc-card" data-here={plan.slug === currentSlug} style={accent(plan)}>
            <header className="pc-head">
              {pill(plan)}
              <h3 className="pc-name"><PlanName name={plan.name} /></h3>
              <Price price={priceOf(plan)} />
            </header>
            {serviceNames.length > 0 && <p className="pc-sub">Visits and services</p>}
            <ul className="pc-list">
              {serviceNames.map((name) => {
                const service = serviceOf(plan, name);
                return (
                  <li key={name} data-off={!service}>
                    <span>{name}{service && <small>{allowanceText(service)}</small>}</span>
                    {service ? <Tick /> : <Dash />}
                  </li>
                );
              })}
            </ul>
            {plan.features.length > 0 && (
              <>
                <p className="pc-sub">Also included</p>
                <ul className="pc-list pc-benefits">
                  {plan.features.map((feature) => (
                    <li key={feature.title}><Check size={18} strokeWidth={2.6} className="mt-1 shrink-0" style={{ color: "var(--plan)" }} aria-hidden="true" /><span>{feature.title}</span></li>
                  ))}
                </ul>
              </>
            )}
            <div className="mt-auto px-4 pb-5 pt-3">{ctaFor(plan)}</div>
          </article>
        ))}
      </div>

      <p className="mt-6 text-center text-sm leading-7 text-slate-500">
        Final charges are confirmed with our care team before anything is paid.{" "}
        <Link to="/plans" className="font-semibold text-primary hover:underline">See all plans</Link>
      </p>
    </section>
  );
}
