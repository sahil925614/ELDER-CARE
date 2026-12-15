import { ArrowRight, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { SiteLoader } from "@/components/common/SiteLoader";
import { fetchPlanOffers, type PlanOffer } from "@/features/plan-enquiries/planEnquiryApi";
import { Badge, EmptyState, PageHeading } from "./components/PortalUi";

export function PlanOffersPage() {
  const [offers, setOffers] = useState<PlanOffer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    void fetchPlanOffers()
      .then((rows) => { if (active) setOffers(rows); })
      .catch(() => { if (active) setError("Your plans waiting for payment could not be loaded. Please try again."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return (
    <>
      <PageHeading title="Plans ready for you" text="Plans our care team arranged for you. Read the terms, accept them and pay to begin." />
      {error && <div role="alert" className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</div>}
      <section className="rounded-[24px] border border-brand-100 bg-white">
        {loading ? <SiteLoader label="Loading your plans..." /> : offers.length === 0 ? (
          <EmptyState text="You have no plan waiting for payment. When our care team sets up a plan for you it will appear here." />
        ) : (
          <ul className="divide-y divide-brand-100">
            {offers.map((offer) => (
              <li key={offer.id}>
                <Link to={"/customer/plan-offers/" + offer.id} className="flex flex-wrap items-center justify-between gap-4 p-5 transition-colors hover:bg-brand-50/60 sm:p-6">
                  <div className="min-w-0">
                    <p className="font-semibold text-brand-900">{offer.plan_name} for {offer.elder_name}</p>
                    <p className="mt-1 text-sm text-slate-500">{offer.total_months} months &middot; starts {offer.start_date}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-lg font-semibold text-brand-900">{offer.formatted_amount}</span>
                    <Badge>{offer.terms_accepted ? "Ready to pay" : "Terms to accept"}</Badge>
                    {offer.terms_accepted ? <ArrowRight size={18} className="text-primary" aria-hidden="true" /> : <ShieldCheck size={18} className="text-primary" aria-hidden="true" />}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
