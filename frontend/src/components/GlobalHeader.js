import { useNavigate } from "react-router-dom";
import { Container, Row, Col, Button, Badge } from "react-bootstrap";
import { useState } from "react";
import Sidebar from "./Sidebar";

/**
 * GlobalHeader Component - SINGLE MENU SYSTEM
 * 
 * Features:
 * ✅ ONE menu icon (☰) on LEFT - toggles sidebar
 * ✅ Logo in CENTER - clickable to dashboard
 * ✅ Profile button on RIGHT
 * ✅ NO duplicate menu buttons
 * ✅ Sidebar stays open on map page
 */

export default function GlobalHeader() {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(true);

  return (
    <>
      {/* Fixed Header - Visible on ALL pages */}
      <div
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          height: "70px",
          background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
          zIndex: 1030,
          boxShadow: "0 4px 12px rgba(0, 0, 0, 0.15)",
          display: "flex",
          alignItems: "center",
          padding: "0 20px",
        }}
      >
        <Container fluid className="m-0 p-0">
          <Row className="w-100 m-0">
            {/* LEFT: SINGLE Menu Icon (☰) */}
            <Col className="d-flex align-items-center gap-3">
              {/* Only ONE menu button here */}
              <Button
                variant="outline-light"
                size="sm"
                onClick={() => setSidebarOpen(!sidebarOpen)}
                style={{
                  fontSize: "22px",
                  padding: "5px 12px",
                  border: "2px solid white",
                  color: "white",
                  cursor: "pointer",
                  transition: "all 0.3s",
                  minWidth: "44px",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = "rgba(255,255,255,0.2)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "transparent";
                }}
                title="Toggle menu"
              >
                ☰
              </Button>

              {/* Logo/Title - CENTER */}
              <div
                style={{
                  color: "white",
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  transition: "all 0.3s",
                }}
                onClick={() => navigate("/dashboard")}
                onMouseEnter={(e) => {
                  e.currentTarget.style.opacity = "0.8";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.opacity = "1";
                }}
              >
                <h2 
                  className="mb-0" 
                  style={{ 
                    fontSize: "24px", 
                    fontWeight: "bold",
                    margin: 0,
                  }}
                >
                  🚚 Trip Planner Pro
                </h2>
                <small style={{ opacity: 0.9, fontSize: "12px" }}>
                  Route Optimizer
                </small>
              </div>
            </Col>

            {/* RIGHT: Profile Button ONLY (NO badge with menu) */}
            <Col xs="auto" className="d-flex align-items-center gap-3">
              {/* Premium Badge - INFO ONLY (not clickable) */}
              <Badge 
                bg="info" 
                style={{ 
                  fontSize: "12px",
                  padding: "5px 10px",
                }}
              >
                ✨ Premium
              </Badge>

              {/* Profile Button */}
              <Button
                variant="light"
                size="sm"
                onClick={() => navigate("/profile")}
                style={{
                  fontSize: "14px",
                  fontWeight: "600",
                  padding: "8px 16px",
                  transition: "all 0.3s",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = "#f0f0f0";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "white";
                }}
              >
                👤 Profile
              </Button>
            </Col>
          </Row>
        </Container>
      </div>

      {/* Sidebar - CONTROLLED BY SINGLE MENU ICON */}
      <Sidebar open={sidebarOpen} onToggle={setSidebarOpen} />
    </>
  );
}
