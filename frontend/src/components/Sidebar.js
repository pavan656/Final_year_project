import { useNavigate, useLocation } from "react-router-dom";
import { Nav } from "react-bootstrap";

export default function Sidebar({ open }) {
  const navigate = useNavigate();
  const location = useLocation();

  const navItems = [
    { icon: "🏠", label: "Dashboard", path: "/dashboard" },
    { icon: "🗺️", label: "Create Route", path: "/map" },
    { icon: "📚", label: "Route History", path: "/routes" },
    { icon: "📊", label: "Analytics", path: "/analytics" },
    { icon: "👤", label: "Profile", path: "/profile" },
  ];

  return (
    <div
      style={{
        position: "fixed",
        left: 0,
        top: 0,
        height: "100vh",
        width: open ? "250px" : "0",
        background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
        color: "white",
        overflow: "hidden",
        transition: "width 0.3s",
        zIndex: 1000,
        paddingTop: "20px",
      }}
    >
      <Nav className="flex-column gap-3 px-3">
        {navItems.map((item, i) => (
          <Nav.Link
            key={i}
            onClick={() => navigate(item.path)}
            style={{
              color: location.pathname === item.path ? "#ffd700" : "white",
              fontSize: "16px",
              cursor: "pointer",
              fontWeight: location.pathname === item.path ? "bold" : "normal",
              background: location.pathname === item.path ? "rgba(255,255,255,0.2)" : "transparent",
              padding: "10px 15px",
              borderRadius: "8px",
              transition: "all 0.3s",
            }}
            onMouseEnter={(e) => {
              e.target.style.background = "rgba(255,255,255,0.2)";
            }}
            onMouseLeave={(e) => {
              if (location.pathname !== item.path) {
                e.target.style.background = "transparent";
              }
            }}
          >
            {item.icon} {item.label}
          </Nav.Link>
        ))}
      </Nav>
    </div>
  );
}
