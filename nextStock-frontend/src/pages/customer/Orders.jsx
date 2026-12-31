import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { orderService } from "../../services/orderService";
import { getApiErrorMessage } from "../../services/storeService";
import { formatCurrency, formatDateTime, getStatusTone } from "../../utils/formatters";

const STATUS_FILTERS = ["ALL", "CONFIRMED", "PENDING", "PAYMENT_REVIEW"];

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  useEffect(() => {
    let active = true;

    async function loadOrders() {
      setLoading(true);
      setError("");
      try {
        const data = await orderService.getMyOrders();
        if (active) {
          const list = Array.isArray(data) ? data : [];
          list.sort(
            (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
          );
          setOrders(list);
        }
      } catch (err) {
        if (active) {
          // Backend throws 404 before a customer profile/order exists yet.
          if (err?.response?.status === 404) {
            setOrders([]);
          } else {
            setError(getApiErrorMessage(err, "Unable to load your order history."));
          }
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadOrders();
    return () => {
      active = false;
    };
  }, []);

  const filteredOrders = useMemo(() => {
    if (statusFilter === "ALL") return orders;
    return orders.filter(
      (order) => String(order.status || "").toUpperCase() === statusFilter
    );
  }, [orders, statusFilter]);

  return (
    <div>
      <div className="cust-page-head">
        <div>
          <p className="cust-eyebrow">Purchase History</p>
          <h1>My Orders</h1>
        </div>

        <Link to="/customer" className="cust-btn cust-btn-outline">
          Continue Shopping
        </Link>
      </div>

      {error && <div className="cust-alert cust-alert-error">{error}</div>}

      {!loading && orders.length > 0 && (
        <div className="cust-category-pills" role="tablist" aria-label="Filter orders by status">
          {STATUS_FILTERS.map((status) => (
            <button
              key={status}
              type="button"
              className={`cust-chip ${statusFilter === status ? "active" : ""}`}
              onClick={() => setStatusFilter(status)}
            >
              {status === "ALL" ? `All (${orders.length})` : status.replace("_", " ")}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="cust-loading-box">
          <div className="cust-spinner" aria-hidden="true" />
          <h3>Loading your orders...</h3>
          <p style={{ color: "var(--muted)", fontSize: "14px" }}>
            Fetching your order history and payment statuses.
          </p>
        </div>
      ) : orders.length === 0 ? (
        <div className="cust-empty">
          <h2>No orders yet</h2>
          <p>Once you place an order, you can track its status and items here.</p>
          <Link to="/customer" className="cust-btn cust-btn-primary">
            Explore Storefront
          </Link>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="cust-empty">
          <h3>No {statusFilter.replace("_", " ").toLowerCase()} orders</h3>
          <p>Try switching to another status filter.</p>
          <button
            type="button"
            className="cust-btn cust-btn-outline"
            onClick={() => setStatusFilter("ALL")}
          >
            Show All Orders
          </button>
        </div>
      ) : (
        <div className="cust-order-list">
          {filteredOrders.map((order) => {
            const totalUnits = (order.items || []).reduce(
              (sum, item) => sum + Number(item.quantity || 0),
              0
            );

            return (
              <article key={order.orderId} className="cust-order-card">
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                    <h2 style={{ fontSize: "20px" }}>{order.orderNumber}</h2>
                    <span className={`cust-badge cust-badge-${getStatusTone(order.status)}`}>
                      {order.status}
                    </span>
                    <span
                      className={`cust-badge cust-badge-${getStatusTone(order.paymentStatus)}`}
                    >
                      Payment: {order.paymentStatus}
                    </span>
                  </div>
                  <p style={{ fontSize: "13px", color: "var(--muted)", marginTop: "6px" }}>
                    Placed on {formatDateTime(order.createdAt)} &middot; {totalUnits}{" "}
                    {totalUnits === 1 ? "item" : "items"}
                  </p>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "18px", flexWrap: "wrap" }}>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: "12px", color: "var(--muted)" }}>Order Total</div>
                    <strong style={{ fontSize: "18px" }}>
                      {formatCurrency(order.totalAmount)}
                    </strong>
                  </div>

                  <Link
                    to={`/customer/orders/${order.orderId}`}
                    className="cust-btn cust-btn-primary"
                  >
                    {order.status === "PENDING" && order.paymentStatus === "PENDING"
                      ? "Pay / View Details"
                      : "View Details"}
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
