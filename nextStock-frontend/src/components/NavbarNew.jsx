
import { useNavigate } from "react-router-dom";
import "./Navbar.css";

export default function Navbar() {
  const navigate = useNavigate();

  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login", { replace: true });
  };

  return (
    <header className="navbar">
      <p className="navbar-greeting">
        Welcome back, <strong>{user.name || "User"}</strong>
      </p>

      <div className="navbar-user">
        <span className="navbar-avatar">
          {(user.name || "U").charAt(0).toUpperCase()}
        </span>

        <button className="logout-btn" onClick={handleLogout}>
          Logout
        </button>
      </div>
    </header>
  );
}
