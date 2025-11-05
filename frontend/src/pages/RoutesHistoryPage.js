import { useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Container,
  Row,
  Col,
  Card,
  Button,
  Badge,
  ListGroup,
  Table,
  Alert,
} from "react-bootstrap";
import { AuthContext } from "../context/AuthContext";
import Sidebar from "../components/Sidebar";
import HeaderBar from "../components/HeaderBar";

export default function RoutesHistoryPage() {
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [savedRoutes, setSavedRoutes] = useState(
    JSON.parse(localStorage.getItem("tripPlannerRoutes") || "[]")
  );
  const [selectedRoute, setSelectedRoute] = useState(null);

  if (!user) {
    navigate("/");
    return null;
  }

  const handleLoadRoute = (route) => {
    localStorage.setItem("selectedRoute", JSON.stringify(route));
    navigate("/map");
  };

  const handleDeleteRoute = (id) => {
    const updated = savedRoutes.filter((r) => r.id !== id);
    setSavedRoutes(updated);
    localStorage.setItem("tripPlannerRoutes", JSON.stringify(updated));
  };

  const formatDate = (isoString) => {
    if (!isoString) return "N/A";
    try {
      return new Intl.DateTimeFormat("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(isoString));
    } catch {
      return "Invalid Date";
    }
  };

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "#f8f9fa" }}>
      {/* Sidebar */}
      <Sidebar open={sidebarOpen} />

      {/* Main Content */}
      <div
        style={{
          flex: 1,
          marginLeft: sidebarOpen ? "250px" : "0",
          transition: "all 0.3s",
        }}
      >
        {/* Header with Back Button */}
        <HeaderBar
          title="Saved Routes"
          icon="📚"
          onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
          backPath="/dashboard"
        />

        <Container fluid className="py-5 px-4">
          {savedRoutes.length === 0 ? (
            <Alert variant="info" className="text-center">
              <h4>📭 No saved routes yet</h4>
              <p className="mb-3">Start creating routes to save them here!</p>
              <Button onClick={() => navigate("/map")}>
                ➕ Create First Route
              </Button>
            </Alert>
          ) : (
            <>
              {/* Stats */}
              <Row className="mb-5">
                <Col md={4}>
                  <Card className="shadow-sm border-0 text-center">
                    <Card.Body>
                      <h2 style={{ color: "#667eea", fontWeight: "bold" }}>
                        {savedRoutes.length}
                      </h2>
                      <p className="text-muted mb-0">Total Routes</p>
                    </Card.Body>
                  </Card>
                </Col>
                <Col md={4}>
                  <Card className="shadow-sm border-0 text-center">
                    <Card.Body>
                      <h2 style={{ color: "#f093fb", fontWeight: "bold" }}>
                        {savedRoutes
                          .reduce((sum, r) => sum + (r.distance || 0), 0)
                          .toFixed(0)}{" "}
                        km
                      </h2>
                      <p className="text-muted mb-0">Total Distance</p>
                    </Card.Body>
                  </Card>
                </Col>
                <Col md={4}>
                  <Card className="shadow-sm border-0 text-center">
                    <Card.Body>
                      <h2 style={{ color: "#f5576c", fontWeight: "bold" }}>
                        {savedRoutes.reduce(
                          (sum, r) => sum + (r.intermediateStops?.length || 0),
                          0
                        )}
                      </h2>
                      <p className="text-muted mb-0">Total Stops</p>
                    </Card.Body>
                  </Card>
                </Col>
              </Row>

              {/* Routes List */}
              <Card className="shadow-sm border-0">
                <Card.Header className="bg-white border-0 p-4">
                  <h5 style={{ fontWeight: "bold", margin: 0 }}>
                    📍 All Saved Routes
                  </h5>
                </Card.Header>
                <Card.Body className="p-0">
                  <div style={{ overflowX: "auto" }}>
                    <Table striped hover responsive className="mb-0">
                      <thead className="bg-light">
                        <tr>
                          <th style={{ fontSize: "14px" }}>Route Name</th>
                          <th style={{ fontSize: "14px" }}>Distance</th>
                          <th style={{ fontSize: "14px" }}>Stops</th>
                          <th style={{ fontSize: "14px" }}>Created</th>
                          <th style={{ fontSize: "14px" }}>Updated</th>
                          <th style={{ fontSize: "14px", textAlign: "center" }}>
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {savedRoutes.map((route) => (
                          <tr key={route.id}>
                            <td style={{ fontWeight: "600", fontSize: "14px" }}>
                              {route.name}
                            </td>
                            <td>
                              <Badge bg="info" style={{ fontSize: "12px" }}>
                                {route.distance?.toFixed(2)} km
                              </Badge>
                            </td>
                            <td>
                              <Badge bg="primary" style={{ fontSize: "12px" }}>
                                {route.intermediateStops?.length || 0} stops
                              </Badge>
                            </td>
                            <td style={{ fontSize: "13px" }}>
                              {formatDate(route.createdAt)}
                            </td>
                            <td style={{ fontSize: "13px" }}>
                              {route.updatedAt && route.updatedAt !== route.createdAt
                                ? formatDate(route.updatedAt)
                                : "-"}
                            </td>
                            <td
                              style={{
                                textAlign: "center",
                                display: "flex",
                                gap: "8px",
                              }}
                            >
                              <Button
                                size="sm"
                                variant="outline-primary"
                                onClick={() => handleLoadRoute(route)}
                                style={{ fontSize: "12px" }}
                              >
                                ↻ Load
                              </Button>
                              <Button
                                size="sm"
                                variant="outline-danger"
                                onClick={() => handleDeleteRoute(route.id)}
                                style={{ fontSize: "12px" }}
                              >
                                🗑️ Delete
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  </div>
                </Card.Body>
              </Card>

              {/* Back to Dashboard */}
              <div className="mt-4">
                <Button
                  onClick={() => navigate("/dashboard")}
                  variant="outline-primary"
                  size="lg"
                  className="w-100"
                >
                  ← Back to Dashboard
                </Button>
              </div>
            </>
          )}
        </Container>
      </div>
    </div>
  );
}
