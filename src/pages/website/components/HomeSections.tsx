import { useEffect, useMemo, useState } from "react";
import { SiteLoader } from "@/components/common/SiteLoader";
import "./HomePlansCarousel.css";
import { AddOnServiceSlider } from "./AddOnServiceSlider";
import { HomeServicesSlider } from "./HomeServicesSlider";
import { Link, useOutletContext } from "react-router-dom";
import { apiRequest } from "@/services/api/client";
import type { HomePageContent } from "@/features/cms/websitePages";
import {
  defaultHomeSections,
  type HomeService,
} from "@/features/cms/homeSections";
import {
  fetchPlanCatalog,
  type PlanCatalogItem,
} from "@/features/plans/planCatalog";
import { getCurrencyPreference } from "@/features/plans/currencyPreference";
import { periodLabel } from "@/features/plans/pricing";
import { useServiceCatalogue } from "@/features/cms/servicesPage";
import { MembershipPlanCard } from "./MembershipPlanCard";
import {
  ArrowUpRight,
  HeartHandshake,
  House,
  CalendarDays,
  Layers,
  CreditCard,
  Heart,
  UserRound,
  ChevronDown,
  ShieldCheck,
  CalendarCheck,
  MessageCircle,
  Search,
  Globe,
  Hospital,
  Activity,
} from "lucide-react";
// import careImage from '@/assets/care-hero.png'
import elderCare from "@/assets/elder-care.webp";

function SectionHeading({
  label,
  title,
  text,
}: {
  label: string;
  title: string;
  text?: string;
}) {
  return (
    <>
      <p className="section-eyebrow">{label}</p>
      <h2 className="section-title">{title}</h2>
      {text && (
        <p className="mt-5 max-w-2xl leading-7 text-slate-600">{text}</p>
      )}
    </>
  );
}

// Same wording as the duration selector on the Plans page.
const plansDurationText = {
  label: "Billing period",
  help: "The price on every plan card updates for the period you choose.",
};

// "Who it's for" cards. This text is not managed from the admin panel yet.
const audiences = [
  {
    icon: Globe,
    title: "NRI sons and daughters",
    text: "Living abroad and wanting a trusted team on the ground, with clear updates you can see from anywhere.",
  },
  {
    icon: House,
    title: "Seniors living independently",
    text: "Parents who want to stay in their own home, with a safety net of regular check-ins and help on call.",
  },
  {
    icon: Hospital,
    title: "Recovering after hospital",
    text: "Elders back home after surgery or a hospital stay who need nursing, physiotherapy and follow-ups.",
  },
  {
    icon: Activity,
    title: "Living with long-term conditions",
    text: "Parents managing diabetes, blood pressure, heart or joint issues who need regular monitoring.",
  },
];

export function HomeSections() {
  const { homePage } = useOutletContext<{ homePage: HomePageContent | null }>();
  const content = homePage?.sections ?? defaultHomeSections;
  const careHighlights = content.highlights.items.map((item, index) => ({
    ...item,
    icon:
      [Heart, UserRound, House, HeartHandshake, ShieldCheck, CalendarCheck][
        index
      ] || Heart,
  }));
  const [services, setServices] = useState<HomeService[]>([]);
  const [servicesLoading, setServicesLoading] = useState(true);
  const [servicesError, setServicesError] = useState("");
  const [plansLoading, setPlansLoading] = useState(true);
  const [plansError, setPlansError] = useState("");
  const [dynamicPlans, setDynamicPlans] = useState<PlanCatalogItem[]>([]);
  const [preferredDuration, setPreferredDuration] = useState<number | null>(
    null,
  );
  const [currency, setCurrency] = useState(() => getCurrencyPreference());
  // Add-ons are the website's services: any member with an active plan can request any of them.
  const serviceCatalogue = useServiceCatalogue();
  const addonServices = useMemo(
    () =>
      serviceCatalogue.services.map((service) => ({
        id: service.id,
        name: service.name,
        slug: service.slug,
        description: service.text,
        category: service.category_name,
      })),
    [serviceCatalogue.services],
  );
  // Same duration logic as the Plans page: every duration offered by any plan,
  // defaulting to the shortest one.
  const planDurations = Array.from(
    new Set(
      dynamicPlans.flatMap((plan) =>
        plan.prices.map((price) => price.duration_months),
      ),
    ),
  ).sort((a, b) => a - b);
  const selectedDuration =
    preferredDuration !== null && planDurations.includes(preferredDuration)
      ? preferredDuration
      : (planDurations[0] ?? null);
  useEffect(() => {
    let active = true;
    let revision = 0;
    const refresh = () => {
      const current = ++revision;
      setPlansLoading(true);
      setPlansError("");
      void fetchPlanCatalog(currency)
        .then((data) => {
          if (active && current === revision) setDynamicPlans(data.plans);
        })
        .catch(() => {
          if (active && current === revision) {
            setPlansError(
              "Care plans could not be loaded. Please try again later.",
            );
          }
        })
        .finally(() => {
          if (active && current === revision) setPlansLoading(false);
        });
    };
    refresh();
    window.addEventListener("focus", refresh);
    return () => {
      active = false;
      window.removeEventListener("focus", refresh);
    };
  }, [currency]);

  useEffect(() => {
    let active = true;
    let revision = 0;
    const refresh = () => {
      const current = ++revision;
      setServicesLoading(true);
      setServicesError("");
      // Full service catalogue (not only the 4 home-services), each card
      // linking to its own service page instead of the enquiry form.
      void apiRequest<{ services: Array<{ id: number; name: string; slug: string; text: string; image_url: string | null; image_alt?: string | null; icon?: string | null; highlights?: string[] }> }>("website/services")
        .then((data) => {
          if (active && current === revision)
            setServices(
              (data?.services ?? []).map((service) => ({
                id: service.id,
                name: service.name,
                text: service.text,
                image_url: service.image_url,
                image_alt: service.image_alt ?? null,
                icon: service.icon ?? null,
                slug: service.slug,
                highlights: service.highlights ?? [],
                url: "/services/" + encodeURIComponent(service.slug),
              })),
            );
        })
        .catch(() => {
          if (active && current === revision) {
            setServicesError(
              "Services could not be loaded. Please try again later.",
            );
          }
        })
        .finally(() => {
          if (active && current === revision) setServicesLoading(false);
        });
    };
    refresh();
    window.addEventListener("focus", refresh);
    return () => {
      active = false;
      window.removeEventListener("focus", refresh);
    };
  }, []);

  useEffect(() => {
    const syncCurrency = () => setCurrency(getCurrencyPreference());
    window.addEventListener("elder-care-currency-changed", syncCurrency);
    return () =>
      window.removeEventListener("elder-care-currency-changed", syncCurrency);
  }, []);

  return (
    <div className="home-dynamic-content">
      <section className="page-container border-b border-brand-100 py-9">
        <div className="care-ticker">
          <div className="care-ticker-track">
            {/* First set */}
            {careHighlights.map(({ icon: Icon, title, text }, index) => (
              <div key={`first-${index}`} className="care-ticker-item">
                <span className="icon-bubble">
                  <Icon size={23} strokeWidth={1.5} aria-hidden="true" />
                </span>

                <div>
                  <p className="whitespace-nowrap text-sm font-semibold text-brand-900">
                    {title}
                  </p>

                  <p className="mt-1 whitespace-nowrap text-sm text-slate-500">
                    {text}
                  </p>
                </div>
              </div>
            ))}

            {/* Duplicate set for infinite animation */}
            {careHighlights.map(({ icon: Icon, title, text }, index) => (
              <div
                key={`second-${index}`}
                className="care-ticker-item"
                aria-hidden="true"
              >
                <span className="icon-bubble">
                  <Icon size={23} strokeWidth={1.5} aria-hidden="true" />
                </span>

                <div>
                  <p className="whitespace-nowrap text-sm font-semibold text-brand-900">
                    {title}
                  </p>

                  <p className="mt-1 whitespace-nowrap text-sm text-slate-500">
                    {text}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section-space overflow-hidden bg-brand-50">
        <div className="page-container">
          <div className="grid items-center gap-12 lg:grid-cols-[0.92fr_1.08fr] lg:gap-20">
            {/* ==================================================
          LEFT — IMAGE
      =================================================== */}
            <div className="relative">
              {/* Decorative shape behind image */}
              <div
                aria-hidden="true"
                className="absolute -left-8 -top-8 size-36 rounded-full border border-brand-200/70"
              />

              <div
                aria-hidden="true"
                className="absolute -bottom-8 right-4 size-28 rounded-full bg-brand-100"
              />

              {/* Image */}
              <div className="relative overflow-hidden rounded-[32px] bg-white">
                <img
                  src={content.approach.image_url || elderCare}
                  loading="lazy"
                  alt={content.approach.image_alt}
                  onError={(event) => {
                    if (
                      event.currentTarget.src !==
                      new URL(elderCare, window.location.href).href
                    )
                      event.currentTarget.src = elderCare;
                  }}
                  className="aspect-[5/4] w-full object-cover object-[80%_center] transition-transform duration-700 hover:scale-[1.02]"
                />

                {/* Very subtle image gradient */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-brand-900/15 via-transparent to-transparent"
                />

                {/* Small label over image */}
                <div className="absolute left-5 top-5 rounded-full border border-white/40 bg-white/90 px-4 py-2 backdrop-blur-sm">
                  <span className="flex items-center gap-2 text-xs font-semibold text-brand-900">
                    <span className="size-2 rounded-full bg-primary" />
                    {content.approach.image_badge}
                  </span>
                </div>
              </div>

              {/* Floating connection card */}
              <div className="relative z-10 -mt-12 ml-auto mr-5 flex max-w-[340px] items-center gap-4 rounded-[20px] border border-brand-100 bg-white p-5 shadow-[0_16px_40px_rgba(20,127,121,0.10)] sm:mr-[-18px]">
                <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-50 text-primary">
                  <HeartHandshake
                    size={24}
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                </span>

                <div>
                  <p className="text-sm font-semibold text-brand-900">
                    {content.approach.image_title}
                  </p>

                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    {content.approach.image_text}
                  </p>
                </div>
              </div>
            </div>

            {/* ==================================================
          RIGHT — CONTENT
      =================================================== */}
            <div className="lg:pl-3">
              <SectionHeading {...content.approach} />

              {/* ==================================================
            BENEFITS
        =================================================== */}
              <div className="mt-9 divide-y divide-brand-100 border-y border-brand-100">
                {/* Benefit 01 */}
                <div className="group flex gap-5 py-5">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white text-xs font-semibold text-primary transition-colors group-hover:bg-primary group-hover:text-white">
                    01
                  </span>

                  <div>
                    <h3 className="text-sm font-semibold text-brand-900">
                      {content.approach.items[0].title}
                    </h3>

                    <p className="mt-1.5 text-sm leading-6 text-slate-500">
                      {content.approach.items[0].text}
                    </p>
                  </div>
                </div>

                {/* Benefit 02 */}
                <div className="group flex gap-5 py-5">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white text-xs font-semibold text-primary transition-colors group-hover:bg-primary group-hover:text-white">
                    02
                  </span>

                  <div>
                    <h3 className="text-sm font-semibold text-brand-900">
                      {content.approach.items[1].title}
                    </h3>

                    <p className="mt-1.5 text-sm leading-6 text-slate-500">
                      {content.approach.items[1].text}
                    </p>
                  </div>
                </div>

                {/* Benefit 03 */}
                <div className="group flex gap-5 py-5">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white text-xs font-semibold text-primary transition-colors group-hover:bg-primary group-hover:text-white">
                    03
                  </span>

                  <div>
                    <h3 className="text-sm font-semibold text-brand-900">
                      {content.approach.items[2].title}
                    </h3>

                    <p className="mt-1.5 text-sm leading-6 text-slate-500">
                      {content.approach.items[2].text}
                    </p>
                  </div>
                </div>
              </div>

              {/* ==================================================
            CTA
        =================================================== */}
              <div className="mt-8 flex flex-wrap items-center gap-6">
                <Link
                  to={content.approach.button_url}
                  className="button-primary group"
                >
                  {content.approach.button_label}
                  <ArrowUpRight
                    size={17}
                    className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>

                <p className="max-w-[220px] text-xs leading-5 text-slate-500">
                  {content.approach.button_note}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section-space" aria-labelledby="audience-heading">
        <div className="page-container">
          <div className="mx-auto max-w-3xl text-center">
            <p className="section-eyebrow">Who it's for</p>
            <h2 id="audience-heading" className="section-title">
              Built for families who care from afar
            </h2>
            <p className="mt-5 leading-7 text-slate-600">
              If any of these sound like your family, MEDindus was made for you.
            </p>
          </div>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {audiences.map(({ icon: Icon, title, text }) => (
              <article
                key={title}
                className="rounded-[20px] border border-brand-100 bg-white p-6 transition duration-300 hover:-translate-y-1 hover:shadow-[0_16px_40px_rgba(20,127,121,0.10)]"
              >
                <span className="grid size-12 place-items-center rounded-2xl bg-brand-50 text-primary">
                  <Icon size={22} strokeWidth={1.6} aria-hidden="true" />
                </span>
                <h3 className="mt-5 text-lg font-semibold leading-snug text-brand-900">
                  {title}
                </h3>
                <p className="mt-3 text-sm leading-6 text-slate-600">{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section-space">
        <div className="page-container">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-xl">
              <SectionHeading {...content.services} />
            </div>
            <Link to={content.services.button_url} className="text-link">
              {content.services.button_label} <ArrowUpRight size={18} />
            </Link>
          </div>
          {/* Loader only on the first load; background refreshes keep the cards. */}
          {servicesLoading && !services.length && <SiteLoader label="Loading services..." className="mt-10" />}
          {!servicesLoading && !services.length && (
            <p role="status" className="mt-10 text-sm text-slate-600">
              {servicesError || "No services are currently available."}
            </p>
          )}
          {services.length > 0 && <HomeServicesSlider services={services} itemLabel={content.services.item_label} />}
        </div>
      </section>

      <section className="section-space bg-brand-50">
        <div className="page-container">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-xl">
              <SectionHeading {...content.plans} />
            </div>

            <div className="flex flex-col gap-5 lg:items-end">
              {planDurations.length > 0 && (
                <div className="lg:flex lg:max-w-sm lg:flex-col lg:items-end lg:text-right">
                  <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                    {plansDurationText.label}
                  </p>
                  <div
                    role="group"
                    aria-label="Preferred subscription duration"
                    className="membership-period"
                  >
                    {planDurations.map((value) => (
                      <button
                        type="button"
                        key={value}
                        aria-pressed={selectedDuration === value}
                        onClick={() => setPreferredDuration(value)}
                      >
                        {periodLabel(value)}
                      </button>
                    ))}
                  </div>
                  <p className="mt-3 text-xs leading-5 text-slate-500">
                    {plansDurationText.help}
                  </p>
                </div>
              )}

              <Link
                to={content.plans.button_url}
                className="group inline-flex w-fit items-center gap-2 text-sm font-semibold text-primary"
              >
                {content.plans.button_label}
                <ArrowUpRight
                  size={17}
                  className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </div>

          <div className="mt-12">
            {/* Loader only on the first load; background refreshes keep the cards. */}
            {plansLoading && !dynamicPlans.length && <SiteLoader label="Loading care plans..." />}
            {!plansLoading && !dynamicPlans.length && (
              <p role="status" className="rounded-[24px] border border-brand-100 bg-white p-7 text-sm text-slate-600">
                {plansError || "No care plans are currently available."}
              </p>
            )}
            <div className="membership-grid" data-count={dynamicPlans.length} role="region" aria-label="Care plans">
              {dynamicPlans.map((plan) => (
                <MembershipPlanCard
                  key={plan.id}
                  plan={plan}
                  price={plan.prices.find((price) => price.duration_months === selectedDuration) ?? plan.prices[0]}
                  popularLabel="Most popular"
                  chooseLabel={content.plans.choose_label}
                />
              ))}
            </div>

            <div className="mt-10 flex flex-col gap-5 rounded-[28px] border border-brand-100 bg-white px-7 py-6 sm:px-9 lg:flex-row lg:items-center lg:justify-between lg:px-10">
              <div className="flex items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white text-primary">
                  <HeartHandshake
                    size={19}
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                </span>

                <div>
                  <p className="text-sm font-semibold text-brand-900">
                    {content.plans.help_title}
                  </p>

                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    {content.plans.help_text}
                  </p>
                </div>
              </div>

              <Link
                to={content.plans.help_url}
                className="inline-flex w-fit items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-brand-900"
              >
                {content.plans.help_label}
                <ArrowUpRight size={14} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section-space overflow-hidden">
        <div className="page-container">
          {/* =========================
        HEADING
    ========================== */}
          <div className="mx-auto max-w-2xl text-center">
            <SectionHeading
              label={content.journey.label}
              title={content.journey.title}
            />

            <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-slate-600">
              {content.journey.text}
            </p>
          </div>

          {/* =========================
        JOURNEY
    ========================== */}
          <div className="relative mt-16">
            {/* Desktop connecting line */}
            <div
              aria-hidden="true"
              className="absolute left-[16%] right-[16%] top-[58px] hidden h-px bg-brand-200 lg:block"
            />

            {/* dots on connecting line */}
            <div
              aria-hidden="true"
              className="absolute left-[16%] right-[16%] top-[54px] hidden items-center justify-between lg:flex"
            >
              <span className="size-2.5 rounded-full border-2 border-primary bg-white" />
              <span className="size-2.5 rounded-full border-2 border-primary bg-white" />
              <span className="size-2.5 rounded-full border-2 border-primary bg-white" />
            </div>

            <ol className="relative z-10 grid gap-6 md:grid-cols-3">
              {/* ==================================================
            STEP 01
        =================================================== */}
              <li className="group relative pt-8">
                <div className="relative h-full overflow-hidden rounded-[26px] border border-brand-100 bg-white p-7 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_45px_rgba(20,127,121,0.08)] sm:p-8">
                  {/* Big background number */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-2 -top-7 text-[110px] font-semibold leading-none text-brand-50"
                  >
                    01
                  </span>

                  {/* Icon */}
                  <div className="relative">
                    <span className="grid size-14 place-items-center rounded-2xl bg-brand-50 text-primary transition-colors duration-300 group-hover:bg-primary group-hover:text-white">
                      <MessageCircle
                        size={25}
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                    </span>
                  </div>

                  {/* Step label */}
                  <p className="relative mt-8 text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">
                    {content.journey.items[0].label}
                  </p>

                  <h3 className="relative mt-3 text-xl font-semibold tracking-tight text-brand-900">
                    {content.journey.items[0].title}
                  </h3>

                  <p className="relative mt-4 text-sm leading-7 text-slate-600">
                    {content.journey.items[0].text}
                  </p>

                  {/* Bottom accent */}
                  <div className="relative mt-7 flex items-center gap-3">
                    <span className="h-px w-8 bg-brand-200 transition-all duration-300 group-hover:w-12 group-hover:bg-primary" />

                    <span className="text-xs font-medium text-slate-400">
                      {content.journey.items[0].note}
                    </span>
                  </div>
                </div>
              </li>

              {/* ==================================================
            STEP 02
        =================================================== */}
              <li className="group relative lg:pt-0">
                <div className="relative h-full overflow-hidden rounded-[26px] bg-primary p-7 text-white shadow-[0_18px_45px_rgba(20,127,121,0.12)] transition-transform duration-300 hover:-translate-y-1 sm:p-8">
                  {/* Big background number */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-2 -top-7 text-[110px] font-semibold leading-none text-white/[0.07]"
                  >
                    02
                  </span>

                  {/* Icon */}
                  <div className="relative">
                    <span className="grid size-14 place-items-center rounded-2xl bg-white/12 text-white">
                      <Search size={25} strokeWidth={1.5} aria-hidden="true" />
                    </span>
                  </div>

                  <p className="relative mt-8 text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-100">
                    {content.journey.items[1].label}
                  </p>

                  <h3 className="relative mt-3 text-xl font-semibold tracking-tight">
                    {content.journey.items[1].title}
                  </h3>

                  <p className="relative mt-4 text-sm leading-7 text-white/80">
                    {content.journey.items[1].text}
                  </p>

                  <div className="relative mt-7 flex items-center gap-3">
                    <span className="h-px w-8 bg-white/40 transition-all duration-300 group-hover:w-12" />

                    <span className="text-xs font-medium text-white/60">
                      {content.journey.items[1].note}
                    </span>
                  </div>
                </div>
              </li>

              {/* ==================================================
            STEP 03
        =================================================== */}
              <li className="group relative pt-8">
                <div className="relative h-full overflow-hidden rounded-[26px] border border-brand-100 bg-white p-7 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_45px_rgba(20,127,121,0.08)] sm:p-8">
                  {/* Big background number */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-2 -top-7 text-[110px] font-semibold leading-none text-brand-50"
                  >
                    03
                  </span>

                  {/* Icon */}
                  <div className="relative">
                    <span className="grid size-14 place-items-center rounded-2xl bg-brand-50 text-primary transition-colors duration-300 group-hover:bg-primary group-hover:text-white">
                      <HeartHandshake
                        size={25}
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                    </span>
                  </div>

                  <p className="relative mt-8 text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">
                    {content.journey.items[2].label}
                  </p>

                  <h3 className="relative mt-3 text-xl font-semibold tracking-tight text-brand-900">
                    {content.journey.items[2].title}
                  </h3>

                  <p className="relative mt-4 text-sm leading-7 text-slate-600">
                    {content.journey.items[2].text}
                  </p>

                  <div className="relative mt-7 flex items-center gap-3">
                    <span className="h-px w-8 bg-brand-200 transition-all duration-300 group-hover:w-12 group-hover:bg-primary" />

                    <span className="text-xs font-medium text-slate-400">
                      {content.journey.items[2].note}
                    </span>
                  </div>
                </div>
              </li>
            </ol>
          </div>

          {/* =========================
        CTA
    ========================== */}
          <div className="mt-12 flex justify-center">
            <Link
              to={content.journey.button_url}
              className="group inline-flex items-center gap-3 rounded-full border border-brand-100 bg-white px-6 py-3 text-sm font-semibold text-primary transition-all hover:border-primary/30 hover:bg-brand-50"
            >
              {content.journey.button_label}
              <span className="grid size-7 place-items-center rounded-full bg-brand-50 transition-all group-hover:bg-primary group-hover:text-white">
                <ArrowUpRight size={14} strokeWidth={1.8} aria-hidden="true" />
              </span>
            </Link>
          </div>
        </div>
      </section>

      <section className="section-space">
        <div className="page-container">
          <div className="grid gap-10 lg:grid-cols-[0.78fr_1.22fr] lg:gap-20">
            <div>
              <SectionHeading {...content.addons} />

              <Link
                to={content.addons.button_url}
                className="button-outline mt-8"
              >
                {content.addons.button_label}
                <ArrowUpRight size={18} aria-hidden="true" />
              </Link>
            </div>

            <AddOnServiceSlider
              services={addonServices}
              loading={serviceCatalogue.loading}
              error={serviceCatalogue.error ? "Services could not be loaded." : ""}
            />
          </div>
        </div>
      </section>

      <section
        className="page-container"
        aria-labelledby="home-account-heading"
      >
        <div className="overflow-hidden rounded-3xl border border-brand-100 bg-brand-50 sm:rounded-[28px]">
          <div className="grid lg:grid-cols-2">
            <div className="flex min-w-0 flex-col justify-center px-5 py-7 sm:p-9 lg:p-12">
              <div className="flex items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-primary">
                  <HeartHandshake
                    size={22}
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                </span>
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-primary sm:text-[11px]">
                  {content.account.label}
                </p>
              </div>
              <h2
                id="home-account-heading"
                className="mt-5 max-w-md text-[26px] font-semibold leading-tight tracking-tight text-brand-900 sm:text-3xl lg:text-4xl"
              >
                {content.account.title_line_1}
                <br className="hidden sm:block" />{" "}
                {content.account.title_line_2}
              </h2>
              <p className="mt-4 max-w-md text-sm leading-7 text-slate-600">
                {content.account.text}
              </p>
              <div className="mt-6 border-t border-brand-200 pt-5 sm:mt-8">
                <p className="text-sm font-semibold text-brand-900">
                  {content.account.button_note}
                </p>
                <Link
                  to={content.account.button_url}
                  className="group mt-3 inline-flex w-full items-center justify-between gap-4 rounded-full bg-primary px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-brand-900 sm:w-auto"
                >
                  {content.account.button_label}
                  <ArrowUpRight
                    size={17}
                    className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </div>
            <div className="min-w-0 border-t border-brand-100 bg-white/60 px-5 py-6 sm:p-9 lg:flex lg:items-center lg:border-l lg:border-t-0 lg:p-10">
              <div className="grid w-full grid-cols-2 gap-3 sm:gap-4">
                {content.account.items.map(({ title, text }, index) => {
                  const Icon = [UserRound, Layers, CalendarDays, CreditCard][
                    index % 4
                  ];
                  return (
                    <div
                      key={index}
                      className="min-w-0 rounded-2xl border border-brand-100 bg-white p-3.5 sm:p-5"
                    >
                      <span className="grid size-9 place-items-center rounded-xl bg-brand-50 text-primary sm:size-10">
                        <Icon size={20} strokeWidth={1.5} aria-hidden="true" />
                      </span>
                      <h3 className="mt-4 break-words text-xs font-semibold text-brand-900 sm:text-sm">
                        {title}
                      </h3>
                      <p className="mt-2 text-xs leading-5 text-slate-500">
                        {text}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section-space">
        <div className="page-container grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <SectionHeading {...content.faqs} />
            <Link to={content.faqs.button_url} className="text-link mt-6">
              {content.faqs.button_label} <ArrowUpRight size={18} />
            </Link>
          </div>
          <div className="space-y-3">
            {content.faqs.items.map(({ question, answer }, index) => (
              <details
                key={index}
                className="group rounded-2xl border border-brand-100 bg-brand-50/50 px-6 py-5"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-brand-900 [&::-webkit-details-marker]:hidden">
                  {question}
                  <ChevronDown
                    className="shrink-0 transition-transform group-open:rotate-180"
                    size={18}
                    aria-hidden="true"
                  />
                </summary>
                <p className="mt-4 text-sm leading-7 text-slate-600">
                  {answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="page-container pb-20">
        <div className="relative overflow-hidden rounded-[30px] bg-brand-700 text-white">
          {/* Subtle top highlight — no shapes/circles */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-px bg-white/25"
          />

          <div className="relative grid lg:grid-cols-[1.15fr_0.85fr]">
            {/* ==================================================
          LEFT CONTENT
      =================================================== */}
            <div className="px-7 py-11 sm:px-10 sm:py-14 lg:px-14 lg:py-16">
              {/* Eyebrow */}
              <div className="flex items-center gap-4">
                <span className="h-px w-8 bg-brand-200" />

                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-100">
                  {content.enquiry.label}
                </p>
              </div>

              <h2 className="mt-6 max-w-xl text-3xl font-semibold leading-[1.14] tracking-[-0.03em] sm:text-4xl lg:text-[42px]">
                {content.enquiry.title}
              </h2>

              <p className="mt-5 max-w-lg text-sm leading-7 text-white/75 sm:text-base">
                {content.enquiry.text}
              </p>

              {/* Small statement */}
              <div className="mt-9 flex max-w-lg items-start gap-4 border-t border-white/15 pt-6">
                <HeartHandshake
                  size={24}
                  strokeWidth={1.4}
                  className="mt-0.5 shrink-0 text-brand-100"
                  aria-hidden="true"
                />

                <div>
                  <p className="text-sm font-semibold text-white">
                    {content.enquiry.note_title}
                  </p>

                  <p className="mt-1 text-xs leading-5 text-white/60">
                    {content.enquiry.note_text}
                  </p>
                </div>
              </div>
            </div>

            {/* ==================================================
          RIGHT ACTION AREA
      =================================================== */}
            <div className="border-t border-white/15 bg-white/[0.045] px-7 py-10 sm:px-10 lg:flex lg:flex-col lg:justify-center lg:border-l lg:border-t-0 lg:px-12">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-100">
                {content.enquiry.action_label}
              </p>

              <h3 className="mt-4 text-xl font-semibold tracking-tight text-white sm:text-2xl">
                {content.enquiry.action_title}
              </h3>

              <p className="mt-4 max-w-sm text-sm leading-7 text-white/70">
                {content.enquiry.action_text}
              </p>

              {/* Actions */}
              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  to={content.enquiry.primary_url}
                  className="group inline-flex items-center gap-3 rounded-full bg-white px-6 py-3.5 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-50"
                >
                  {content.enquiry.primary_label}
                  <ArrowUpRight
                    size={16}
                    className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>

                <Link
                  to={content.enquiry.secondary_url}
                  className="inline-flex items-center rounded-full border border-white/35 px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:border-white/60 hover:bg-white/10"
                >
                  {content.enquiry.secondary_label}
                </Link>
              </div>

              {/* Bottom reassurance */}
              <p className="mt-7 border-t border-white/10 pt-5 text-xs leading-5 text-white/55">
                {content.enquiry.reassurance}
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
