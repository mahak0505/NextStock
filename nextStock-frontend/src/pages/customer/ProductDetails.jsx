import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { storeApi, getApiErrorMessage } from "../../services/storeService";
import { useCart } from "../../context/useCart";
import { formatCurrency, getStockBadge } from "../../utils/formatters";

export default function ProductDetails() {
  const { productId } = useParams();
  const navigate = useNavigate();
  const { cart, addToCart, updatingProductId } = useCart();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    let active = true;

    async function loadProduct() {
      setLoading(true);
      setError("");
      setFeedback(null);
      setQuantity(1);
      try {
        const data = await storeApi.getProducts();
        if (active) {
          setProducts(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        if (active) {
          setError(getApiErrorMessage(err, "Unable to load product details."));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadProduct();
    return () => {
      active = false;
    };
  }, [productId]);

  const numericProductId = Number(productId);

  const product = useMemo(
    () => products.find((p) => Number(p.productId) === numericProductId) || null,
    [products, numericProductId]
  );

  const relatedProducts = useMemo(() => {
    if (!product) return [];
    return products
      .filter(
        (p) =>
          p.productId !== product.productId &&
          p.categoryName &&
          p.categoryName === product.categoryName
      )
      .slice(0, 4);
  }, [products, product]);

  const inCartQty = useMemo(() => {
    const match = cart.items.find((item) => item.productId === numericProductId);
    return match ? match.quantity : 0;
  }, [cart.items, numericProductId]);

  const availableStock = Number(product?.availableStock ?? 0);
  const remainingAddable = Math.max(0, availableStock - inCartQty);
  const selectedQty =
    remainingAddable > 0 ? Math.min(Math.max(1, quantity), remainingAddable) : 1;

  const handleAdd = async (goToCheckout = false) => {
    if (!product) return;
    setFeedback(null);
    const result = await addToCart(product.productId, selectedQty);
    if (result.ok) {
      if (goToCheckout) {
        navigate("/customer/checkout");
        return;
      }
      setFeedback({
        type: "success",
        message: `Added ${selectedQty} × "${product.productName}" to your cart.`,
      });
      setQuantity(1);
    } else {
      setFeedback({ type: "error", message: result.message });
    }
  };

  if (loading) {
    return (
      <div className="cust-loading-box">
        <div className="cust-spinner" aria-hidden="true" />
        <h3>Loading product details...</h3>
        <p style={{ color: "var(--muted)", fontSize: "14px" }}>
          Fetching product specifications and real-time stock.
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <Link to="/customer" className="cust-breadcrumb">
          &larr; Back to Store
        </Link>
        <div className="cust-alert cust-alert-error">{error}</div>
      </div>
    );
  }

  if (!product) {
    return (
      <div>
        <Link to="/customer" className="cust-breadcrumb">
          &larr; Back to Store
        </Link>
        <div className="cust-empty">
          <h2>Product not found</h2>
          <p>This product is unavailable or may have been removed from the storefront.</p>
          <Link to="/customer" className="cust-btn cust-btn-primary">
            Return to Store
          </Link>
        </div>
      </div>
    );
  }

  const stockBadge = getStockBadge(availableStock);
  const isBusy = updatingProductId === product.productId;
  const cannotAdd = availableStock <= 0 || remainingAddable <= 0;

  return (
    <div>
      <Link to="/customer" className="cust-breadcrumb">
        &larr; Back to Store
      </Link>

      {feedback && (
        <div
          className={`cust-alert ${
            feedback.type === "success" ? "cust-alert-success" : "cust-alert-error"
          }`}
        >
          <span>{feedback.message}</span>
          {feedback.type === "success" && (
            <Link to="/customer/cart" className="cust-btn cust-btn-primary">
              Go to Cart ({cart.totalItems})
            </Link>
          )}
        </div>
      )}

      <div className="cust-detail-grid">
        <div className="cust-detail-visual">
          <span className="cust-detail-monogram">
            {(product.productName || "P").charAt(0).toUpperCase()}
          </span>
          <span className="cust-badge cust-badge-neutral">SKU: {product.sku}</span>
        </div>

        <div className="cust-card">
          <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "10px" }}>
            <span className="cust-product-cat">{product.categoryName || "General"}</span>
            <span className={`cust-badge cust-badge-${stockBadge.tone}`}>
              {stockBadge.label}
            </span>
          </div>

          <h1 style={{ fontSize: "clamp(26px, 3vw, 34px)", marginBottom: "12px" }}>
            {product.productName}
          </h1>

          <p style={{ fontSize: "28px", fontWeight: 600, marginBottom: "18px" }}>
            {formatCurrency(product.sellingPrice)}
          </p>

          <div
            style={{
              padding: "14px 16px",
              borderRadius: "10px",
              background: "#faf6f0",
              border: "1px solid var(--hairline)",
              marginBottom: "22px",
              fontSize: "14px",
              display: "grid",
              gap: "8px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "var(--muted)" }}>SKU</span>
              <strong>{product.sku}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "var(--muted)" }}>Category</span>
              <strong>{product.categoryName || "General"}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "var(--muted)" }}>Available Stock</span>
              <strong>{availableStock} units</strong>
            </div>
            {inCartQty > 0 && (
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "var(--muted)" }}>In Your Cart</span>
                <strong>{inCartQty} units</strong>
              </div>
            )}
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "center" }}>
            <div className="cust-qty-stepper" aria-label="Select quantity">
              <button
                type="button"
                disabled={cannotAdd || selectedQty <= 1 || isBusy}
                onClick={() => setQuantity(Math.max(1, selectedQty - 1))}
                aria-label="Decrease quantity"
              >
                −
              </button>
              <span>{selectedQty}</span>
              <button
                type="button"
                disabled={cannotAdd || selectedQty >= remainingAddable || isBusy}
                onClick={() => setQuantity(Math.min(remainingAddable, selectedQty + 1))}
                aria-label="Increase quantity"
              >
                +
              </button>
            </div>

            <button
              type="button"
              className="cust-btn cust-btn-primary"
              disabled={cannotAdd || isBusy}
              onClick={() => handleAdd(false)}
            >
              {availableStock <= 0
                ? "Out of Stock"
                : remainingAddable <= 0
                ? "Max Stock in Cart"
                : isBusy
                ? "Adding..."
                : "Add to Cart"}
            </button>

            <button
              type="button"
              className="cust-btn cust-btn-accent"
              disabled={cannotAdd || isBusy}
              onClick={() => handleAdd(true)}
            >
              Buy Now
            </button>
          </div>

          {inCartQty > 0 && remainingAddable <= 0 && availableStock > 0 && (
            <p style={{ fontSize: "13px", color: "var(--muted)", marginTop: "12px" }}>
              You already have all {availableStock} available units in your cart.{" "}
              <Link to="/customer/cart">Review Cart</Link>
            </p>
          )}
        </div>
      </div>

      {relatedProducts.length > 0 && (
        <section style={{ marginTop: "48px" }}>
          <div className="cust-page-head" style={{ marginBottom: "20px" }}>
            <div>
              <p className="cust-eyebrow">Same Category</p>
              <h2 style={{ fontSize: "24px" }}>More in {product.categoryName}</h2>
            </div>
          </div>

          <div className="cust-product-grid">
            {relatedProducts.map((rel) => {
              const badge = getStockBadge(rel.availableStock);
              return (
                <article key={rel.productId} className="cust-product-card">
                  <div>
                    <div className="cust-product-meta">
                      <span className="cust-product-cat">{rel.categoryName}</span>
                      <span className={`cust-badge cust-badge-${badge.tone}`}>
                        {badge.label}
                      </span>
                    </div>
                    <Link
                      to={`/customer/products/${rel.productId}`}
                      className="cust-product-title"
                    >
                      {rel.productName}
                    </Link>
                    <p className="cust-product-price">
                      {formatCurrency(rel.sellingPrice)}
                    </p>
                  </div>
                  <Link
                    to={`/customer/products/${rel.productId}`}
                    className="cust-btn cust-btn-outline"
                  >
                    View Product
                  </Link>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
