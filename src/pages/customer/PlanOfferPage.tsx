import { CheckCircle2, CreditCard, Loader2, ShieldCheck } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { SiteLoader } from "@/components/common/SiteLoader";
import { acceptPlanTerms, fetchPlanOffer, type PlanOffer, type PlanTerms } from "@/features/plan-enquiries/planEnquiryApi";
import { payWithPaypal, payWithRazorpay } from "@/features/payments/gatewayPay";
import { createInvoicePaymentOrder } from "@/features/plans/planCatalog";
import { withGatewayCheckout } from "@/features/plans/gatewayCheckout";
import { ApiError } from "@/services/api/client";
import { PageHeading } from "./components/PortalUi";

function message(error: unknown) {
  if (error instanceof ApiError && typeof error.details === "object" && error.details) {
    const details = error.details as { message?: string; errors?: Record<string, string[]> };
    return details.message || Object.values(details.errors ?? {})[0]?.[0] || "Something went wrong. Please try again.";
  }
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

function isTermsRequired(error: unknown) {
  return error instanceof ApiError && error.status === 422 && typeof error.details === "object" && error.details !== null
    && (error.details as { code?: string }).code === "terms_required";
}

export function PlanOfferPage() {
  const { id } = useParams();
  const offerId = Number(id);
  const navigate = useNavigate();
  const [offer, setOffer] = useState<PlanOffer | null>(null);
  const [terms, setTerms] = useState<PlanTerms | null>(null);
  const [loading, setLoading] = useState(true);
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState<"" | "accept" | "pay">("");
  const [error, setError] = useState("");
  const [paid, setPaid] = useState(false);

  const load = useCallback(async () => {
    const response = await fetchPlanOffer(offerId);
    if (!response) throw new Error("Plan not found.");
    setOffer(response.offer);
    setTerms(response.terms);
  }, [offerId]);

  useEffect(() => {
    let active = true;
    if (!Number.isFinite(offerId)) { setLoading(false); setError("This plan could not be found."); return; }
    load()
      .catch((caught: unknown) => { if (active) setError(caught instanceof ApiError && caught.status === 404 ? "This plan could not be found. It may belong to another account." : message(caught)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [load, offerId]);

  async function accept() {
    if (!terms || !agree || busy) return;
    setBusy("accept");
    setError("");
    try {
      const response = await acceptPlanTerms(offerId, terms.version);
      if (response) setOffer(response.offer);
    } catch (caught) {
      setError(message(caught));
      // The text may have been updated while it was open: show the newest version to read again.
      await load().catch(() => undefined);
      setAgree(false);
    } finally { setBusy(""); }
  }

  async function pay() {
    if (!offer?.invoice || busy) return;
    setBusy("pay");
    setError("");
    try {
      const order = await createInvoicePaymentOrder(offer.invoice.id);
      if (!order) throw new Error("Unable to start payment.");
      if (!order.enabled) { setError(order.message || "Online payment is not available right now. Please contact our team."); return; }
      const invoiceId = offer.invoice.id;
      if (order.gateway === "razorpay") await withGatewayCheckout(() => payWithRazorpay(order, invoiceId));
      else await withGatewayCheckout(() => payWithPaypal(order, invoiceId));
      setPaid(true);
      window.setTimeout(() => navigate("/customer/subscriptions", { replace: true }), 2200);
    } catch (caught) {
      if (isTermsRequired(caught)) {
        setError("Please read and accept the terms before paying.");
        await load().catch(() => undefined);
        setAgree(false);
      } else {
        const text = message(caught);
        setError(text.toLowerCase().includes("cancel") ? "The payment was not completed and nothing was charged. Press Pay now to try again." : text);
      }
    } finally { setBusy(""); }
  }

  if (loading) return <div className="rounded-[24px] border border-brand-100 bg-white"><SiteLoader label="Loading your plan..." /></div>;

  if (!offer || !terms) {
    return <>
      <PageHeading title="Plan not found" text="We could not open this plan." />
      <div role="alert" className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</div>
      <Link to="/customer/plan-offers" className="button-primary mt-6 inline-flex">Back to my plans</Link>
    </>;
  }

  const alreadyPaid = offer.payment_status === "paid" || paid;

  return (
    <>
      <PageHeading title={offer.plan_name + " for " + offer.elder_name} text="Read the terms and conditions, accept them, then pay. Your plan begins once the payment is complete." />
      {error && <div role="alert" className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</div>}

      <div className="grid gap-6 xl:grid-cols-[1fr_0.5fr]">
        <section className="rounded-[28px] border border-brand-100 bg-white p-5 sm:p-7">
          {alreadyPaid ? (
            <div role="status" className="py-6 text-center">
              <CheckCircle2 className="mx-auto text-primary" size={44} aria-hidden="true" />
              <h2 className="mt-4 text-2xl font-semibold text-brand-900">{paid ? "Payment complete. Thank you." : "This plan is already paid."}</h2>
              <p className="mt-2 text-sm text-slate-600">Your plan is active. We are taking you to your subscriptions.</p>
              <Link to="/customer/subscriptions" className="button-primary mt-6 inline-flex">Go to my subscriptions</Link>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3"><span className="flex size-10 items-center justify-center rounded-xl bg-brand-50 text-primary"><ShieldCheck size={20} aria-hidden="true" /></span>
                <div><h2 className="font-semibold text-brand-900">1. {terms.title}</h2><p className="text-xs text-slate-500">Version {terms.version}</p></div></div>
              <div tabIndex={0} aria-label="Terms and conditions" className="mt-5 max-h-[22rem] overflow-y-auto whitespace-pre-wrap rounded-2xl border border-brand-100 bg-brand-50/40 p-4 text-sm leading-7 text-slate-700">{terms.body}</div>

              {offer.terms_accepted ? (
                <p className="mt-5 flex items-center gap-2 rounded-xl bg-brand-50 px-4 py-3 text-sm font-medium text-primary"><CheckCircle2 size={18} aria-hidden="true" />You accepted these terms{offer.terms_accepted_at ? " on " + new Date(offer.terms_accepted_at).toLocaleString() : ""}.</p>
              ) : (
                <div className="mt-5">
                  <label className="flex items-start gap-3 text-sm leading-6 text-slate-700"><input type="checkbox" checked={agree} onChange={(event) => setAgree(event.target.checked)} className="mt-1 size-4 shrink-0 accent-primary" /><span>I have read and agree to the terms and conditions.</span></label>
                  <button type="button" onClick={() => void accept()} disabled={!agree || busy !== ""} className="button-primary mt-4 w-full justify-center disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto">
                    {busy === "accept" ? <Loader2 size={17} className="animate-spin" aria-hidden="true" /> : <ShieldCheck size={17} aria-hidden="true" />}Accept terms
                  </button>
                </div>
              )}
            </>
          )}
        </section>

        <aside className="h-fit rounded-[28px] border border-brand-100 bg-white p-5 sm:p-7">
          <h2 className="font-semibold text-brand-900">Your plan</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between gap-4"><dt className="text-slate-500">Plan</dt><dd className="text-right font-medium text-brand-900">{offer.plan_name}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-slate-500">For</dt><dd className="text-right font-medium text-brand-900">{offer.elder_name}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-slate-500">Period</dt><dd className="text-right font-medium text-brand-900">{offer.start_date} to {offer.end_date}</dd></div>
            <div className="flex justify-between gap-4 border-t border-brand-100 pt-3"><dt className="text-slate-500">Amount to pay</dt><dd className="text-xl font-semibold text-brand-900">{offer.formatted_amount}</dd></div>
          </dl>
          {!alreadyPaid && (
            <>
              <h3 className="mt-6 text-sm font-semibold text-brand-900">2. Pay</h3>
              <button type="button" onClick={() => void pay()} disabled={!offer.terms_accepted || !offer.invoice || busy !== ""} className="button-primary mt-3 w-full justify-center disabled:cursor-not-allowed disabled:opacity-60">
                {busy === "pay" ? <Loader2 size={17} className="animate-spin" aria-hidden="true" /> : <CreditCard size={17} aria-hidden="true" />}Pay {offer.formatted_amount}
              </button>
              {!offer.terms_accepted && <p className="mt-3 text-xs leading-5 text-slate-500">Accept the terms first. Payment opens after that.</p>}
            </>
          )}
        </aside>
      </div>
    </>
  );
}
