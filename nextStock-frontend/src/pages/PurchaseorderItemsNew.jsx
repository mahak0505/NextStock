
import { useEffect, useMemo, useState } from "react";
import {
  purchaseOrderItemApi,
  purchaseOrderApi,
  productApi,
} from "../services/api";
import "../styles/admin-page.css";

const emptyForm = {
  purchaseOrder: "",
  product: "",
  quantity: "",
  cost_price: "",
};

export default function PurchaseOrderItems() {
  const [items, setItems] = useState([]);
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState("");
  const [orderFilter, setOrderFilter] = useState("");
  const [productFilter, setProductFilter] = useState("");
  const [sortBy, setSortBy] = useState("newest");

  useEffect(() => {
    loadAll();
  }, []);

  async function loadAll() {
    setLoading(true);
    setError(null);
    try {
      const [itemsData, ordersData, productsData] = await Promise.all([
        purchaseOrderItemApi.getAll(),
        purchaseOrderApi.getAll(),
        productApi.getAll(),
      ]);
      setItems(itemsData);
      setOrders(ordersData);
      setProducts(productsData);
    } catch (err) {
      setError("Failed to load purchase order items.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const filteredItems = useMemo(() => {
    let result = [...items];

    if (search.trim()) {
      const term = search.toLowerCase();
      result = result.filter((item) =>
        String(item.purchaseOrder?.purchase_order_id ?? "").includes(term) ||
        (item.product?.product_name ?? "").toLowerCase().includes(term)
      );
    }

    if (orderFilter) {
      result = result.filter(
        (item) =>
          String(item.purchaseOrder?.purchase_order_id) === orderFilter
      );
    }

    if (productFilter) {
      result = result.filter(
        (item) => String(item.product?.product_id) === productFilter
      );
    }

    result.sort((a, b) => {
      const totalA = (a.quantity || 0) * (a.cost_price || 0);
      const totalB = (b.quantity || 0) * (b.cost_price || 0);

      switch (sortBy) {
        case "quantity-high":
          return b.quantity - a.quantity;
        case "quantity-low":
          return a.quantity - b.quantity;
        case "price-high":
          return totalB - totalA;
        case "price-low":
          return totalA - totalB;
        case "cost-high":
          return b.cost_price - a.cost_price;
        case "cost-low":
          return a.cost_price - b.cost_price;
        default:
          return b.purchase_order_item_id - a.purchase_order_item_id;
      }
    });

    return result;
  }, [items, search, orderFilter, productFilter, sortBy]);

  const totalQuantity = filteredItems.reduce(
    (sum, item) => sum + (Number(item.quantity) || 0), 0
  );

  const totalValue = filteredItems.reduce(
    (sum, item) =>
      sum + (Number(item.quantity) || 0) * (Number(item.cost_price) || 0),
    0
  );

  function clearFilters() {
    setSearch("");
    setOrderFilter("");
    setProductFilter("");
    setSortBy("newest");
  }

  function openAddForm() {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(true);
  }

  function openEditForm(item) {
    setForm({
      purchaseOrder: item.purchaseOrder?.purchase_order_id ?? "",
      product: item.product?.product_id ?? "",
      quantity: item.quantity ?? "",
      cost_price: item.cost_price ?? "",
    });
    setEditingId(item.purchase_order_item_id);
    setShowForm(true);
  }

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const payload = {
      purchaseOrder: form.purchaseOrder
        ? { purchase_order_id: Number(form.purchaseOrder) }
        : null,
      product: form.product
        ? { product_id: Number(form.product) }
        : null,
      quantity: parseInt(form.quantity, 10) || 0,
      cost_price: parseFloat(form.cost_price) || 0,
    };

    try {
      if (editingId) {
        await purchaseOrderItemApi.update(editingId, payload);
      } else {
        await purchaseOrderItemApi.create(payload);
      }
      setShowForm(false);
      await loadAll();
    } catch (err) {
      setError("Failed to save item.");
      console.error(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="admin-page">
      <div className="page-header">
        <div>
          <p className="eyebrow">Line items · {items.length} entries</p>
          <h1>Order <em>Items</em></h1>
        </div>
        <button className="add-btn" onClick={openAddForm}>
          Add Item
        </button>
      </div>

      {error && <div className="error-banner">{error}</div>}

      {!loading && (
        <div className="sales-summary">
          <div className="sales-summary-card">
            <span>Total Items</span>
            <strong>{filteredItems.length}</strong>
          </div>
          <div className="sales-summary-card">
            <span>Total Quantity</span>
            <strong>{totalQuantity}</strong>
          </div>
          <div className="sales-summary-card">
            <span>Total Purchase Value</span>
            <strong>₹{totalValue.toFixed(2)}</strong>
          </div>
        </div>
      )}

      <div className="sales-controls">
        <input
          type="text"
          placeholder="Search order ID or product..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          value={orderFilter}
          onChange={(e) => setOrderFilter(e.target.value)}
        >
          <option value="">All Orders</option>
          {orders.map((o) => (
            <option key={o.purchase_order_id} value={o.purchase_order_id}>
              Order #{o.purchase_order_id}
            </option>
          ))}
        </select>

        <select
          value={productFilter}
          onChange={(e) => setProductFilter(e.target.value)}
        >
          <option value="">All Products</option>
          {products.map((p) => (
            <option key={p.product_id} value={p.product_id}>
              {p.product_name}
            </option>
          ))}
        </select>

        <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
          <option value="newest">Newest First</option>
          <option value="quantity-high">Quantity: High to Low</option>
          <option value="quantity-low">Quantity: Low to High</option>
          <option value="price-high">Line Total: High to Low</option>
          <option value="price-low">Line Total: Low to High</option>
          <option value="cost-high">Cost Price: High to Low</option>
          <option value="cost-low">Cost Price: Low to High</option>
        </select>

        <button className="clear-filters-btn" onClick={clearFilters}>
          Clear Filters
        </button>
      </div>

      {loading ? (
        <p>Loading items...</p>
      ) : (
        <table className="data-table">
          <thead>
            <tr>
              <th>Purchase Order</th>
              <th>Product</th>
              <th>Quantity</th>
              <th>Cost Price</th>
              <th>Line Total</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filteredItems.length === 0 ? (
              <tr className="empty-row">
                <td colSpan={6}>No matching order items found.</td>
              </tr>
            ) : (
              filteredItems.map((item) => (
                <tr key={item.purchase_order_item_id}>
                  <td className="row-title">
                    #{item.purchaseOrder?.purchase_order_id ?? "—"}
                  </td>
                  <td>{item.product?.product_name ?? "—"}</td>
                  <td>{item.quantity}</td>
                  <td>₹{Number(item.cost_price || 0).toFixed(2)}</td>
                  <td>
                    ₹{(
                      (Number(item.quantity) || 0) *
                      (Number(item.cost_price) || 0)
                    ).toFixed(2)}
                  </td>
                  <td>
                    <button
                      className="edit-link"
                      onClick={() => openEditForm(item)}
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      )}

      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>{editingId ? "Edit item" : "Add item to order"}</h2>
            <form onSubmit={handleSubmit}>
              <label className="full">
                Purchase order
                <select
                  name="purchaseOrder"
                  value={form.purchaseOrder}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select order</option>
                  {orders.map((o) => (
                    <option
                      key={o.purchase_order_id}
                      value={o.purchase_order_id}
                    >
                      #{o.purchase_order_id} — {o.supplier?.supplier_name ?? "—"}
                    </option>
                  ))}
                </select>
              </label>

              <label className="full">
                Product
                <select
                  name="product"
                  value={form.product}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select product</option>
                  {products.map((p) => (
                    <option key={p.product_id} value={p.product_id}>
                      {p.product_name}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Quantity
                <input
                  type="number"
                  min="1"
                  name="quantity"
                  value={form.quantity}
                  onChange={handleChange}
                  required
                />
              </label>

              <label>
                Cost price
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  name="cost_price"
                  value={form.cost_price}
                  onChange={handleChange}
                  required
                />
              </label>

              <div className="modal-actions">
                <button type="button" onClick={() => setShowForm(false)}>
                  Cancel
                </button>
                <button type="submit" disabled={saving}>
                  {saving ? "Saving..." : "Save"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
