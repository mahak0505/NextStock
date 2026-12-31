import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useCart } from "../../context/useCart";
import { customerService } from "../../services/customerService";
import { orderService } from "../../services/orderService";
import { launchRazorpayCheckout } from "../../services/paymentService";
import { getApiErrorMessage } from "../../services/storeService";
import { formatCurrency, formatDateTime, getStatusTone } from "../../utils/formatters";

const INITIAL_FORM = {
  shippingName: "",
  shippingPhone: "",
  shippingAddress: "",
  shippingCity: "",
  shippingState: "",
  shippingPostalCode: "",
  notes: "",
};

export default function Checkout() {
  const { cart, refreshCart } = useCart();

  const [form, setForm] = useState(INITIAL_FORM);
  const [customerEmail, setCustomerEmail] = useState("");
  const [profileLoading, setProfileLoading] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [initiatingPayment, setInitiatingPayment] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState("");

  const [createdOrder, setCreatedOrder] = useState(null);
  const [paymentResult, setPaymentResult] = useState(null);
  // paymentResult: { status: "SUCCESS" | "REVIEW" | "FAILED" | "CANCELLED", message, paymentId? }

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      setProfileLoading(true);
      try {
        const profile = await customerService.getProfile();
        if (!active || !profile) return;
        setCustomerEmail(profile.email || "");
        setForm((prev) => ({
          ...prev,
          shippingName: prev.shippingName || profile.fullName || "",
          shippingPhone: prev.shippingPhone || profile.phone || "",
          shippingAddress: prev.shippingAddress || profile.address || "",
          shippingCity: prev.shippingCity || profile.city || "",
          shippingState: prev.shippingState || profile.state || "",
          shippingPostalCode: prev.shippingPostalCode || profile.postalCode || "",
        }));
      } catch {
        // Profile prefill is optional; customer can fill shipping fields manually.
      } finally {
        if (active) {
          setProfileLoading(false);
        }
      }
    }

    loadProfile();
    return () => {
      active = false;
    };
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const hasStockIssue =
    !createdOrder &&
    cart.items.some(
      (item) =>
        Number(item.availableStock ?? 0) <= 0 ||
        Number(item.quantity) > Number(item.availableStock ?? 0)
    );

  const initiateRazorpayForOrder = async (order, shippingContact) => {
    if (initiatingPayment || verifying) return;
    setInitiatingPayment(true);
    setError("");
    setVerifying(false);

    await launchRazorpayCheckout({
      orderId: order.orderId,
      orderNumber: order.orderNumber,
      prefill: {
        name: shippingContact.shippingName,
        email: customerEmail || undefined,
        contact: shippingContact.shippingPhone,
      },
      onVerifying: () => {
        setInitiatingPayment(false);
        setVerifying(true);
      },
      onSuccess: async (message, rzpResponse) => {
        setInitiatingPayment(false);
        setVerifying(false);
        setPaymentResult({
          status: "SUCCESS",
          message,
          paymentId: rzpResponse?.razorpay_payment_id,
        });
        await refreshCart();
        try {
          const updated = await orderService.getOrderDetails(order.orderId);
          setCreatedOrder(updated);
        } catch {
          // Keep existing order snapshot if refresh fails.
        }
      },
      onReviewNeeded: async (message, rzpResponse) => {
        setInitiatingPayment(false);
        setVerifying(false);
        setPaymentResult({
          status: "REVIEW",
          message,
          paymentId: rzpResponse?.razorpay_payment_id,
        });
        try {
          const updated = await orderService.getOrderDetails(order.orderId);
          setCreatedOrder(updated);
        } catch {
          // Keep existing order snapshot if refresh fails.
        }
      },
      onFailure: (message) => {
        setInitiatingPayment(false);
        setVerifying(false);
        setPaymentResult({
          status: "FAILED",
          message,
        });
      },
      onCancel: (message) => {
        setInitiatingPayment(false);
        setVerifying(false);
        setPaymentResult({
          status: "CANCELLED",
          message,
        });
      },
    });
  };

  const handlePlaceOrderAndPay = async (e) => {
    e.preventDefault();
    setError("");
    setPaymentResult(null);

    if (createdOrder) {
      await initiateRazorpayForOrder(createdOrder, form);
      return;
    }

    setSubmitting(true);
    try {
      const order = await orderService.checkout({
        shippingName: form.shippingName.trim(),
        shippingPhone: form.shippingPhone.trim(),
        shippingAddress: form.shippingAddress.trim(),
        shippingCity: form.shippingCity.trim(),
        shippingState: form.shippingState.trim(),
        shippingPostalCode: form.shippingPostalCode.trim(),
        notes: form.notes.trim() || null,
      });

      setCreatedOrder(order);
      setSubmitting(false);
      await initiateRazorpayForOrder(order, form);
    } catch (err) {
      setSubmitting(false);
      setError(getApiErrorMessage(err, "Unable to place order. Please review your details."));
    }
  };

  // Completed payment (success or stock review) screen
  if (createdOrder && (paymentResult?.status === "SUCCESS" || paymentResult?.status === "REVIEW")) {
    const isSuccess = paymentResult.status === "SUCCESS";
    return (
      <div>
        <div className="cust-page-head">
          <div>
            <p className="cust-eyebrow">Payment Confirmation</p>
            <h1>{isSuccess ? "Order Confirmed" : "Order Under Stock Review"}</h1>
          </div>
          <Link to="/customer/orders" className="cust-btn cust-btn-outline">
            View My Orders
          </Link>
        </div>

        <div className={`cust-alert ${isSuccess ? "cust-alert-success" : "cust-alert-warning"}`}>
          <div>
            <strong>{paymentResult.message}</strong>
            {paymentResult.paymentId && (
              <p style={{ fontSize: "13px", marginTop: "4px" }}>
                Razorpay Payment ID: <code>{paymentResult.paymentId}</code>
              </p>
            )}
          </div>
        </div>

        <div className="cust-card">
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              gap: "16px",
              paddingBottom: "18px",
              borderBottom: "1px solid var(--hairline)",
              marginBottom: "18px",
            }}
          >
            <div>
              <p style={{ fontSize: "12px", color: "var(--muted)", textTransform: "uppercase" }}>
                Order Number
              </p>
              <h2 style={{ fontSize: "24px", marginTop: "4px" }}>{createdOrder.orderNumber}</h2>
              <p style={{ fontSize: "13px", color: "var(--muted)", marginTop: "4px" }}>
                Placed on {formatDateTime(createdOrder.createdAt)}
              </p>
            </div>

            <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
              <span className={`cust-badge cust-badge-${getStatusTone(createdOrder.status)}`}>
                Order: {createdOrder.status}
              </span>
              <span
                className={`cust-badge cust-badge-${getStatusTone(createdOrder.paymentStatus)}`}
              >
                Payment: {createdOrder.paymentStatus}
              </span>
            </div>
          </div>

          <div className="cust-table-wrap">
            <table className="cust-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>SKU</th>
                  <th>Qty</th>
                  <th>Unit Price</th>
                  <th style={{ textAlign: "right" }}>Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {(createdOrder.items || []).map((item) => (
                  <tr key={item.productId}>
                    <td>{item.productName}</td>
                    <td>{item.sku}</td>
                    <td>{item.quantity}</td>
                    <td>{formatCurrency(item.unitPrice)}</td>
                    <td style={{ textAlign: "right" }}>{formatCurrency(item.subtotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "16px",
              marginTop: "20px",
            }}
          >
            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              <Link
                to={`/customer/orders/${createdOrder.orderId}`}
                className="cust-btn cust-btn-primary"
              >
                View Order Details
              </Link>
              <Link to="/customer" className="cust-btn cust-btn-outline">
                Continue Shopping
              </Link>
            </div>

            <div style={{ fontSize: "20px", fontWeight: 600 }}>
              Total Paid: {formatCurrency(createdOrder.totalAmount)}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Empty cart before order creation
  if (!createdOrder && cart.items.length === 0) {
    return (
      <div>
        <div className="cust-page-head">
          <div>
            <p className="cust-eyebrow">Checkout</p>
            <h1>Shipping &amp; Payment</h1>
          </div>
        </div>
        <div className="cust-empty">
          <h2>Your cart is empty</h2>
          <p>Add items to your cart before proceeding to checkout.</p>
          <Link to="/customer" className="cust-btn cust-btn-primary">
            Browse Storefront
          </Link>
        </div>
      </div>
    );
  }

  const summaryItems = createdOrder ? createdOrder.items || [] : cart.items;
  const summaryTotal = createdOrder ? createdOrder.totalAmount : cart.subtotal;

  return (
    <div>
      <Link to="/customer/cart" className="cust-breadcrumb">
        &larr; Back to Cart
      </Link>

      <div className="cust-page-head">
        <div>
          <p className="cust-eyebrow">Secure Checkout</p>
          <h1>Shipping &amp; Payment</h1>
        </div>
      </div>

      {verifying && (
        <div className="cust-alert cust-alert-info">
          Verifying payment signature and confirming inventory... Please wait.
        </div>
      )}

      {paymentResult && (paymentResult.status === "FAILED" || paymentResult.status === "CANCELLED") && (
        <div
          className={`cust-alert ${
            paymentResult.status === "CANCELLED" ? "cust-alert-warning" : "cust-alert-error"
          }`}
        >
          <div>
            <strong>
              {paymentResult.status === "FAILED" ? "Payment Failed" : "Payment Cancelled"}
            </strong>
            <p style={{ fontSize: "13px", marginTop: "4px" }}>{paymentResult.message}</p>
            {createdOrder && (
              <p style={{ fontSize: "12px", marginTop: "4px" }}>
                Order <strong>{createdOrder.orderNumber}</strong> is saved as PENDING. You can
                retry payment below or from My Orders.
              </p>
            )}
          </div>
          {createdOrder && (
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              <button
                type="button"
                className="cust-btn cust-btn-accent"
                disabled={initiatingPayment || verifying}
                onClick={() => initiateRazorpayForOrder(createdOrder, form)}
              >
                {initiatingPayment ? "Opening Razorpay..." : "Retry Payment"}
              </button>
              <Link
                to={`/customer/orders/${createdOrder.orderId}`}
                className="cust-btn cust-btn-outline"
              >
                Order Details
              </Link>
            </div>
          )}
        </div>
      )}

      {hasStockIssue && (
        <div className="cust-alert cust-alert-warning">
          <span>
            One or more items in your cart are out of stock or exceed current available
            stock. Return to your cart to adjust quantities before placing this order.
          </span>
          <Link to="/customer/cart" className="cust-btn cust-btn-outline">
            Fix Cart
          </Link>
        </div>
      )}

      {error && <div className="cust-alert cust-alert-error">{error}</div>}

      <div className="cust-two-col">
        <form className="cust-card" onSubmit={handlePlaceOrderAndPay}>
          <h2 style={{ fontSize: "22px", marginBottom: "6px" }}>Shipping Information</h2>
          <p style={{ fontSize: "13px", color: "var(--muted)", marginBottom: "20px" }}>
            {profileLoading
              ? "Loading saved profile details..."
              : createdOrder
              ? `Order ${createdOrder.orderNumber} created. Complete Razorpay payment to confirm.`
              : "Pre-filled from your customer profile where available."}
          </p>

          <div className="cust-form-grid">
            <div className="cust-field">
              <label htmlFor="shippingName">Full Name *</label>
              <input
                id="shippingName"
                name="shippingName"
                className="cust-input"
                value={form.shippingName}
                onChange={handleChange}
                maxLength={100}
                required
                disabled={Boolean(createdOrder)}
              />
            </div>

            <div className="cust-field">
              <label htmlFor="shippingPhone">Phone Number *</label>
              <input
                id="shippingPhone"
                name="shippingPhone"
                className="cust-input"
                value={form.shippingPhone}
                onChange={handleChange}
                maxLength={20}
                required
                disabled={Boolean(createdOrder)}
              />
            </div>

            <div className="cust-field full">
              <label htmlFor="shippingAddress">Street Address *</label>
              <input
                id="shippingAddress"
                name="shippingAddress"
                className="cust-input"
                value={form.shippingAddress}
                onChange={handleChange}
                maxLength={255}
                required
                disabled={Boolean(createdOrder)}
              />
            </div>

            <div className="cust-field">
              <label htmlFor="shippingCity">City *</label>
              <input
                id="shippingCity"
                name="shippingCity"
                className="cust-input"
                value={form.shippingCity}
                onChange={handleChange}
                maxLength={100}
                required
                disabled={Boolean(createdOrder)}
              />
            </div>

            <div className="cust-field">
              <label htmlFor="shippingState">State *</label>
              <input
                id="shippingState"
                name="shippingState"
                className="cust-input"
                value={form.shippingState}
                onChange={handleChange}
                maxLength={100}
                required
                disabled={Boolean(createdOrder)}
              />
            </div>

            <div className="cust-field">
              <label htmlFor="shippingPostalCode">Postal Code *</label>
              <input
                id="shippingPostalCode"
                name="shippingPostalCode"
                className="cust-input"
                value={form.shippingPostalCode}
                onChange={handleChange}
                maxLength={20}
                required
                disabled={Boolean(createdOrder)}
              />
            </div>

            <div className="cust-field full">
              <label htmlFor="notes">Delivery Notes (Optional)</label>
              <textarea
                id="notes"
                name="notes"
                className="cust-textarea"
                rows={3}
                maxLength={255}
                placeholder="Landmark, preferred delivery window, or instructions..."
                value={form.notes}
                onChange={handleChange}
                disabled={Boolean(createdOrder)}
              />
            </div>
          </div>

          <button
            type="submit"
            className="cust-btn cust-btn-accent"
            style={{ width: "100%", marginTop: "22px" }}
            disabled={hasStockIssue || submitting || initiatingPayment || verifying}
          >
            {submitting
              ? "Creating Order..."
              : initiatingPayment
              ? "Opening Razorpay..."
              : verifying
              ? "Verifying Payment..."
              : createdOrder
              ? `Pay ${formatCurrency(summaryTotal)} with Razorpay`
              : `Place Order & Pay ${formatCurrency(summaryTotal)}`}
          </button>
        </form>

        <aside className="cust-card">
          <h2 style={{ fontSize: "22px", marginBottom: "16px" }}>Order Summary</h2>

          <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginBottom: "16px" }}>
            {summaryItems.map((item) => (
              <div
                key={item.productId}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: "12px",
                  fontSize: "14px",
                  paddingBottom: "10px",
                  borderBottom: "1px solid var(--hairline)",
                }}
              >
                <div>
                  <div style={{ fontWeight: 500 }}>{item.productName}</div>
                  <div style={{ fontSize: "12px", color: "var(--muted)" }}>
                    Qty {item.quantity} &times; {formatCurrency(item.unitPrice)}
                  </div>
                </div>
                <strong>{formatCurrency(item.lineTotal ?? item.subtotal)}</strong>
              </div>
            ))}
          </div>

          <div className="cust-summary-row total">
            <span>Total Payable</span>
            <span>{formatCurrency(summaryTotal)}</span>
          </div>

          <p style={{ fontSize: "12px", color: "var(--muted)", marginTop: "12px", lineHeight: 1.5 }}>
            Payments are processed securely via Razorpay Test Mode. On desktop, scan the UPI
            QR code using any supported UPI app. Cards and net banking are also available
            where enabled.
          </p>
        </aside>
      </div>
    </div>
  );
}
