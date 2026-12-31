import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { customerService } from "../../services/customerService";
import { getApiErrorMessage } from "../../services/storeService";
import { getStoredUser } from "../../utils/auth";

const INITIAL_PROFILE = {
  fullName: "",
  email: "",
  phone: "",
  address: "",
  city: "",
  state: "",
  postalCode: "",
};

export default function Profile() {
  const navigate = useNavigate();

  const [form, setForm] = useState(INITIAL_PROFILE);
  const [originalEmail, setOriginalEmail] = useState("");
  const [customerId, setCustomerId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      setLoading(true);
      setError("");
      try {
        const data = await customerService.getProfile();
        if (!active || !data) return;
        setCustomerId(data.customerId ?? null);
        setOriginalEmail(data.email || "");
        setForm({
          fullName: data.fullName || "",
          email: data.email || "",
          phone: data.phone || "",
          address: data.address || "",
          city: data.city || "",
          state: data.state || "",
          postalCode: data.postalCode || "",
        });
      } catch (err) {
        if (active) {
          setError(getApiErrorMessage(err, "Unable to load your profile."));
        }
      } finally {
        if (active) {
          setLoading(false);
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const updated = await customerService.updateProfile({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || null,
        address: form.address.trim() || null,
        city: form.city.trim() || null,
        state: form.state.trim() || null,
        postalCode: form.postalCode.trim() || null,
      });

      const emailChanged =
        originalEmail &&
        updated.email &&
        updated.email.toLowerCase() !== originalEmail.toLowerCase();

      const storedUser = getStoredUser();
      if (storedUser) {
        localStorage.setItem(
          "user",
          JSON.stringify({
            ...storedUser,
            name: updated.fullName || storedUser.name,
            email: updated.email || storedUser.email,
          })
        );
      }

      if (emailChanged) {
        // JWT subject is email; require fresh login when email changes.
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login", { replace: true });
        return;
      }

      setForm({
        fullName: updated.fullName || "",
        email: updated.email || "",
        phone: updated.phone || "",
        address: updated.address || "",
        city: updated.city || "",
        state: updated.state || "",
        postalCode: updated.postalCode || "",
      });
      setOriginalEmail(updated.email || "");
      setSuccess("Profile updated successfully.");
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to update profile."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="cust-page-head">
        <div>
          <p className="cust-eyebrow">Account Settings</p>
          <h1>Customer Profile</h1>
        </div>
        {customerId && (
          <span className="cust-badge cust-badge-neutral">Customer #{customerId}</span>
        )}
      </div>

      {error && <div className="cust-alert cust-alert-error">{error}</div>}
      {success && <div className="cust-alert cust-alert-success">{success}</div>}

      {loading ? (
        <div className="cust-loading-box">
          <div className="cust-spinner" aria-hidden="true" />
          <h3>Loading profile...</h3>
          <p style={{ color: "var(--muted)", fontSize: "14px" }}>
            Retrieving your saved contact and delivery information.
          </p>
        </div>
      ) : (
        <div className="cust-two-col">
          <form className="cust-card" onSubmit={handleSubmit}>
            <h2 style={{ fontSize: "22px", marginBottom: "18px" }}>
              Personal &amp; Shipping Details
            </h2>

            <div className="cust-form-grid">
              <div className="cust-field">
                <label htmlFor="fullName">Full Name *</label>
                <input
                  id="fullName"
                  name="fullName"
                  className="cust-input"
                  value={form.fullName}
                  onChange={handleChange}
                  maxLength={100}
                  required
                />
              </div>

              <div className="cust-field">
                <label htmlFor="email">Email Address *</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  className="cust-input"
                  value={form.email}
                  onChange={handleChange}
                  maxLength={100}
                  required
                />
              </div>

              <div className="cust-field">
                <label htmlFor="phone">Phone Number</label>
                <input
                  id="phone"
                  name="phone"
                  className="cust-input"
                  value={form.phone}
                  onChange={handleChange}
                  maxLength={20}
                  placeholder="e.g. 9876543210"
                />
              </div>

              <div className="cust-field">
                <label htmlFor="postalCode">Postal Code</label>
                <input
                  id="postalCode"
                  name="postalCode"
                  className="cust-input"
                  value={form.postalCode}
                  onChange={handleChange}
                  maxLength={20}
                />
              </div>

              <div className="cust-field full">
                <label htmlFor="address">Address</label>
                <input
                  id="address"
                  name="address"
                  className="cust-input"
                  value={form.address}
                  onChange={handleChange}
                  maxLength={255}
                  placeholder="House/Flat no., street, landmark"
                />
              </div>

              <div className="cust-field">
                <label htmlFor="city">City</label>
                <input
                  id="city"
                  name="city"
                  className="cust-input"
                  value={form.city}
                  onChange={handleChange}
                  maxLength={100}
                />
              </div>

              <div className="cust-field">
                <label htmlFor="state">State</label>
                <input
                  id="state"
                  name="state"
                  className="cust-input"
                  value={form.state}
                  onChange={handleChange}
                  maxLength={100}
                />
              </div>
            </div>

            <button
              type="submit"
              className="cust-btn cust-btn-primary"
              style={{ marginTop: "22px" }}
              disabled={saving}
            >
              {saving ? "Saving Changes..." : "Save Profile"}
            </button>
          </form>

          <aside className="cust-card">
            <h2 style={{ fontSize: "20px", marginBottom: "12px" }}>Profile Notes</h2>
            <p style={{ fontSize: "14px", color: "var(--muted)", lineHeight: 1.6 }}>
              Your saved name, phone number, and address automatically pre-fill your
              shipping form at checkout.
            </p>
            <div
              className="cust-alert cust-alert-info"
              style={{ marginTop: "16px", marginBottom: 0 }}
            >
              If you change your email address, you will be asked to sign in again with
              your new email to refresh your security token.
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
