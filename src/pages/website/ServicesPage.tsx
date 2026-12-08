import { useState } from 'react';
import { SiteLoader } from "@/components/common/SiteLoader";
import { Link, useOutletContext } from 'react-router-dom';
import { Activity, ArrowUpRight, Check, FlaskConical, HeartHandshake, House, Pill, RotateCw, Stethoscope } from 'lucide-react';
import { CmsLink } from '@/features/cms/CmsLink';
import { defaultServicesSections, useServiceCatalogue, type ServicesPageContent } from '@/features/cms/servicesPage';
import { PageHero, PageCta, PageFaq } from './components/PageSections';
import bannerImage from '@/assets/service.jpg';
import './ServicesPage.css';

const serviceIcons: Record<string, typeof HeartHandshake> = {
  'stethoscope': Stethoscope, 'activity': Activity, 'heart-handshake': HeartHandshake,
  'house': House, 'flask-conical': FlaskConical, 'pill': Pill,
};

export function ServicesPage() {
  const { servicesPage } = useOutletContext<{ servicesPage: ServicesPageContent | null }>();
  const sections = servicesPage?.sections ?? defaultServicesSections;
  const catalogue = useServiceCatalogue();
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const filter = catalogue.categories.some(category => category.id === selectedCategory) ? selectedCategory : null;
  const visible = catalogue.services.filter(service => filter === null || service.category_id === filter);
  // With a single category there is nothing to choose between, so the category tabs and the card labels are hidden.
  const showCategories = catalogue.categories.length > 1;
  const filters = [{ id: null, name: sections.catalogue.all_label }, ...catalogue.categories];

  return <>
    <PageHero image={servicesPage?.images.banner || bannerImage} imageFallback={bannerImage}
      imageAlt={sections.banner.image_alt} label={sections.banner.label} title={sections.banner.title} text={sections.banner.text}>
      <a href={sections.banner.primary_url} className="button-primary">{sections.banner.primary_label} <ArrowUpRight size={18} /></a>
      <CmsLink to={sections.banner.secondary_url} className="button-outline">{sections.banner.secondary_label}</CmsLink>
    </PageHero>
    <section id="service-catalogue" className="scroll-mt-28 py-16 sm:py-20" aria-busy={catalogue.loading}>
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div><p className="section-eyebrow">{sections.catalogue.label}</p><h2 className="section-title">{sections.catalogue.title}</h2></div>
        <p className="max-w-xl text-[15px] leading-7 text-slate-600">
          {sections.catalogue.plan_note ?? defaultServicesSections.catalogue.plan_note}{' '}
          <Link to="/plans" className="whitespace-nowrap font-semibold text-primary hover:underline">See care plans</Link>
        </p>
      </div>
      {/* The category tabs only appear when there is more than one category to choose between. */}
      {showCategories ? <div className="my-8 flex flex-wrap gap-2" role="group" aria-label="Filter services">
        {filters.map(category => <button key={category.id ?? 'all'} type="button" aria-pressed={filter === category.id}
          onClick={() => setSelectedCategory(category.id)}
          className={'rounded-full border px-5 py-2.5 text-sm font-medium transition-colors ' +
            (filter === category.id ? 'border-primary bg-primary text-white' : 'border-brand-100 bg-white text-primary hover:bg-brand-50')}>
          {category.name}
        </button>)}
      </div> : <div className="my-6" />}
      <p className="sr-only" role="status">{visible.length} services shown</p>
      {catalogue.loading ? <SiteLoader label="Loading services..." className="min-h-[290px]" /> : catalogue.error || !visible.length ? <div className="flex min-h-[290px] items-center justify-center gap-3 text-sm text-slate-600" role="status">
        {catalogue.loading ? 'Loading services...' : catalogue.error ? 'Services could not be loaded.' : 'No services are available right now.'}
        {catalogue.error && <button type="button" onClick={catalogue.refresh} title="Retry loading services" aria-label="Retry loading services" className="flex size-11 shrink-0 items-center justify-center rounded-full border border-brand-200 bg-white text-primary hover:bg-brand-50"><RotateCw size={18} aria-hidden="true" /></button>}
      </div> : <div className="services-list overflow-hidden rounded-[28px] border border-brand-100 bg-white">
        {visible.map(service => {
          const Icon = serviceIcons[service.icon] ?? HeartHandshake;
          // One row per service: name + text | key points | actions.
          return <article key={service.id} className="services-row group grid gap-6 border-t border-brand-100 p-6 transition-colors first:border-t-0 hover:bg-brand-50/50 sm:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)_200px] lg:gap-10">
            <div className="flex items-start gap-4">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-50 text-primary transition-colors duration-300 group-hover:bg-primary group-hover:text-white">
                <Icon size={22} strokeWidth={1.6} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                {showCategories && <p className="text-[11px] font-semibold uppercase tracking-widest text-primary">{service.category_name}</p>}
                <h3 className={(showCategories ? 'mt-1 ' : '') + 'text-xl font-semibold leading-snug tracking-[-0.01em] text-brand-900 sm:text-[22px]'}><Link to={'/services/' + service.slug} className="hover:text-primary">{service.name}</Link></h3>
                <p className="mt-2.5 text-[15px] leading-7 text-slate-600">{service.text}</p>
              </div>
            </div>
            {service.highlights.length > 0 ? <ul className="grid content-start gap-x-6 gap-y-2.5 sm:grid-cols-2 lg:grid-cols-1 lg:border-l lg:border-brand-100 lg:pl-8 lg:pt-1">{service.highlights.map((point, index) => <li key={index} className="flex gap-2.5 text-[15px] leading-6 text-slate-700">
              <Check size={17} strokeWidth={2.2} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" /><span className="min-w-0">{point}</span>
            </li>)}</ul> : <div className="hidden lg:block" />}
            <div className="services-row__actions flex flex-wrap gap-2.5 lg:flex-col lg:justify-center">
              <Link to={'/customer/add-ons?service=' + service.id} className="inline-flex flex-auto items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-900 lg:flex-none">
                {sections.catalogue.request_label ?? defaultServicesSections.catalogue.request_label}<span className="sr-only">: {service.name}</span><ArrowUpRight size={16} aria-hidden="true" />
              </Link>
              <Link to={'/services/' + service.slug} className="inline-flex flex-auto items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-brand-200 bg-white px-5 py-2.5 text-sm font-semibold text-primary transition-colors hover:border-primary hover:bg-brand-50 lg:flex-none">View details<span className="sr-only">: {service.name}</span><ArrowUpRight size={16} aria-hidden="true" /></Link>
            </div>
          </article>;
        })}
      </div>}
    </section>
    <section className="relative inner-page-full-width overflow-hidden border-y border-brand-100 bg-brand-50/55">
      <div className="page-container py-16 sm:py-20 lg:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <p className="section-eyebrow">{sections.support.label}</p><h2 className="section-title">{sections.support.title}</h2>
          <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-slate-600">{sections.support.text}</p>
        </div>
        <div className="relative mx-auto mt-10 hidden h-12 max-w-4xl sm:block" aria-hidden="true">
          <span className="absolute left-1/2 top-0 h-6 w-px -translate-x-1/2 bg-brand-200" />
          <span className="absolute left-1/4 right-1/4 top-6 h-px bg-brand-200" />
          <span className="absolute left-1/4 top-6 h-6 w-px bg-brand-200" />
          <span className="absolute right-1/4 top-6 h-6 w-px bg-brand-200" />
        </div>
        <div className="mx-auto grid max-w-5xl gap-px overflow-hidden border border-brand-100 bg-brand-100 sm:grid-cols-2">
          {sections.support.items.map((item, index) => <CmsLink key={index} to={item.button_url}
            className={'group relative flex min-h-[300px] flex-col p-7 transition-colors duration-300 sm:p-9 lg:p-10 ' +
              (index === 0 ? 'bg-white hover:bg-brand-50' : 'bg-primary text-white hover:bg-brand-900')}>
            <div className="flex items-start justify-between gap-5">
              <span className={'text-xs font-semibold uppercase tracking-[0.16em] ' + (index === 0 ? 'text-primary' : 'text-white/75')}>{item.label}</span>
              <ArrowUpRight size={20} strokeWidth={1.5} className={'shrink-0 transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1 ' + (index === 0 ? 'text-primary' : 'text-white')} aria-hidden="true" />
            </div>
            <div className="my-auto py-8">
              <h3 className={'max-w-sm text-2xl font-semibold leading-tight tracking-tight sm:text-3xl ' + (index === 0 ? 'text-brand-900' : 'text-white')}>{item.title}</h3>
              <p className={'mt-4 max-w-md text-sm leading-7 ' + (index === 0 ? 'text-slate-600' : 'text-white/75')}>{item.text}</p>
            </div>
            <div className={'flex items-center border-t pt-5 text-sm font-semibold ' + (index === 0 ? 'border-brand-100 text-primary' : 'border-white/20 text-white')}>{item.button_label}</div>
          </CmsLink>)}
        </div>
        <p className="mx-auto mt-7 max-w-2xl text-center text-xs leading-6 text-slate-500">{sections.support.reassurance}</p>
      </div>
    </section>
    <PageFaq content={sections.faq} items={sections.faq.items.map(item => [item.question, item.answer] as const)} />
    <PageCta content={sections.newsletter} />
  </>;
}
