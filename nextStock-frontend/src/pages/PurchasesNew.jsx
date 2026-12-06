
import { useEffect, useMemo, useState } from "react";
import { purchaseOrderApi, supplierApi } from "../services/api";
import "../styles/admin-page.css";

const emptyForm = {
  supplier: "",
  order_date: "",
  expected_date: "",
  status: "PENDING",
  total_amount: "",
};

export default function Purchases() {
  const [orders, setOrders] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [receivingId, setReceivingId] = useState(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [supplierFilter, setSupplierFilter] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [sortBy, setSortBy] = useState("newest");

  useEffect(() => {
    loadAll();
  }, []);

  async function loadAll() {
    setLoading(true);
    setError(null);
    try {
      const [ordersData, suppliersData] = await Promise.all([
        purchaseOrderApi.getAll(),
        supplierApi.getAll(),
      ]);
      setOrders(ordersData);
      setSuppliers(suppliersData);
    } catch (err) {
      setError("Failed to load purchase orders. Is the backend running?");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const filteredOrders = useMemo(() => {
    let result = [...orders];

    if (search.trim()) {
      const term = search.toLowerCase();
      result = result.filter(
        (order) =>
          String(order.purchase_order_id).includes(term) ||
          (order.supplier?.supplier_name ?? "").toLowerCase().includes(term)
      );
    }

    if (statusFilter) {
      result = result.filter((order) => order.status === statusFilter);
    }

    if (supplierFilter) {
      result = result.filter(
        (order) => String(order.supplier?.supplier_id) === supplierFilter
      );
    }

    if (startDate) {
      result = result.filter(
        (order) => order.order_date && order.order_date >= startDate
      );
    }

    if (endDate) {
      result = result.filter(
        (order) => order.order_date && order.order_date <= endDate
      );
    }

    result.sort((a, b) => {
      switch (sortBy) {
        case "oldest":
          return new Date(a.order_date) - new Date(b.order_date);
        case "amount-high":
          return Number(b.total_amount) - Number(a.total_amount);
        case "amount-low":
          return Number(a.total_amount) - Number(b.total_amount);
        default:
          return new Date(b.order_date) - new Date(a.order_date);
      }
    });

    return result;
  }, [
    orders,
    search,
    statusFilter,
    supplierFilter,
    startDate,
    endDate,
    sortBy,
  ]);

  const totalValue = filteredOrders.reduce(
    (sum, order) => sum + (Number(order.total_amount) || 0),
    0
  );

  const pendingCount = filteredOrders.filter(
    (order) => order.status === "PENDING"
  ).length;

  const receivedCount = filteredOrders.filter(
    (order) => order.status === "RECEIVED"
  ).length;

  function clearFilters() {
    setSearch("");
    setStatusFilter("");
    setSupplierFilter("");
    setStartDate("");
    setEndDate("");
    setSortBy("newest");
  }

  function openAddForm() {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(true);
  }

  function openEditForm(order) {
    setForm({
      supplier: order.supplier?.supplier_id ?? "",
      order_date: order.order_date ?? "",
      expected_date: order.expected_date ?? "",
      status: order.status ?? "PENDING",
      total_amount: order.total_amount ?? "",
    });
    setEditingId(order.purchase_order_id);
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
      supplier: form.supplier
        ? { supplier_id: Number(form.supplier) }
        : null,
      order_date: form.order_date || null,
      expected_date: form.expected_date || null,
      status: form.status,
      total_amount: parseFloat(form.total_amount) || 0,
    };

    try {
      if (editingId) {
        await purchaseOrderApi.update(editingId, payload);
      } else {
        await purchaseOrderApi.create(payload);
      }
      setShowForm(false);
      await loadAll();
    } catch (err) {
      setError("Failed to save purchase order.");
      console.error(err);
    } finally {
      setSaving(false);
    }
  }

  async function handleReceive(id) {
    setReceivingId(id);
    setError(null);
    try {
      await purchaseOrderApi.receive(id);
      await loadAll();
    } catch (err) {
      setError("Failed to receive purchase order.");
      console.error(err);
    } finally {
      setReceivingId(null);
    }
  }

  return (
    <div className="admin-page">
      <div className="page-header">
        <div>
          <p className="eyebrow">Restocking · {orders.length} orders</p>
          <h1>Purchase <em>Orders</em></h1>
        </div>
        <button className="add-btn" onClick={openAddForm}>
          New Purchase Order
        </button>
      </div>

      {error && <div className="error-banner">{error}</div>}

      {!loading && (
        <div className="sales-summary">
          <div className="sales-summary-card">
            <span>Total Orders</span>
            <strong>{filteredOrders.length}</strong>
          </div>
          <div className="sales-summary-card">
            <span>Pending Orders</span>
            <strong>{pendingCount}</strong>
          </div>
          <div className="sales-summary-card">
            <span>Received Orders</span>
            <strong>{receivedCount}</strong>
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
          placeholder="Search order ID or supplier..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">All Statuses</option>
          <option value="PENDING">Pending</option>
          <option value="ORDERED">Ordered</option>
          <option value="RECEIVED">Received</option>
          <option value="CANCELLED">Cancelled</option>
        </select>

        <select
          value={supplierFilter}
          onChange={(e) => setSupplierFilter(e.target.value)}
        >
          <option value="">All Suppliers</option>
          {suppliers.map((s) => (
            <option key={s.supplier_id} value={s.supplier_id}>
              {s.supplier_name}
            </option>
          ))}
        </select>

        <input
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          aria-label="Start order date"
        />

        <input
          type="date"
          value={endDate}
          min={startDate || undefined}
          onChange={(e) => setEndDate(e.target.value)}
          aria-label="End order date"
        />

        <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
          <option value="newest">Newest First</option>
          <option value="oldest">Oldest First</option>
          <option value="amount-high">Amount: High to Low</option>
          <option value="amount-low">Amount: Low to High</option>
        </select>

        <button className="clear-filters-btn" onClick={clearFilters}>
          Clear Filters
        </button>
      </div>

      {loading ? (
        <p>Loading purchase orders...</p>
      ) : (
        <table className="data-table">
          <thead>
            <tr>
              <th>Order ID</th>
              <th>Supplier</th>
              <th>Order Date</th>
              <th>Expected</th>
              <th>Status</th>
              <th>Total</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredOrders.length === 0 ? (
              <tr className="empty-row">
                <td colSpan={7}>No matching purchase orders found.</td>
              </tr>
            ) : (
              filteredOrders.map((order) => (
                <tr key={order.purchase_order_id}>
                  <td className="row-title">
                    #{order.purchase_order_id}
                  </td>
                  <td>{order.supplier?.supplier_name ?? "—"}</td>
                  <td>{order.order_date ?? "—"}</td>
                  <td>{order.expected_date ?? "—"}</td>
                  <td>
                    <span className={`stock-badge ${
                      order.status === "RECEIVED"
                        ? "in-stock"
                        : order.status === "CANCELLED"
                        ? "out-of-stock"
                        : "low-stock"
                    }`}>
                      {order.status}
                    </span>
                  </td>
                  <td>₹{Number(order.total_amount || 0).toFixed(2)}</td>
                  <td className="purchase-actions">
                    <button
                      className="edit-link"
                      onClick={() => openEditForm(order)}
                    >
                      Edit
                    </button>
                    {order.status !== "RECEIVED" &&
                      order.status !== "CANCELLED" && (
                        <button
                          className="edit-link"
                          disabled={receivingId === order.purchase_order_id}
                          onClick={() => handleReceive(order.purchase_order_id)}
                        >
                          {receivingId === order.purchase_order_id
                            ? "Receiving..."
                            : "Receive"}
                        </button>
                      )}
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
            <h2>{editingId ? "Edit purchase order" : "New purchase order"}</h2>
            <form onSubmit={handleSubmit}>
              <label className="full">
                Supplier
                <select
                  name="supplier"
                  value={form.supplier}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select supplier</option>
                  {suppliers.map((s) => (
                    <option key={s.supplier_id} value={s.supplier_id}>
                      {s.supplier_name}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Order date
                <input
                  type="date"
                  name="order_date"
                  value={form.order_date}
                  onChange={handleChange}
                  required
                />
              </label>

              <label>
                Expected date
                <input
                  type="date"
                  name="expected_date"
                  value={form.expected_date}
                  onChange={handleChange}
                />
              </label>

              <label>
                Status
                <select name="status" value={form.status} onChange={handleChange}>
                  <option value="PENDING">Pending</option>
                  <option value="ORDERED">Ordered</option>
                  <option value="RECEIVED">Received</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>
              </label>

              <label>
                Total amount
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  name="total_amount"
                  value={form.total_amount}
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
