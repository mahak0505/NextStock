import api from "./api";
import { getApiErrorMessage } from "./storeService";

const RAZORPAY_SCRIPT_URL = "https://checkout.razorpay.com/v1/checkout.js";

/**
 * Ensures the Razorpay Checkout SDK script is loaded on window.Razorpay.
 */
export function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (typeof window !== "undefined" && window.Razorpay) {
      resolve(true);
      return;
    }

    const existing = document.querySelector(`script[src="${RAZORPAY_SCRIPT_URL}"]`);
    if (existing) {
      existing.addEventListener("load", () => resolve(Boolean(window.Razorpay)), { once: true });
      existing.addEventListener("error", () => resolve(false), { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = RAZORPAY_SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export const paymentService = {
  createOrder: (orderId) =>
    api.post("/payments/create-order", { orderId }).then((res) => res.data),

  verifyPayment: (payload) =>
    api.post("/payments/verify", payload).then((res) => res.data),
};

/**
 * Creates/reuses a Razorpay order on the backend, opens the Razorpay Checkout
 * modal, and verifies the payment signature via /api/payments/verify.
 */
export async function launchRazorpayCheckout({
  orderId,
  orderNumber,
  prefill = {},
  onVerifying,
  onSuccess,
  onReviewNeeded,
  onFailure,
  onCancel,
}) {
  const sdkLoaded = await loadRazorpayScript();
  if (!sdkLoaded || !window.Razorpay) {
    onFailure?.(
      "Unable to load Razorpay Checkout SDK. Please check your internet connection and retry."
    );
    return;
  }

  let paymentOrder;
  try {
    paymentOrder = await paymentService.createOrder(orderId);
  } catch (err) {
    onFailure?.(getApiErrorMessage(err, "Unable to initiate Razorpay payment."));
    return;
  }

  let settled = false;

  const options = {
    key: paymentOrder.razorpayKeyId,
    amount: paymentOrder.amount,
    currency: paymentOrder.currency || "INR",
    name: "NextStock",
    description: orderNumber ? `Order ${orderNumber}` : `Order #${orderId}`,
    order_id: paymentOrder.razorpayOrderId,
    prefill,
    theme: {
      color: "#b75b3d",
    },
    handler: async (response) => {
      settled = true;
      onVerifying?.();
      try {
        const message = await paymentService.verifyPayment({
          orderId,
          razorpayOrderId: response.razorpay_order_id,
          razorpayPaymentId: response.razorpay_payment_id,
          razorpaySignature: response.razorpay_signature,
        });

        const normalizedMsg = String(message || "");
        if (
          normalizedMsg.toLowerCase().includes("stock") ||
          normalizedMsg.toLowerCase().includes("review")
        ) {
          onReviewNeeded?.(normalizedMsg, response);
        } else {
          onSuccess?.(
            normalizedMsg || "Payment verified and order confirmed successfully.",
            response
          );
        }
      } catch (err) {
        onFailure?.(
          getApiErrorMessage(
            err,
            "Payment was captured but verification failed. Please contact support."
          )
        );
      }
    },
    modal: {
      ondismiss: () => {
        if (!settled) {
          onCancel?.("Payment cancelled. Your order is still pending.");
        }
      },
    },
  };

  const rzp = new window.Razorpay(options);
  rzp.on("payment.failed", (resp) => {
    settled = true;
    const reason =
      resp?.error?.description ||
      resp?.error?.reason ||
      "Payment failed in Razorpay. Please try again.";
    onFailure?.(reason);
  });

  rzp.open();
}
