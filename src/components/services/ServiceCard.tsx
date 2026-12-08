import { Link } from "react-router-dom";
import {
  Activity, ArrowUpRight, Check, FlaskConical, HeartHandshake, House, Pill, Stethoscope,
} from "lucide-react";
import "./ServiceCard.css";

const serviceIcons: Record<string, typeof HeartHandshake> = {
  stethoscope: Stethoscope, activity: Activity, "heart-handshake": HeartHandshake,
  house: House, "flask-conical": FlaskConical, pill: Pill,
};

export interface ServiceCardData {
  id?: number | null;
  name: string;
  slug: string;
  text: string;
  icon?: string | null;
  category_name?: string | null;
  highlights?: string[];
}

/**
 * The one service card used on the Services page, the home page slider and
 * "Other services you may need": icon + name, description, all points,
 * Request this service / View details at the bottom. No image.
 */
export function ServiceCard({
  service,
  requestLabel = "Request this service",
  showCategory = false,
  className = "",
}: {
  service: ServiceCardData;
  requestLabel?: string;
  showCategory?: boolean;
  className?: string;
}) {
  const Icon = (service.icon && serviceIcons[service.icon]) || HeartHandshake;
  const highlights = service.highlights ?? [];
  const detailUrl = "/services/" + encodeURIComponent(service.slug);

  return (
    <article className={"service-card group relative flex flex-col overflow-hidden rounded-[26px] border p-6 sm:p-7 " + className}>
      <div className="flex items-center gap-4">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary text-white shadow-sm">
          <Icon size={22} strokeWidth={1.6} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          {showCategory && service.category_name && (
            <p className="text-[11px] font-semibold uppercase tracking-widest text-primary">{service.category_name}</p>
          )}
          <h3 className={(showCategory && service.category_name ? "mt-1 " : "") + "text-xl font-semibold leading-snug tracking-[-0.01em] text-brand-900 sm:text-[22px]"}>
            <Link to={detailUrl} className="hover:text-primary">{service.name}</Link>
          </h3>
        </div>
      </div>
      <p className="mt-4 text-[15px] leading-7 text-slate-600">{service.text}</p>
      {highlights.length > 0 && (
        <ul className="mt-5 grid content-start gap-2.5 border-t border-brand-100 pt-5">
          {highlights.map((point, index) => (
            <li key={index} className="flex gap-2.5 text-[15px] leading-6 text-slate-700">
              <Check size={17} strokeWidth={2.2} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
              <span className="min-w-0">{point}</span>
            </li>
          ))}
        </ul>
      )}
      <div className="service-card__actions mt-auto grid gap-2.5 pt-6">
        {service.id != null && (
          <Link to={"/customer/add-ons?service=" + service.id} className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-900">
            {requestLabel}<span className="sr-only">: {service.name}</span><ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        )}
        <Link to={detailUrl} className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-brand-200 bg-white px-5 py-2.5 text-sm font-semibold text-primary transition-colors hover:border-primary hover:bg-brand-50">
          View details<span className="sr-only">: {service.name}</span><ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
