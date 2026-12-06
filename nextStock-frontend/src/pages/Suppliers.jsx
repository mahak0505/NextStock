import { useEffect, useMemo, useState } from "react";
import { supplierApi } from "../services/api";
import "../styles/admin-page.css";

const emptyForm = {
  supplier_name: "",
  email: "",
  phone: "",
  address: "",
};

export default function Suppliers() {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  // Search, filter and sorting
  const [search, setSearch] = useState("");
  const [addressFilter, setAddressFilter] = useState("all");
  const [sortBy, setSortBy] = useState("name-asc");

  useEffect(() => {
    loadSuppliers();
  }, []);

  async function loadSuppliers() {
    setLoading(true);
    setError(null);

    try {
      const data = await supplierApi.getAll();
      setSuppliers(data);
    } catch (err) {
      setError("Failed to load suppliers. Is the backend running?");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const addresses = useMemo(() => {
    return [
      ...new Set(
        suppliers
          .map((s) => s.address?.trim())
          .filter(Boolean)
      ),
    ].sort((a, b) => a.localeCompare(b));
  }, [suppliers]);

  const filteredSuppliers = useMemo(() => {
    let result = [...suppliers];

    // Search
    if (search.trim()) {
      const query = search.toLowerCase();

      result = result.filter((s) =>
        [
          s.supplier_name,
          s.email,
          s.phone,
          s.address,
        ].some((value) =>
          String(value ?? "").toLowerCase().includes(query)
        )
      );
    }

    // Address filter
    if (addressFilter !== "all") {
      result = result.filter(
        (s) => s.address === addressFilter
      );
    }

    // Sorting
    result.sort((a, b) => {
      switch (sortBy) {
        case "name-desc":
          return (b.supplier_name || "").localeCompare(
            a.supplier_name || ""
          );

        case "address-asc":
          return (a.address || "").localeCompare(
            b.address || ""
          );

        case "address-desc":
          return (b.address || "").localeCompare(
            a.address || ""
          );

        default:
          return (a.supplier_name || "").localeCompare(
            b.supplier_name || ""
          );
      }
    });

    return result;
  }, [suppliers, search, addressFilter, sortBy]);

  function clearFilters() {
    setSearch("");
    setAddressFilter("all");
    setSortBy("name-asc");
  }

  function openAddForm() {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(true);
  }

  function openEditForm(supplier) {
    setForm({
      supplier_name: supplier.supplier_name ?? "",
      email: supplier.email ?? "",
      phone: supplier.phone ?? "",
      address: supplier.address ?? "",
    });

    setEditingId(supplier.supplier_id);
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

    try {
      if (editingId) {
        await supplierApi.update(editingId, form);
      } else {
        await supplierApi.create(form);
      }

      setShowForm(false);
      await loadSuppliers();
    } catch (err) {
      setError("Failed to save supplier.");
      console.error(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="admin-page">
      <div className="page-header">
        <div>
          <p className="eyebrow">
            Partners &middot; {suppliers.length} suppliers
          </p>

          <h1>
            Supplier <em>Directory</em>
          </h1>
        </div>

        <button className="add-btn" onClick={openAddForm}>
          Add Supplier
        </button>
      </div>

      {error && <div className="error-banner">{error}</div>}

      {/* Summary cards */}
      <div className="supplier-summary">
        <div className="supplier-summary-card">
          <span>Total Suppliers</span>
          <h2>{suppliers.length}</h2>
        </div>

        <div className="supplier-summary-card">
          <span>Filtered Results</span>
          <h2>{filteredSuppliers.length}</h2>
        </div>

        <div className="supplier-summary-card">
          <span>Locations</span>
          <h2>{addresses.length}</h2>
        </div>
      </div>

      {/* Search and filters */}
      <div className="supplier-controls">
        <input
          type="text"
          placeholder="Search name, email, phone or address..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="supplier-search"
        />

        <select
          value={addressFilter}
          onChange={(e) => setAddressFilter(e.target.value)}
        >
          <option value="all">All Locations</option>

          {addresses.map((address) => (
            <option key={address} value={address}>
              {address}
            </option>
          ))}
        </select>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
        >
          <option value="name-asc">Name: A to Z</option>
          <option value="name-desc">Name: Z to A</option>
          <option value="address-asc">Address: A to Z</option>
          <option value="address-desc">Address: Z to A</option>
        </select>

        <button
          className="clear-filters-btn"
          onClick={clearFilters}
        >
          Clear Filters
        </button>
      </div>

      {/* Suppliers table */}
      {loading ? (
        <p>Loading suppliers...</p>
      ) : (
        <table className="data-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Address</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {filteredSuppliers.length === 0 ? (
              <tr className="empty-row">
                <td colSpan={5}>
                  {suppliers.length === 0
                    ? "No suppliers yet — add your first one."
                    : "No suppliers match your filters."}
                </td>
              </tr>
            ) : (
              filteredSuppliers.map((s) => (
                <tr key={s.supplier_id}>
                  <td className="row-title">
                    {s.supplier_name}
                  </td>

                  <td>{s.email || "—"}</td>
                  <td>{s.phone || "—"}</td>
                  <td>{s.address || "—"}</td>

                  <td>
                    <button
                      className="edit-link"
                      onClick={() => openEditForm(s)}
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

      {/* Add/Edit modal */}
      {showForm && (
        <div
          className="modal-overlay"
          onClick={() => setShowForm(false)}
        >
          <div
            className="modal"
            onClick={(e) => e.stopPropagation()}
          >
            <h2>
              {editingId ? "Edit supplier" : "New supplier"}
            </h2>

            <form onSubmit={handleSubmit}>
              <label className="full">
                Supplier name
                <input
                  name="supplier_name"
                  value={form.supplier_name}
                  onChange={handleChange}
                  required
                />
              </label>

              <label>
                Email
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  required
                />
              </label>

              <label>
                Phone
                <input
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                />
              </label>

              <label className="full">
                Address
                <input
                  name="address"
                  value={form.address}
                  onChange={handleChange}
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
                  {saving ? "Saving..." : "Save supplier"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}