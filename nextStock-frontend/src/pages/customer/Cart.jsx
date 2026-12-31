import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../../context/useCart";
import { formatCurrency } from "../../utils/formatters";

export default function Cart() {
  const navigate = useNavigate();
  const {
    cart,
    loading,
    updatingProductId,
    error,
    setError,
    updateItemQuantity,
    removeItem,
    clearCart,
  } = useCart();

  const [confirmClear, setConfirmClear] = useState(false);

  const hasStockIssue = cart.items.some(
    (item) =>
      Number(item.availableStock ?? 0) <= 0 ||
      Number(item.quantity) > Number(item.availableStock ?? 0)
  );

  const handleQuantityChange = async (item, nextQty) => {
    setError("");
    if (nextQty <= 0) {
      await removeItem(item.productId);
      return;
    }
    await updateItemQuantity(item.productId, nextQty);
  };

  const handleClearCart = async () => {
    const res = await clearCart();
    if (res.ok) {
      setConfirmClear(false);
    }
  };

  return (
    <div>
      <div className="cust-page-head">
        <div>
          <p className="cust-eyebrow">Your Selection</p>
          <h1>Shopping Cart</h1>
        </div>

        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <Link to="/customer" className="cust-btn cust-btn-outline">
            Continue Shopping
          </Link>
          {cart.items.length > 0 && !confirmClear && (
            <button
              type="button"
              className="cust-btn cust-btn-danger-ghost"
              onClick={() => setConfirmClear(true)}
            >
              Clear Cart
            </button>
          )}
        </div>
      </div>

      {confirmClear && (
        <div className="cust-alert cust-alert-warning">
          <span>Remove all items from your cart?</span>
          <div style={{ display: "flex", gap: "8px" }}>
            <button
              type="button"
              className="cust-btn cust-btn-outline"
              onClick={() => setConfirmClear(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="cust-btn cust-btn-accent"
              onClick={handleClearCart}
            >
              Yes, Clear Cart
            </button>
          </div>
        </div>
      )}

      {error && <div className="cust-alert cust-alert-error">{error}</div>}

      {hasStockIssue && (
        <div className="cust-alert cust-alert-warning">
          <span>
            One or more items in your cart exceed current available stock. Adjust
            quantities before proceeding to checkout.
          </span>
        </div>
      )}

      {loading && cart.items.length === 0 ? (
        <div className="cust-loading-box">
          <div className="cust-spinner" aria-hidden="true" />
          <h3>Loading your cart...</h3>
          <p style={{ color: "var(--muted)", fontSize: "14px" }}>
            Syncing saved items and stock availability.
          </p>
        </div>
      ) : cart.items.length === 0 ? (
        <div className="cust-empty">
          <h2>Your cart is empty</h2>
          <p>Explore our catalog and add products to begin your order.</p>
          <Link to="/customer" className="cust-btn cust-btn-primary">
            Browse Storefront
          </Link>
        </div>
      ) : (
        <div className="cust-two-col">
          <div className="cust-cart-list">
            {cart.items.map((item) => {
              const isBusy = updatingProductId === item.productId;
              const stock = Number(item.availableStock ?? 0);
              const overStock = item.quantity > stock;

              return (
                <article key={item.productId} className="cust-cart-item">
                  <div>
                    <Link
                      to={`/customer/products/${item.productId}`}
                      style={{
                        fontFamily: "var(--font-serif)",
                        fontSize: "19px",
                        color: "var(--ink)",
                        textDecoration: "none",
                        display: "block",
                      }}
                    >
                      {item.productName}
                    </Link>
                    <p style={{ fontSize: "13px", color: "var(--muted)", marginTop: "4px" }}>
                      SKU: {item.sku} &middot; Unit price: {formatCurrency(item.unitPrice)}
                    </p>
                    <p
                      style={{
                        fontSize: "12px",
                        marginTop: "6px",
                        color: overStock ? "#a62b20" : "var(--muted)",
                        fontWeight: overStock ? 600 : 400,
                      }}
                    >
                      {stock <= 0
                        ? "Currently out of stock"
                        : overStock
                        ? `Only ${stock} available in stock`
                        : `${stock} available in stock`}
                    </p>
                  </div>

                  <div className="cust-qty-stepper" aria-label={`Quantity for ${item.productName}`}>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleQuantityChange(item, item.quantity - 1)}
                      aria-label="Decrease quantity"
                    >
                      −
                    </button>
                    <span>{item.quantity}</span>
                    <button
                      type="button"
                      disabled={isBusy || item.quantity >= stock}
                      onClick={() => handleQuantityChange(item, item.quantity + 1)}
                      aria-label="Increase quantity"
                    >
                      +
                    </button>
                  </div>

                  <div style={{ textAlign: "right", minWidth: "100px" }}>
                    <div style={{ fontSize: "12px", color: "var(--muted)" }}>Line Total</div>
                    <strong style={{ fontSize: "16px" }}>
                      {formatCurrency(item.lineTotal)}
                    </strong>
                  </div>

                  <button
                    type="button"
                    className="cust-btn cust-btn-danger-ghost"
                    disabled={isBusy}
                    onClick={() => removeItem(item.productId)}
                  >
                    {isBusy ? "..." : "Remove"}
                  </button>
                </article>
              );
            })}
          </div>

          <aside className="cust-card">
            <h2 style={{ fontSize: "22px", marginBottom: "16px" }}>Order Summary</h2>

            <div className="cust-summary-row">
              <span style={{ color: "var(--muted)" }}>Items</span>
              <span>{cart.totalItems}</span>
            </div>
            <div className="cust-summary-row">
              <span style={{ color: "var(--muted)" }}>Subtotal</span>
              <span>{formatCurrency(cart.subtotal)}</span>
            </div>
            <div className="cust-summary-row">
              <span style={{ color: "var(--muted)" }}>Payment Method</span>
              <span>Razorpay Online</span>
            </div>
            <div className="cust-summary-row total">
              <span>Total</span>
              <span>{formatCurrency(cart.subtotal)}</span>
            </div>

            <button
              type="button"
              className="cust-btn cust-btn-accent"
              style={{ width: "100%", marginTop: "18px" }}
              disabled={hasStockIssue || updatingProductId !== null}
              onClick={() => navigate("/customer/checkout")}
            >
              Proceed to Checkout
            </button>
          </aside>
        </div>
      )}
    </div>
  );
}
