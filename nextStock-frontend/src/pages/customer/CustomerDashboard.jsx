import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { storeApi, getApiErrorMessage } from "../../services/storeService";
import { useCart } from "../../context/useCart";
import { formatCurrency, getStockBadge } from "../../utils/formatters";

export default function CustomerDashboard() {
  const { cart, addToCart, updatingProductId } = useCart();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState(null);

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [stockFilter, setStockFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("FEATURED");

  useEffect(() => {
    let active = true;

    async function loadProducts() {
      setLoading(true);
      setError("");
      try {
        const data = await storeApi.getProducts();
        if (active) {
          setProducts(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        if (active) {
          setError(getApiErrorMessage(err, "Unable to load store catalog."));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadProducts();
    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(() => {
    const map = new Map();
    for (const product of products) {
      if (product.categoryName) {
        map.set(product.categoryName, product.categoryName);
      }
    }
    return Array.from(map.values()).sort((a, b) => a.localeCompare(b));
  }, [products]);

  const cartQtyByProduct = useMemo(() => {
    const map = new Map();
    for (const item of cart.items) {
      map.set(item.productId, item.quantity);
    }
    return map;
  }, [cart.items]);

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();

    const list = products.filter((p) => {
      if (selectedCategory !== "ALL" && p.categoryName !== selectedCategory) {
        return false;
      }
      if (stockFilter === "IN_STOCK" && Number(p.availableStock ?? 0) <= 0) {
        return false;
      }
      if (query) {
        const nameMatch = (p.productName || "").toLowerCase().includes(query);
        const skuMatch = (p.sku || "").toLowerCase().includes(query);
        const catMatch = (p.categoryName || "").toLowerCase().includes(query);
        return nameMatch || skuMatch || catMatch;
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === "PRICE_ASC") {
      sorted.sort((a, b) => Number(a.sellingPrice ?? 0) - Number(b.sellingPrice ?? 0));
    } else if (sortBy === "PRICE_DESC") {
      sorted.sort((a, b) => Number(b.sellingPrice ?? 0) - Number(a.sellingPrice ?? 0));
    } else if (sortBy === "NAME_ASC") {
      sorted.sort((a, b) => (a.productName || "").localeCompare(b.productName || ""));
    }
    return sorted;
  }, [products, search, selectedCategory, stockFilter, sortBy]);

  const inStockCount = useMemo(
    () => products.filter((p) => Number(p.availableStock ?? 0) > 0).length,
    [products]
  );

  const handleQuickAdd = async (product) => {
    setFeedback(null);
    const result = await addToCart(product.productId, 1);
    if (result.ok) {
      setFeedback({
        type: "success",
        message: `Added "${product.productName}" to your cart.`,
      });
    } else {
      setFeedback({
        type: "error",
        message: result.message,
      });
    }
  };

  const resetFilters = () => {
    setSearch("");
    setSelectedCategory("ALL");
    setStockFilter("ALL");
    setSortBy("FEATURED");
  };

  return (
    <div>
      <section className="cust-hero">
        <div>
          <p className="cust-hero-eyebrow">Curated Inventory Catalog</p>
          <h1>Shop with live stock clarity.</h1>
          <p className="cust-hero-subtitle">
            Every item reflects real-time warehouse availability. Browse by category,
            inspect specifications, and check out securely with Razorpay.
          </p>
        </div>

        <div className="cust-hero-stats">
          <div className="cust-hero-stat">
            <strong>{products.length}</strong>
            <span>Catalog items</span>
          </div>
          <div className="cust-hero-stat">
            <strong>{inStockCount}</strong>
            <span>Ready to ship</span>
          </div>
        </div>
      </section>

      {feedback && (
        <div
          className={`cust-alert ${
            feedback.type === "success" ? "cust-alert-success" : "cust-alert-error"
          }`}
        >
          <span>{feedback.message}</span>
          {feedback.type === "success" && (
            <Link to="/customer/cart" className="cust-btn cust-btn-primary">
              View Cart ({cart.totalItems})
            </Link>
          )}
        </div>
      )}

      {error && <div className="cust-alert cust-alert-error">{error}</div>}

      <div className="cust-toolbar">
        <input
          type="search"
          className="cust-input"
          placeholder="Search products by name, SKU, or category..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search products"
        />

        <select
          className="cust-select"
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          aria-label="Filter by category"
        >
          <option value="ALL">All Categories</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <select
          className="cust-select"
          value={stockFilter}
          onChange={(e) => setStockFilter(e.target.value)}
          aria-label="Filter by stock availability"
        >
          <option value="ALL">All Availability</option>
          <option value="IN_STOCK">In Stock Only</option>
        </select>

        <select
          className="cust-select"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          aria-label="Sort products"
        >
          <option value="FEATURED">Sort: Featured</option>
          <option value="PRICE_ASC">Price: Low to High</option>
          <option value="PRICE_DESC">Price: High to Low</option>
          <option value="NAME_ASC">Name: A to Z</option>
        </select>
      </div>

      {categories.length > 0 && (
        <div className="cust-category-pills" role="tablist" aria-label="Category quick filter">
          <button
            type="button"
            className={`cust-chip ${selectedCategory === "ALL" ? "active" : ""}`}
            onClick={() => setSelectedCategory("ALL")}
          >
            All ({products.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`cust-chip ${selectedCategory === cat ? "active" : ""}`}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="cust-loading-box">
          <div className="cust-spinner" aria-hidden="true" />
          <h3>Loading storefront...</h3>
          <p style={{ color: "var(--muted)", fontSize: "14px" }}>
            Fetching live product catalog and stock levels.
          </p>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="cust-empty">
          <h3>No matching products found</h3>
          <p>Try clearing your search query or switching category filters.</p>
          <button type="button" className="cust-btn cust-btn-outline" onClick={resetFilters}>
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="cust-product-grid">
          {filteredProducts.map((product) => {
            const stock = Number(product.availableStock ?? 0);
            const stockBadge = getStockBadge(stock);
            const inCartQty = cartQtyByProduct.get(product.productId) || 0;
            const atStockLimit = stock <= 0 || inCartQty >= stock;
            const isBusy = updatingProductId === product.productId;

            return (
              <article key={product.productId} className="cust-product-card">
                <div>
                  <Link
                    to={`/customer/products/${product.productId}`}
                    className="cust-product-visual"
                  >
                    <span className="cust-product-sku-tag">{product.sku}</span>
                    <span className="cust-product-monogram">
                      {(product.productName || "P").charAt(0).toUpperCase()}
                    </span>
                  </Link>

                  <div className="cust-product-meta" style={{ marginTop: "14px" }}>
                    <span className="cust-product-cat">
                      {product.categoryName || "General"}
                    </span>
                    <span className={`cust-badge cust-badge-${stockBadge.tone}`}>
                      {stockBadge.label}
                    </span>
                  </div>

                  <Link
                    to={`/customer/products/${product.productId}`}
                    className="cust-product-title"
                  >
                    {product.productName}
                  </Link>

                  <p className="cust-product-price">
                    {formatCurrency(product.sellingPrice)}
                  </p>
                  {inCartQty > 0 && (
                    <p style={{ fontSize: "12px", color: "var(--muted)", marginTop: "4px" }}>
                      {inCartQty} currently in cart
                    </p>
                  )}
                </div>

                <div className="cust-product-actions">
                  <button
                    type="button"
                    className="cust-btn cust-btn-primary"
                    style={{ flex: 1 }}
                    disabled={atStockLimit || isBusy}
                    onClick={() => handleQuickAdd(product)}
                  >
                    {stock <= 0
                      ? "Out of Stock"
                      : inCartQty >= stock
                      ? "Max in Cart"
                      : isBusy
                      ? "Adding..."
                      : "Add to Cart"}
                  </button>

                  <Link
                    to={`/customer/products/${product.productId}`}
                    className="cust-btn cust-btn-outline"
                  >
                    Details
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
