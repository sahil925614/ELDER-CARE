import {
  activatePaypalSubscription,
  capturePaypalPayment,
  verifyRazorpayPayment,
  verifyRazorpaySubscription,
  type PaymentOrder,
} from "@/features/plans/planCatalog";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
    paypal?: {
      Buttons: (options: Record<string, unknown>) => { render: (selector: string) => Promise<void> };
    };
  }
}

export async function payWithRazorpay(order: PaymentOrder, invoiceId: number) {
  await loadScript("https://checkout.razorpay.com/v1/checkout.js", "razorpay-checkout-js");

  if (!window.Razorpay || !order.key_id || (!order.order_id && !order.subscription_id)) {
    throw new Error("Razorpay checkout could not be loaded.");
  }
  const RazorpayCheckout = window.Razorpay;

  await new Promise<void>((resolve, reject) => {
    const checkout = new RazorpayCheckout({
      key: order.key_id,
      amount: order.amount_minor,
      currency: order.currency,
      name: "Elder Care",
      description: "Subscription invoice payment",
      ...(order.type === "recurring"
        ? { subscription_id: order.subscription_id }
        : { order_id: order.order_id }),
      prefill: {
        name: order.customer?.name || "",
        email: order.customer?.email || "",
        contact: order.customer?.phone || "",
      },
      handler: async (response: {
        razorpay_order_id?: string;
        razorpay_payment_id: string;
        razorpay_subscription_id?: string;
        razorpay_signature: string;
      }) => {
        try {
          if (order.type === "recurring" && response.razorpay_subscription_id) {
            await verifyRazorpaySubscription({
              invoice_id: invoiceId,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_subscription_id: response.razorpay_subscription_id,
              razorpay_signature: response.razorpay_signature,
            });
          } else {
            await verifyRazorpayPayment({
              invoice_id: invoiceId,
              razorpay_order_id: response.razorpay_order_id || "",
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
          }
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

export async function payWithPaypal(order: PaymentOrder, invoiceId: number) {
  if (!order.client_id || (!order.order_id && !order.plan_id)) {
    throw new Error("PayPal checkout is not configured.");
  }

  const containerId = "paypal-checkout-container";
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
    container.innerHTML = '<div style="width:min(420px, calc(100vw - 32px));border-radius:24px;background:#fff;padding:24px;box-shadow:0 24px 80px rgba(15,23,42,.25)"><div id="paypal-buttons"></div></div>';
    document.body.appendChild(container);
  }

  await loadScript(
    "https://www.paypal.com/sdk/js?client-id=" +
      encodeURIComponent(order.client_id) +
      "&currency=" +
      encodeURIComponent(order.currency) +
      (order.type === "recurring" ? "&vault=true&intent=subscription" : ""),
    "paypal-sdk-js-" + order.currency,
  );

  if (!window.paypal) {
    throw new Error("PayPal checkout could not be loaded.");
  }

  await new Promise<void>((resolve, reject) => {
    window.paypal
      ?.Buttons({
        ...(order.type === "recurring"
          ? {
              createSubscription: (_data: unknown, actions: { subscription: { create: (payload: { plan_id: string }) => Promise<string> } }) =>
                actions.subscription.create({ plan_id: order.plan_id || "" }),
            }
          : { createOrder: () => order.order_id }),
        onApprove: async (data: { orderID?: string; subscriptionID?: string }) => {
          try {
            if (order.type === "recurring" && data.subscriptionID) {
              await activatePaypalSubscription({ invoice_id: invoiceId, subscription_id: data.subscriptionID });
            } else {
              await capturePaypalPayment({ invoice_id: invoiceId, order_id: data.orderID || order.order_id || "" });
            }
            container?.remove();
            resolve();
          } catch (caught) {
            reject(caught);
          }
        },
        onCancel: () => {
          container?.remove();
          reject(new Error("Payment was cancelled."));
        },
        onError: (caught: unknown) => {
          container?.remove();
          reject(caught);
        },
      })
      .render("#paypal-buttons")
      .catch(reject);
  });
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
    script.onerror = () => reject(new Error("Unable to load payment script."));
    document.body.appendChild(script);
  });
}
