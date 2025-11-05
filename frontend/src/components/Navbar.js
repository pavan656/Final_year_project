import { useContext } from "react";
import { Container, Navbar as BootstrapNavbar, Button } from "react-bootstrap";
import { AuthContext } from "../context/AuthContext";

export default function Navbar({ onToggleSidebar }) {
  const { user } = useContext(AuthContext);

  return (
    <BootstrapNavbar sticky="top" className="shadow-sm bg-white">
      <Container fluid className="px-4">
        <Button
          variant="outline-secondary"
          size="sm"
          onClick={onToggleSidebar}
          className="me-3"
        >
          ☰
        </Button>
        <BootstrapNavbar.Brand style={{ fontWeight: "bold" }}>
          🚚 Trip Planner Pro
        </BootstrapNavbar.Brand>
        <BootstrapNavbar.Collapse className="justify-content-end">
          <div className="d-flex align-items-center gap-3">
            <span style={{ fontSize: "14px", color: "#666" }}>
              Hi, {user?.name}
            </span>
            <img
              src={user?.avatar}
              alt="Avatar"
              style={{
                width: "40px",
                height: "40px",
                borderRadius: "50%",
              }}
            />
          </div>
        </BootstrapNavbar.Collapse>
      </Container>
    </BootstrapNavbar>
  );
}
