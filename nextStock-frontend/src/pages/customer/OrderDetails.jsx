import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useCart } from "../../context/useCart";
import { customerService } from "../../services/customerService";
import { orderService } from "../../services/orderService";
import { launchRazorpayCheckout } from "../../services/paymentService";
import { getApiErrorMessage } from "../../services/storeService";
import { formatCurrency, formatDateTime, getStatusTone } from "../../utils/formatters";

export default function OrderDetails() {
  const { orderId } = useParams();
  const { refreshCart } = useCart();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [initiatingPayment, setInitiatingPayment] = useState(false);
  const [paymentFeedback, setPaymentFeedback] = useState(null);

  const refreshOrder = useCallback(async () => {
    try {
      const data = await orderService.getOrderDetails(orderId);
      setOrder(data);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load order details."));
    }
  }, [orderId]);

  useEffect(() => {
    let active = true;
    orderService
      .getOrderDetails(orderId)
      .then((data) => {
        if (active) {
          setOrder(data);
          setError("");
        }
      })
      .catch((err) => {
        if (active) {
          setError(getApiErrorMessage(err, "Unable to load order details."));
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [orderId]);

  const handlePayNow = async () => {
    if (!order || initiatingPayment || verifying) return;
    setInitiatingPayment(true);
    setPaymentFeedback(null);
    setVerifying(false);

    let prefill = {};
    try {
      const profile = await customerService.getProfile();
      prefill = {
        name: profile?.fullName || undefined,
        email: profile?.email || undefined,
        contact: profile?.phone || undefined,
      };
    } catch {
      // Optional prefill
    }

    await launchRazorpayCheckout({
      orderId: order.orderId,
      orderNumber: order.orderNumber,
      prefill,
      onVerifying: () => {
        setInitiatingPayment(false);
        setVerifying(true);
      },
      onSuccess: async (message, rzpResponse) => {
        setInitiatingPayment(false);
        setVerifying(false);
        setPaymentFeedback({
          type: "success",
          message,
          paymentId: rzpResponse?.razorpay_payment_id,
        });
        await refreshCart();
        await refreshOrder();
      },
      onReviewNeeded: async (message, rzpResponse) => {
        setInitiatingPayment(false);
        setVerifying(false);
        setPaymentFeedback({
          type: "warning",
          message,
          paymentId: rzpResponse?.razorpay_payment_id,
        });
        await refreshOrder();
      },
      onFailure: (message) => {
        setInitiatingPayment(false);
        setVerifying(false);
        setPaymentFeedback({ type: "error", message });
      },
      onCancel: (message) => {
        setInitiatingPayment(false);
        setVerifying(false);
        setPaymentFeedback({ type: "warning", message });
      },
    });
  };

  if (loading) {
    return (
      <div className="cust-loading-box">
        <div className="cust-spinner" aria-hidden="true" />
        <h3>Loading order details...</h3>
        <p style={{ color: "var(--muted)", fontSize: "14px" }}>
          Fetching line items and current payment status.
        </p>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div>
        <Link to="/customer/orders" className="cust-breadcrumb">
          &larr; Back to My Orders
        </Link>
        <div className="cust-alert cust-alert-error">
          {error || "Order not found."}
        </div>
      </div>
    );
  }

  const canCompletePayment =
    String(order.status || "").toUpperCase() === "PENDING" &&
    String(order.paymentStatus || "").toUpperCase() === "PENDING";

  return (
    <div>
      <Link to="/customer/orders" className="cust-breadcrumb">
        &larr; Back to My Orders
      </Link>

      <div className="cust-page-head">
        <div>
          <p className="cust-eyebrow">Order Details</p>
          <h1>{order.orderNumber}</h1>
          <p style={{ fontSize: "13px", color: "var(--muted)", marginTop: "6px" }}>
            Placed on {formatDateTime(order.createdAt)}
          </p>
        </div>

        <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
          <span className={`cust-badge cust-badge-${getStatusTone(order.status)}`}>
            Order: {order.status}
          </span>
          <span className={`cust-badge cust-badge-${getStatusTone(order.paymentStatus)}`}>
            Payment: {order.paymentStatus}
          </span>
          {canCompletePayment && (
            <button
              type="button"
              className="cust-btn cust-btn-accent"
              disabled={initiatingPayment || verifying}
              onClick={handlePayNow}
            >
              {initiatingPayment
                ? "Opening Payment..."
                : verifying
                ? "Verifying..."
                : "Complete Payment"}
            </button>
          )}
        </div>
      </div>

      {canCompletePayment && (
        <div className="cust-alert cust-alert-info">
          On desktop, scan the UPI QR code using any supported UPI app to pay. Mobile
          users can pay with supported UPI apps, cards, or net banking where enabled.
        </div>
      )}

      {verifying && (
        <div className="cust-alert cust-alert-info">
          Verifying payment with Razorpay... Please do not close this page.
        </div>
      )}

      {paymentFeedback && (
        <div className={`cust-alert cust-alert-${paymentFeedback.type}`}>
          <div>
            <strong>{paymentFeedback.message}</strong>
            {paymentFeedback.paymentId && (
              <p style={{ fontSize: "13px", marginTop: "4px" }}>
                Razorpay Payment ID: <code>{paymentFeedback.paymentId}</code>
              </p>
            )}
          </div>
        </div>
      )}

      <div className="cust-card">
        <h2 style={{ fontSize: "22px", marginBottom: "16px" }}>Order Items</h2>

        <div className="cust-table-wrap">
          <table className="cust-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>SKU</th>
                <th>Quantity</th>
                <th>Unit Price</th>
                <th style={{ textAlign: "right" }}>Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {(order.items || []).map((item) => (
                <tr key={item.productId}>
                  <td>
                    <Link
                      to={`/customer/products/${item.productId}`}
                      style={{ color: "var(--ink)", fontWeight: 500, textDecoration: "none" }}
                    >
                      {item.productName}
                    </Link>
                  </td>
                  <td>{item.sku}</td>
                  <td>{item.quantity}</td>
                  <td>{formatCurrency(item.unitPrice)}</td>
                  <td style={{ textAlign: "right", fontWeight: 600 }}>
                    {formatCurrency(item.subtotal)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            marginTop: "20px",
            paddingTop: "16px",
            borderTop: "1px solid var(--hairline)",
          }}
        >
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: "13px", color: "var(--muted)" }}>Total Order Amount</div>
            <div style={{ fontSize: "24px", fontWeight: 600 }}>
              {formatCurrency(order.totalAmount)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
