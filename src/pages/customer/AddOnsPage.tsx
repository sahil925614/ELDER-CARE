import { useCallback, useEffect, useState } from "react";
import { SiteLoader } from "@/components/common/SiteLoader";
import { TimeInput } from "@/components/common/TimeInput";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowUpRight,
  Check,
  CreditCard,
  FileText,
  Loader2,
  PackagePlus,
  Search,
  X,
} from "lucide-react";

import {
  cancelCustomerAddonRequest,
  customerInvoicePdfUrl,
  fetchCustomerAddons,
  requestCustomerAddon,
  type CustomerAddonElder,
  type CustomerAddonOrder,
  type CustomerAddonService,
} from "@/features/auth/customerAuth";
import {
  capturePaypalPayment,
  createInvoicePaymentOrder,
  type PaymentOrder,
  verifyRazorpayPayment,
} from "@/features/plans/planCatalog";
import { getCurrencyPreference } from "@/features/plans/currencyPreference";
import { withGatewayCheckout } from "@/features/plans/gatewayCheckout";
import { ApiError } from "@/services/api/client";
import { EmptyState, Modal, PageHeading } from "./components/PortalUi";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
    paypal?: {
      Buttons: (options: Record<string, unknown>) => {
        render: (selector: string) => Promise<void>;
      };
    };
  }
}

type Tab = "Request a service" | "My requests";

/** Colours for each stage of a request. */
const statusStyle: Record<string, string> = {
  requested: "bg-amber-50 text-amber-800 border-amber-200",
  approved: "bg-sky-50 text-sky-800 border-sky-200",
  pending: "bg-sky-50 text-sky-800 border-sky-200",
  confirmed: "bg-emerald-50 text-emerald-800 border-emerald-200",
  scheduled: "bg-emerald-50 text-emerald-800 border-emerald-200",
  completed: "bg-emerald-50 text-emerald-800 border-emerald-200",
  declined: "bg-red-50 text-red-700 border-red-200",
  expired: "bg-slate-100 text-slate-600 border-slate-200",
  cancelled: "bg-slate-100 text-slate-600 border-slate-200",
  refunded: "bg-slate-100 text-slate-600 border-slate-200",
};

export function AddOnsPage() {
  const [params] = useSearchParams();
  const [tab, setTab] = useState<Tab>("Request a service");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [hasPlan, setHasPlan] = useState(false);
  const [elders, setElders] = useState<CustomerAddonElder[]>([]);
  const [services, setServices] = useState<CustomerAddonService[]>([]);
  const [orders, setOrders] = useState<CustomerAddonOrder[]>([]);
  const [currency, setCurrency] = useState(() => getCurrencyPreference());
  const [selectedService, setSelectedService] =
    useState<CustomerAddonService | null>(null);
  const [busyOrder, setBusyOrder] = useState<number | null>(null);
  const [preselected, setPreselected] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchCustomerAddons(currency);
      setHasPlan(data.has_active_plan);
      setElders(data.eligible_elders);
      setServices(data.services);
      setOrders(data.orders);
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setLoading(false);
    }
  }, [currency]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const syncCurrency = () => setCurrency(getCurrencyPreference());
    window.addEventListener("elder-care-currency-changed", syncCurrency);
    return () =>
      window.removeEventListener("elder-care-currency-changed", syncCurrency);
  }, []);

  // A link from the website's Services page (?service=ID) opens that service's request form straight away.
  useEffect(() => {
    if (loading || preselected) return;
    setPreselected(true);
    const wanted = Number(params.get("service"));
    const service = services.find((item) => item.id === wanted);
    if (service && hasPlan) setSelectedService(service);
  }, [loading, preselected, params, services, hasPlan]);

  const visible = services.filter((service) =>
    [service.name, service.description, service.highlights.join(" ")]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  const needsPayment = orders.filter((order) => order.can_pay).length;

  async function pay(order: CustomerAddonOrder) {
    if (!order.invoice) return;
    setBusyOrder(order.id);
    setError("");
    setNotice("");
    try {
      const paymentOrder = await createInvoicePaymentOrder(order.invoice.id);
      if (!paymentOrder?.enabled) {
        throw new Error(
          paymentOrder?.message ||
            "Online payment is not available right now. Please contact the care team.",
        );
      }
      const invoiceId = order.invoice.id;
      await withGatewayCheckout(() =>
        paymentOrder.gateway === "razorpay"
          ? payWithRazorpay(paymentOrder, invoiceId)
          : payWithPaypal(paymentOrder, invoiceId),
      );
      setNotice("Payment received. Your service is confirmed and our team will arrange it.");
      await load();
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusyOrder(null);
    }
  }

  async function cancel(order: CustomerAddonOrder) {
    if (!window.confirm("Cancel this request?")) return;
    setBusyOrder(order.id);
    setError("");
    setNotice("");
    try {
      await cancelCustomerAddonRequest(order.id);
      setNotice("Request cancelled.");
      await load();
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusyOrder(null);
    }
  }

  return (
    <>
      <PageHeading
        title="My add-ons"
        text="Ask for extra care for your elder. Our team confirms the fee first, and you pay only after we approve."
      />

      <div className="mb-7 flex items-end justify-between gap-5 border-b border-brand-100">
        <div className="flex" role="group" aria-label="Add-on view">
          {(["Request a service", "My requests"] as const).map((item) => {
            const selected = tab === item;

            return (
              <button
                type="button"
                key={item}
                aria-pressed={selected}
                onClick={() => setTab(item)}
                className={
                  "relative px-1 pb-4 pr-7 text-sm font-semibold transition-colors " +
                  (selected
                    ? "text-primary"
                    : "text-slate-400 hover:text-brand-900")
                }
              >
                {item}
                {item === "My requests" && needsPayment > 0 && (
                  <span className="ml-2 rounded-full bg-sky-600 px-2 py-0.5 text-[10px] font-bold text-white">
                    {needsPayment} to pay
                  </span>
                )}
                {selected && (
                  <span
                    className="absolute bottom-[-1px] left-0 h-0.5 w-[calc(100%-28px)] rounded-full bg-primary"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>

        <p className="hidden pb-4 text-xs text-slate-400 sm:block">
          {tab === "Request a service"
            ? `${services.length} service${services.length === 1 ? "" : "s"}`
            : `${orders.length} request${orders.length === 1 ? "" : "s"}`}
        </p>
      </div>

      {error && (
        <div role="alert" className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {error}
        </div>
      )}
      {notice && (
        <div role="status" className="mb-6 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
          {notice}
        </div>
      )}

      {loading && (
        <div className="rounded-[24px] border border-brand-100 bg-white"><SiteLoader label="Loading add-ons..." /></div>
      )}

      {!loading && tab === "Request a service" && (
        <>
          {!hasPlan && (
            <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-5">
              <p className="text-sm font-semibold text-amber-800">A care plan is needed first</p>
              <p className="mt-1 text-sm text-amber-800">
                Add-on services can be requested by members with an active, paid care plan for their elder.
              </p>
              <Link to="/customer/checkout" className="button-primary mt-4 inline-flex">
                Choose a care plan <ArrowUpRight size={16} />
              </Link>
            </div>
          )}

          <div className="relative mb-7">
            <Search
              size={17}
              strokeWidth={1.7}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search services"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search services"
              className="h-12 w-full rounded-xl border border-brand-100 bg-white pl-11 pr-10 text-sm text-brand-900 outline-none transition-colors placeholder:text-slate-400 focus:border-primary"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-slate-400 transition-colors hover:bg-brand-50 hover:text-primary"
              >
                <X size={15} aria-hidden="true" />
              </button>
            )}
          </div>

          {visible.length ? (
            <section aria-label="Add-on services" className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {visible.map((service) => (
                <ServiceCard
                  key={service.id}
                  service={service}
                  canRequest={hasPlan}
                  onRequest={() => setSelectedService(service)}
                />
              ))}
            </section>
          ) : (
            <EmptyState text="No services match your search." />
          )}
        </>
      )}

      {!loading && tab === "My requests" && (
        <section className="overflow-hidden rounded-[24px] border border-brand-100 bg-white">
          {orders.length ? (
            <div className="divide-y divide-brand-100">
              {orders.map((order) => (
                <OrderRow
                  key={order.id}
                  order={order}
                  busy={busyOrder === order.id}
                  onPay={() => void pay(order)}
                  onCancel={() => void cancel(order)}
                  onAskAgain={() => {
                    const again = services.find((item) => item.id === order.service.id);
                    if (again && hasPlan) {
                      setTab("Request a service");
                      setSelectedService(again);
                    }
                  }}
                />
              ))}
            </div>
          ) : (
            <EmptyState text="You have not requested any add-on services yet." />
          )}
        </section>
      )}

      {selectedService && (
        <RequestModal
          service={selectedService}
          elders={elders}
          onClose={() => setSelectedService(null)}
          onDone={(message) => {
            setSelectedService(null);
            setNotice(message);
            setTab("My requests");
            void load();
          }}
        />
      )}
    </>
  );
}

function ServiceCard({
  service,
  canRequest,
  onRequest,
}: {
  service: CustomerAddonService;
  canRequest: boolean;
  onRequest: () => void;
}) {
  return (
    <article className="flex flex-col rounded-[24px] border border-brand-100 bg-white p-6 transition-colors hover:border-primary/35">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-primary">
        <PackagePlus size={21} strokeWidth={1.6} aria-hidden="true" />
      </span>

      <h2 className="mt-5 text-xl font-semibold tracking-tight text-brand-900">
        {service.name}
      </h2>
      <p className="mt-3 text-sm leading-6 text-slate-500">
        {service.description || "Extra care support for your elder."}
      </p>
      {service.highlights.length > 0 && (
        <ul className="mt-4 space-y-2">
          {service.highlights.slice(0, 5).map((point, index) => (
            <li key={index} className="flex gap-2 text-xs leading-5 text-slate-600">
              <Check size={14} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
              <span className="min-w-0">{point}</span>
            </li>
          ))}
        </ul>
      )}

      <p className="mt-5 text-xs text-slate-500">
        {service.indicative_price
          ? `From ${service.indicative_price} | fee confirmed by our team`
          : "Fee confirmed by our team for your request"}
      </p>

      <button
        type="button"
        onClick={canRequest ? onRequest : undefined}
        disabled={!canRequest}
        className="button-primary mt-4 cursor-pointer justify-center disabled:cursor-not-allowed disabled:opacity-60"
      >
        {canRequest ? "Request this service" : "Care plan needed"}
        <ArrowUpRight size={16} aria-hidden="true" />
      </button>
    </article>
  );
}

function RequestModal({
  service,
  elders,
  onClose,
  onDone,
}: {
  service: CustomerAddonService;
  elders: CustomerAddonElder[];
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  const [elderId, setElderId] = useState(elders[0]?.id ?? 0);
  const [requestedDate, setRequestedDate] = useState("");
  const [requestedTime, setRequestedTime] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const elder = elders.find((item) => item.id === elderId);

  async function submit() {
    if (!elder) {
      setMessage("Choose the elder this service is for.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const response = await requestCustomerAddon({
        service_id: service.id,
        elder_profile_id: elder.id,
        requested_date: requestedDate || undefined,
        requested_time: requestedTime || undefined,
        customer_note: note.trim() || undefined,
      });
      onDone(response?.message || "Request sent. Our care team will reply soon.");
    } catch (caught) {
      setMessage(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title="Request a service" onClose={onClose}>
      <div className="rounded-2xl border border-brand-100 bg-brand-50/65 p-4">
        <p className="text-lg font-semibold text-brand-900">{service.name}</p>
        <p className="mt-1 text-sm text-slate-500">
          Our team will review your request and confirm the fee. You pay only after we approve it.
        </p>
      </div>

      <fieldset disabled={busy} className="mt-5 grid gap-4">
        <label className="text-sm font-semibold text-brand-900">
          Who is it for?
          <select
            value={elderId}
            onChange={(event) => setElderId(Number(event.target.value))}
            className="mt-2 h-12 w-full rounded-xl border border-brand-100 bg-white px-4 text-sm outline-none focus:border-primary"
          >
            {elders.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} - {item.plan_name}
              </option>
            ))}
          </select>
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-semibold text-brand-900">
            Preferred date (optional)
            <input
              type="date"
              min={new Date().toLocaleDateString("en-CA")}
              max={elder?.end_date}
              value={requestedDate}
              onChange={(event) => setRequestedDate(event.target.value)}
              className="mt-2 h-12 w-full rounded-xl border border-brand-100 px-4 text-sm outline-none focus:border-primary"
            />
          </label>
          <div className="min-w-0 text-sm font-semibold text-brand-900">
            Preferred time (optional)
            <TimeInput
              label="Preferred time"
              value={requestedTime}
              onChange={setRequestedTime}
            />
          </div>
        </div>

        <label className="text-sm font-semibold text-brand-900">
          Tell us what you need
          <textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            rows={4}
            maxLength={1000}
            className="mt-2 w-full rounded-xl border border-brand-100 px-4 py-3 text-sm outline-none focus:border-primary"
            placeholder="For example how often, any health conditions, and anything we should know"
          />
        </label>
      </fieldset>

      {message && (
        <p role="alert" className="mt-4 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {message}
        </p>
      )}

      <button
        type="button"
        disabled={busy || !elder}
        onClick={submit}
        className="button-primary mt-6 w-full cursor-pointer justify-center disabled:opacity-60"
      >
        {busy ? <Loader2 className="animate-spin" size={17} /> : <Check size={17} />}
        Send request
      </button>
    </Modal>
  );
}

function OrderRow({
  order,
  busy,
  onPay,
  onCancel,
  onAskAgain,
}: {
  order: CustomerAddonOrder;
  busy: boolean;
  onPay: () => void;
  onCancel: () => void;
  onAskAgain: () => void;
}) {
  const key = order.status_key;
  const paid = order.payment_status === "Paid";

  return (
    <article className="p-6 sm:p-7">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-4">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-primary">
            <PackagePlus size={20} strokeWidth={1.6} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-base font-semibold text-brand-900 sm:text-lg">
                {order.service.name}
              </h2>
              <span className={"rounded-full border px-3 py-1 text-[11px] font-semibold " + (statusStyle[key] ?? statusStyle.cancelled)}>
                {order.status}
              </span>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              {order.addon_order_number} | For {order.elder.name || "your elder"}
              {order.created_at ? " | Requested " + order.created_at : ""}
            </p>

            {key === "requested" && (
              <p className="mt-3 text-sm text-slate-600">
                We are reviewing your request. We will confirm the fee here and by email.
              </p>
            )}
            {key === "approved" && (
              <p className="mt-3 text-sm text-slate-600">
                Approved. Please pay{order.expires_at ? " by " + order.expires_at : ""} to confirm the service.
              </p>
            )}
            {key === "confirmed" && (
              <p className="mt-3 text-sm text-slate-600">
                {order.service.requires_appointment
                  ? "Payment received. Use Request a visit to choose a time, or our team will contact you to arrange it."
                  : "Payment received. Our care team will contact you to arrange this service."}
              </p>
            )}
            {key === "completed" && (
              <p className="mt-3 text-sm text-emerald-700">This service has been completed.</p>
            )}
            {key === "declined" && (
              <p className="mt-3 text-sm text-red-700">
                {order.decline_reason || "We are not able to arrange this right now."}
              </p>
            )}
            {key === "expired" && (
              <p className="mt-3 text-sm text-slate-600">
                This approval was not paid in time and has lapsed. You can request the service again.
              </p>
            )}
            {order.quote_note && (key === "approved" || paid) && (
              <p className="mt-3 border-l-2 border-primary pl-3 text-sm text-slate-600">
                {order.quote_note}
              </p>
            )}
            {order.customer_note && (key === "requested" || key === "approved") && (
              <p className="mt-3 text-xs text-slate-400">Your note: {order.customer_note}</p>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-3">
              {order.can_pay && (
                <button type="button" onClick={onPay} disabled={busy} className="button-primary cursor-pointer disabled:opacity-60">
                  {busy ? <Loader2 className="animate-spin" size={16} /> : <CreditCard size={16} />}
                  Pay {order.amounts.formatted_total_amount}
                </button>
              )}
              {order.invoice && key !== "requested" && (
                <a href={customerInvoicePdfUrl(order.invoice.id)} target="_blank" rel="noreferrer" className="text-link">
                  Invoice {order.invoice.invoice_number} <FileText size={15} />
                </a>
              )}
              {order.service.requires_appointment &&
                paid &&
                !["completed", "cancelled", "refunded"].includes(key) && (
                  <Link to={`/customer/appointments?addon=${order.id}`} className="text-link">
                    Request a visit <ArrowUpRight size={15} />
                  </Link>
                )}
              {(key === "declined" || key === "expired") && (
                <button type="button" onClick={onAskAgain} className="text-link cursor-pointer">
                  Request again <ArrowUpRight size={15} />
                </button>
              )}
              {order.can_cancel && (
                <button type="button" onClick={onCancel} disabled={busy} className="cursor-pointer text-xs font-semibold text-slate-400 hover:text-red-600 disabled:opacity-50">
                  Cancel request
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="text-left sm:text-right">
          <p className="text-sm font-semibold text-brand-900">
            {key === "requested" || key === "declined" || key === "cancelled"
              ? "Fee to be confirmed"
              : order.amounts.formatted_total_amount}
          </p>
          {order.invoice && key !== "requested" && (
            <p className="mt-1 text-[11px] text-slate-400">{order.invoice.invoice_number}</p>
          )}
        </div>
      </div>
    </article>
  );
}

async function payWithRazorpay(order: PaymentOrder, invoiceId: number) {
  await loadScript(
    "https://checkout.razorpay.com/v1/checkout.js",
    "razorpay-checkout-js",
  );

  if (!window.Razorpay || !order.key_id || !order.order_id) {
    throw new Error("Razorpay checkout could not be loaded.");
  }

  const RazorpayCheckout = window.Razorpay;

  await new Promise<void>((resolve, reject) => {
    const checkout = new RazorpayCheckout({
      key: order.key_id,
      amount: order.amount_minor,
      currency: order.currency,
      name: "Elder Care",
      description: "Add-on service payment",
      order_id: order.order_id,
      handler: async (response: {
        razorpay_order_id: string;
        razorpay_payment_id: string;
        razorpay_signature: string;
      }) => {
        try {
          await verifyRazorpayPayment({ invoice_id: invoiceId, ...response });
          resolve();
        } catch (caught) {
          reject(caught);
        }
      },
      modal: {
        ondismiss: () => reject(new Error("Payment was cancelled.")),
      },
    });

    checkout.open();
  });
}

async function payWithPaypal(order: PaymentOrder, invoiceId: number) {
  if (!order.client_id || !order.order_id) {
    throw new Error("PayPal checkout is not configured.");
  }

  const containerId = "paypal-addon-checkout-container";
  let container = document.getElementById(containerId);
  if (!container) {
    container = document.createElement("div");
    container.id = containerId;
    container.style.position = "fixed";
    container.style.inset = "0";
    container.style.zIndex = "9999";
    container.style.display = "grid";
    container.style.placeItems = "center";
    container.style.background = "rgba(15, 23, 42, 0.45)";
    container.innerHTML =
      '<div style="width:min(420px, calc(100vw - 32px));border-radius:24px;background:#fff;padding:24px;box-shadow:0 24px 80px rgba(15,23,42,.25)"><div id="paypal-addon-buttons"></div></div>';
    document.body.appendChild(container);
  }

  try {
    await loadScript(
      "https://www.paypal.com/sdk/js?client-id=" +
        encodeURIComponent(order.client_id) +
        "&currency=" +
        encodeURIComponent(order.currency),
      "paypal-sdk-js-" + order.currency,
    );

    if (!window.paypal) {
      throw new Error("PayPal checkout could not be loaded.");
    }

    await new Promise<void>((resolve, reject) => {
      window.paypal
        ?.Buttons({
          createOrder: () => order.order_id,
          onApprove: async (data: { orderID?: string }) => {
            try {
              await capturePaypalPayment({
                invoice_id: invoiceId,
                order_id: data.orderID || order.order_id || "",
              });
              resolve();
            } catch (caught) {
              reject(caught);
            }
          },
          onCancel: () => {
            reject(new Error("Payment was cancelled."));
          },
          onError: (caught: unknown) => {
            reject(caught);
          },
        })
        .render("#paypal-addon-buttons")
        .catch(reject);
    });
  } finally {
    container?.remove();
  }
}

function loadScript(src: string, id: string) {
  return new Promise<void>((resolve, reject) => {
    if (document.getElementById(id)) {
      resolve();
      return;
    }

    const script = document.createElement("script");
    script.id = id;
    script.src = src;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove();
      reject(new Error("Unable to load payment script."));
    };
    document.body.appendChild(script);
  });
}

function errorMessage(error: unknown) {
  if (
    error instanceof ApiError &&
    typeof error.details === "object" &&
    error.details
  ) {
    const details = error.details as {
      message?: string;
      errors?: Record<string, string[]>;
    };
    return (
      details.message ||
      Object.values(details.errors ?? {})[0]?.[0] ||
      "The request could not be completed."
    );
  }

  return error instanceof Error ? error.message : "The request could not be completed.";
}
