
import { useEffect, useMemo, useState } from "react";
import { saleApi, userApi } from "../services/api";
import "../styles/admin-page.css";

const emptyForm = {
  sale_date: "",
  total_amount: "",
  user: "",
};

export default function Sales() {
  const [sales, setSales] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  // Search and filter states
  const [searchTerm, setSearchTerm] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [userFilter, setUserFilter] = useState("");
  const [sortBy, setSortBy] = useState("date-newest");

  useEffect(() => {
    loadAll();
  }, []);

  async function loadAll() {
    setLoading(true);
    setError(null);

    try {
      const [salesData, usersData] = await Promise.all([
        saleApi.getAll(),
        userApi.getAll(),
      ]);

      setSales(salesData);
      setUsers(usersData);
    } catch (err) {
      setError("Failed to load sales. Is the backend running?");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  function openAddForm() {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(true);
  }

  function openEditForm(sale) {
    setForm({
      sale_date: sale.sale_date ?? "",
      total_amount: sale.total_amount ?? "",
      user: sale.user?.user_id ?? "",
    });

    setEditingId(sale.sale_id);
    setShowForm(true);
  }

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();

    if (!form.user) {
      alert("Please select a user");
      return;
    }

    setSaving(true);
    setError(null);

    const payload = {
      total_amount: Number(form.total_amount),
      user: {
        user_id: Number(form.user),
      },
    };

    try {
      if (editingId) {
        await saleApi.update(editingId, payload);
      } else {
        await saleApi.create(payload);
      }

      setShowForm(false);
      await loadAll();
    } catch (err) {
      setError("Failed to save sale.");
      console.error(err);
    } finally {
      setSaving(false);
    }
  }

  // Search, filtering and sorting
  const filteredSales = useMemo(() => {
    return sales
      .filter((sale) => {
        const saleId = String(sale.sale_id ?? "");
        const sellerName = sale.user?.name?.toLowerCase() ?? "";
        const search = searchTerm.toLowerCase();

        const matchesSearch =
          saleId.includes(search) || sellerName.includes(search);

        const saleDate = sale.sale_date
          ? String(sale.sale_date).slice(0, 10)
          : "";

        const matchesStartDate =
          !startDate || (saleDate && saleDate >= startDate);

        const matchesEndDate =
          !endDate || (saleDate && saleDate <= endDate);

        const matchesUser =
          !userFilter ||
          String(sale.user?.user_id) === userFilter;

        return (
          matchesSearch &&
          matchesStartDate &&
          matchesEndDate &&
          matchesUser
        );
      })
      .sort((a, b) => {
        switch (sortBy) {
          case "date-oldest":
            return new Date(a.sale_date) - new Date(b.sale_date);

          case "amount-low":
            return Number(a.total_amount) - Number(b.total_amount);

          case "amount-high":
            return Number(b.total_amount) - Number(a.total_amount);

          case "date-newest":
          default:
            return new Date(b.sale_date) - new Date(a.sale_date);
        }
      });
  }, [sales, searchTerm, startDate, endDate, userFilter, sortBy]);

  const totalRevenue = sales.reduce(
    (sum, sale) => sum + Number(sale.total_amount || 0),
    0
  );

  const filteredRevenue = filteredSales.reduce(
    (sum, sale) => sum + Number(sale.total_amount || 0),
    0
  );

  function clearFilters() {
    setSearchTerm("");
    setStartDate("");
    setEndDate("");
    setUserFilter("");
    setSortBy("date-newest");
  }

  return (
    <div className="admin-page">
      <div className="page-header">
        <div>
          <p className="eyebrow">Revenue · {sales.length} sales</p>
          <h1>
            Sales <em>Ledger</em>
          </h1>
        </div>

        <button className="add-btn" onClick={openAddForm}>
          New Sale
        </button>
      </div>

      {error && <div className="error-banner">{error}</div>}

      {!loading && (
        <>
          {/* Sales summary */}
          <div className="sales-summary">
            <div className="sales-summary-card">
              <span>Total Sales</span>
              <h2>{sales.length}</h2>
            </div>

            <div className="sales-summary-card">
              <span>Total Revenue</span>
              <h2>₹{totalRevenue.toFixed(2)}</h2>
            </div>

            <div className="sales-summary-card">
              <span>Filtered Sales</span>
              <h2>{filteredSales.length}</h2>
            </div>

            <div className="sales-summary-card">
              <span>Filtered Revenue</span>
              <h2>₹{filteredRevenue.toFixed(2)}</h2>
            </div>
          </div>

          {/* Search and filters */}
          <div className="sales-controls">
            <input
              type="text"
              placeholder="Search by Sale ID or seller..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />

            <select
              value={userFilter}
              onChange={(e) => setUserFilter(e.target.value)}
            >
              <option value="">All Sellers</option>
              {users.map((u) => (
                <option key={u.user_id} value={u.user_id}>
                  {u.name}
                </option>
              ))}
            </select>

            <input
              type="date"
              aria-label="Start date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />

            <input
              type="date"
              aria-label="End date"
              value={endDate}
              min={startDate || undefined}
              onChange={(e) => setEndDate(e.target.value)}
            />

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="date-newest">Date: Newest First</option>
              <option value="date-oldest">Date: Oldest First</option>
              <option value="amount-high">Amount: High to Low</option>
              <option value="amount-low">Amount: Low to High</option>
            </select>

            <button
              type="button"
              className="clear-filters-btn"
              onClick={clearFilters}
            >
              Clear Filters
            </button>
          </div>
        </>
      )}

      {loading ? (
        <p>Loading sales...</p>
      ) : (
        <table className="data-table">
          <thead>
            <tr>
              <th>Sale ID</th>
              <th>Date</th>
              <th>Sold By</th>
              <th>Total Amount</th>
              <th></th>
            </tr>
          </thead>

          <tbody>
            {filteredSales.length === 0 ? (
              <tr className="empty-row">
                <td colSpan={5}>
                  No matching sales found.
                </td>
              </tr>
            ) : (
              filteredSales.map((sale) => (
                <tr key={sale.sale_id}>
                  <td>#{sale.sale_id}</td>
                  <td className="row-title">
                    {sale.sale_date
                      ? String(sale.sale_date).slice(0, 10)
                      : "—"}
                  </td>
                  <td>{sale.user?.name ?? "—"}</td>
                  <td>₹{Number(sale.total_amount || 0).toFixed(2)}</td>
                  <td>
                    <button
                      className="edit-link"
                      onClick={() => openEditForm(sale)}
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
        <div
          className="modal-overlay"
          onClick={() => setShowForm(false)}
        >
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>{editingId ? "Edit sale" : "New sale"}</h2>

            <form onSubmit={handleSubmit}>
              <label className="full">
                Sale date
                <input
                  type="date"
                  name="sale_date"
                  value={form.sale_date}
                  onChange={handleChange}
                  required
                />
              </label>

              <label className="full">
                Sold by
                <select
                  name="user"
                  value={form.user}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select user</option>
                  {users.map((u) => (
                    <option key={u.user_id} value={u.user_id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="full">
                Total amount
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  name="total_amount"
                  value={form.total_amount}
                  onChange={handleChange}
                  required
                />
              </label>

              <div className="modal-actions">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                >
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
