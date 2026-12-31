import { useState } from "react";
import { NavLink, Outlet, useNavigate, Link } from "react-router-dom";
import { CartProvider } from "../../context/CartContext";
import { useCart } from "../../context/useCart";
import { getStoredUser } from "../../utils/auth";
import "../../styles/customer.css";

function CustomerShell() {
  const navigate = useNavigate();
  const { cart } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);

  const user = getStoredUser() || {};

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login", { replace: true });
  };

  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="cust-shell">
      <header className="cust-header">
        <div className="cust-header-inner">
          <Link to="/customer" className="cust-brand" onClick={closeMenu}>
            <span className="cust-brand-mark">N</span>
            <div className="cust-brand-text">
              <span className="cust-brand-name">NextStock</span>
              <span className="cust-brand-tag">Customer Storefront</span>
            </div>
          </Link>

          <button
            type="button"
            className="cust-menu-toggle"
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <span />
            <span />
            <span />
          </button>

          <nav className={`cust-nav ${menuOpen ? "is-open" : ""}`}>
            <NavLink
              to="/customer"
              end
              className={({ isActive }) =>
                isActive ? "cust-nav-link active" : "cust-nav-link"
              }
              onClick={closeMenu}
            >
              Store
            </NavLink>
            <NavLink
              to="/customer/orders"
              className={({ isActive }) =>
                isActive ? "cust-nav-link active" : "cust-nav-link"
              }
              onClick={closeMenu}
            >
              My Orders
            </NavLink>
            <NavLink
              to="/customer/profile"
              className={({ isActive }) =>
                isActive ? "cust-nav-link active" : "cust-nav-link"
              }
              onClick={closeMenu}
            >
              Profile
            </NavLink>
            <NavLink
              to="/customer/cart"
              className={({ isActive }) =>
                isActive ? "cust-cart-pill active" : "cust-cart-pill"
              }
              onClick={closeMenu}
            >
              <span>Cart</span>
              <span className="cust-cart-count">{cart.totalItems || 0}</span>
            </NavLink>

            <div className="cust-user-group">
              <div className="cust-user-chip" title={user.email || ""}>
                <span className="cust-avatar">
                  {(user.name || "C").charAt(0).toUpperCase()}
                </span>
                <span className="cust-user-name">{user.name || "Customer"}</span>
              </div>
              <button
                type="button"
                className="cust-logout-btn"
                onClick={handleLogout}
              >
                Logout
              </button>
            </div>
          </nav>
        </div>
      </header>

      <main className="cust-main">
        <div className="cust-container">
          <Outlet />
        </div>
      </main>

      <footer className="cust-footer">
        <div className="cust-footer-inner">
          <div>
            <p className="cust-footer-brand">NextStock Store</p>
            <p className="cust-footer-note">
              Real-time inventory backed storefront. Prices in INR.
            </p>
          </div>
          <div className="cust-footer-links">
            <Link to="/customer">Browse Products</Link>
            <Link to="/customer/cart">Shopping Cart</Link>
            <Link to="/customer/orders">My Orders</Link>
            <Link to="/customer/profile">My Profile</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function CustomerLayout() {
  return (
    <CartProvider>
      <CustomerShell />
    </CartProvider>
  );
}
