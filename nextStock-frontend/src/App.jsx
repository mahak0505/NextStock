import Register from "./pages/Register.jsx";
import CustomerDashboard from "./pages/customer/CustomerDashboard.jsx";
import ProductDetails from "./pages/customer/ProductDetails.jsx";
import Cart from "./pages/customer/Cart.jsx";
import Checkout from "./pages/checkout/Checkout.jsx";
import Orders from "./pages/customer/Orders.jsx";
import OrderDetails from "./pages/customer/OrderDetails.jsx";
import Profile from "./pages/customer/Profile.jsx";
import CustomerLayout from "./components/customer/CustomerLayout.jsx";
import ProtectedRoute from "./routes/ProtectedRoute.jsx";
import { getDefaultRouteForRole, getStoredUser } from "./utils/auth.js";
import { Routes, Route, Navigate, Outlet } from "react-router-dom";
import "./App.css";
import AIAssistant from "./components/AIAssistant.jsx";
import Sidebar from "./components/SidebarNew.jsx";
import Navbar from "./components/NavbarNew.jsx";
import Footer from "./components/Footer.jsx";

import Login from "./pages/Login.jsx";

import Categories from "./pages/Categories.jsx";
import PurchaseOrderItems from "./pages/PurchaseorderItemsNew.jsx";
import SaleItems from "./pages/SaleItems.jsx";

import Dashboard from "./pages/Dashboard.jsx";
import Products from "./pages/Products.jsx";
import Inventory from "./pages/Inventory.jsx";
import Suppliers from "./pages/Suppliers.jsx";
import Purchases from "./pages/PurchasesNew.jsx";
import Sales from "./pages/Sales.jsx";
import Notifications from "./pages/Notifications.jsx";
import Analytics from "./pages/Analytics.jsx";

function RoleFallbackRedirect() {
  const token = localStorage.getItem("token");
  const user = getStoredUser();

  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }

  return <Navigate to={getDefaultRouteForRole(user.role)} replace />;
}

// Main application layout
function MainLayout() {
  return (
    <div className="app">
      <div className="app-sidebar">
        <Sidebar />
      </div>

      <div className="app-main">
        <div className="app-navbar">
          <Navbar />
        </div>

        <div className="app-content">
          <Outlet />
          <Footer />
        </div>
        <AIAssistant />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      {/* Public route */}
      <Route path="/login" element={<Login />} />
       <Route path="/register" element={<Register />} />

      {/* Protected routes */}
      {/* Admin and Inventory Manager routes */}
<Route element={
  <ProtectedRoute allowedRoles={["ADMIN", "INVENTORY_MANAGER"]} />
}>
  <Route element={<MainLayout />}>
    <Route path="/" element={<Dashboard />} />
    <Route path="/analytics" element={<Analytics />} />
    <Route path="/products" element={<Products />} />
    <Route path="/inventory" element={<Inventory />} />
    <Route path="/suppliers" element={<Suppliers />} />
    <Route path="/purchases" element={<Purchases />} />
    <Route path="/sales" element={<Sales />} />
    <Route path="/notifications" element={<Notifications />} />
    <Route path="/categories" element={<Categories />} />
    <Route path="/purchase-order-items" element={<PurchaseOrderItems />} />
    <Route path="/sale-items" element={<SaleItems />} />
  </Route>
</Route>

{/* Customer routes */}
<Route element={
  <ProtectedRoute allowedRoles={["CUSTOMER"]} />
}>
  <Route path="/customer" element={<CustomerLayout />}>
    <Route index element={<CustomerDashboard />} />
    <Route path="products/:productId" element={<ProductDetails />} />
    <Route path="cart" element={<Cart />} />
    <Route path="checkout" element={<Checkout />} />
    <Route path="orders" element={<Orders />} />
    <Route path="orders/:orderId" element={<OrderDetails />} />
    <Route path="profile" element={<Profile />} />
  </Route>
</Route>

      {/* Unknown routes */}
      <Route path="*" element={<RoleFallbackRedirect />} />
    </Routes>
  );
}
