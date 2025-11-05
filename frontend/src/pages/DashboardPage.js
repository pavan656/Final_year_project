import { useContext, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Container, Row, Col, Card, Button, Badge, ListGroup } from "react-bootstrap";
import { AuthContext } from "../context/AuthContext";
import Sidebar from "../components/Sidebar";

export default function DashboardPage() {
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    if (!user) navigate("/", { replace: true });
  }, [user, navigate]);

  if (!user) return null;

  const stats = user.stats || { totalRoutes: 0, totalDistance: 0, totalTime: 0 };
  const recentRoutes = user.routes?.slice(0, 5) || [];

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "#f8f9fa" }}>
      {/* Sidebar - Collapsible */}
      <Sidebar open={sidebarOpen} onToggle={setSidebarOpen} />

      {/* Main Content */}
      <div
        style={{
          flex: 1,
          marginLeft: sidebarOpen ? "250px" : "0",
          transition: "margin 0.3s ease",
        }}
      >
        {/* NO header needed - GlobalHeader from App.js handles it */}

        <Container fluid className="py-5 px-4">
          {/* Welcome Header */}
          <Row className="mb-5">
            <Col lg={8}>
              <div
                style={{
                  background:
                    "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                  color: "white",
                  padding: "40px",
                  borderRadius: "15px",
                }}
              >
                <h1 style={{ fontSize: "36px", fontWeight: "bold" }}>
                  Welcome back, {user.name}! 👋
                </h1>
                <p style={{ fontSize: "16px", opacity: 0.9, marginTop: "10px" }}>
                  Ready to plan your next journey?
                </p>
              </div>
            </Col>
            <Col lg={4} className="d-flex align-items-center">
              <Button
                size="lg"
                className="w-100"
                style={{
                  background:
                    "linear-gradient(135deg, #f093fb 0%, #f5576c 100%)",
                  border: "none",
                  fontWeight: "bold",
                  padding: "15px",
                  fontSize: "16px",
                }}
                onClick={() => navigate("/map")}
              >
                ➕ Create New Route
              </Button>
            </Col>
          </Row>

          {/* Statistics Cards */}
          <Row className="mb-5">
            {[
              {
                title: "Total Routes",
                value: stats.totalRoutes,
                icon: "📍",
                color: "#667eea",
              },
              {
                title: "Total Distance",
                value: `${stats.totalDistance.toFixed(0)} km`,
                icon: "📏",
                color: "#f093fb",
              },
              {
                title: "Routes Saved",
                value: recentRoutes.length,
                icon: "💾",
                color: "#f5576c",
              },
            ].map((stat, i) => (
              <Col md={4} key={i} className="mb-3">
                <Card className="shadow-sm border-0">
                  <Card.Body className="text-center p-4">
                    <div style={{ fontSize: "40px", marginBottom: "10px" }}>
                      {stat.icon}
                    </div>
                    <h6 className="text-muted">{stat.title}</h6>
                    <h2 style={{ color: stat.color, fontWeight: "bold" }}>
                      {stat.value}
                    </h2>
                  </Card.Body>
                </Card>
              </Col>
            ))}
          </Row>

          {/* Quick Actions */}
          <Row className="mb-5">
            <Col>
              <h4 className="mb-4" style={{ fontWeight: "bold" }}>
                Quick Actions
              </h4>
              <Row>
                {[
                  {
                    title: "Create Route",
                    desc: "Plan new trips",
                    icon: "🗺️",
                    action: () => navigate("/map"),
                  },
                  {
                    title: "View History",
                    desc: "See all routes",
                    icon: "📚",
                    action: () => navigate("/routes"),
                  },
                  {
                    title: "Edit Profile",
                    desc: "Update details",
                    icon: "👤",
                    action: () => navigate("/profile"),
                  },
                  {
                    title: "Analytics",
                    desc: "View stats",
                    icon: "📊",
                    action: () => navigate("/analytics"),
                  },
                ].map((action, i) => (
                  <Col md={3} key={i} className="mb-3">
                    <Card
                      className="shadow-sm border-0"
                      style={{ cursor: "pointer", transition: "transform 0.3s" }}
                      onClick={action.action}
                      onMouseEnter={(e) =>
                        (e.currentTarget.style.transform = "translateY(-5px)")
                      }
                      onMouseLeave={(e) =>
                        (e.currentTarget.style.transform = "translateY(0)")
                      }
                    >
                      <Card.Body className="text-center p-4">
                        <div style={{ fontSize: "32px", marginBottom: "10px" }}>
                          {action.icon}
                        </div>
                        <h6 style={{ fontWeight: "bold" }}>{action.title}</h6>
                        <small className="text-muted">{action.desc}</small>
                      </Card.Body>
                    </Card>
                  </Col>
                ))}
              </Row>
            </Col>
          </Row>

          {/* Recent Routes */}
          <Row>
            <Col>
              <Card className="shadow-sm border-0">
                <Card.Header className="bg-white border-0 p-4">
                  <h5 style={{ fontWeight: "bold", margin: 0 }}>
                    📍 Recent Routes
                  </h5>
                </Card.Header>
                <Card.Body className="p-0">
                  {recentRoutes.length > 0 ? (
                    <ListGroup variant="flush">
                      {recentRoutes.map((route, i) => (
                        <ListGroup.Item
                          key={i}
                          className="p-4 d-flex justify-content-between align-items-center"
                        >
                          <div>
                            <h6 style={{ fontWeight: "bold", marginBottom: "5px" }}>
                              {route.name}
                            </h6>
                            <small className="text-muted">
                              {route.distance?.toFixed(2)} km
                            </small>
                          </div>
                          <div>
                            <Badge bg="info" className="me-2">
                              {route.intermediateStops?.length || 0} stops
                            </Badge>
                            <Button
                              size="sm"
                              variant="outline-primary"
                              onClick={() => navigate("/map")}
                            >
                              View
                            </Button>
                          </div>
                        </ListGroup.Item>
                      ))}
                    </ListGroup>
                  ) : (
                    <div className="text-center p-5">
                      <p className="text-muted mb-3">No routes yet!</p>
                      <Button
                        onClick={() => navigate("/map")}
                        style={{
                          background:
                            "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                          border: "none",
                        }}
                      >
                        Create Route
                      </Button>
                    </div>
                  )}
                </Card.Body>
              </Card>
            </Col>
          </Row>
        </Container>
      </div>
    </div>
  );
}
