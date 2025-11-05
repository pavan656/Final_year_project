import { useContext, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Container, Row, Col, Button, Form, Card, Badge, Modal, Spinner, Alert
} from "react-bootstrap";
import { AuthContext } from "../context/AuthContext";
import "bootstrap/dist/css/bootstrap.min.css";

function AuthModal({ show, onClose }) {
  const navigate = useNavigate();
  const { signup, login } = useContext(AuthContext);
  const [isSignup, setIsSignup] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [formData, setFormData] = useState({ email: "", password: "", name: "", phone: "" });

  const handleChange = (e) => { setFormData({ ...formData, [e.target.name]: e.target.value }); setError(""); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isSignup) {
        if (!formData.name || !formData.email || !formData.password || !formData.phone) {
          setError("All fields are required");
          setLoading(false);
          return;
        }
        signup(formData.email, formData.password, formData.name, formData.phone);
      } else {
        if (!formData.email || !formData.password) {
          setError("Email and password are required");
          setLoading(false);
          return;
        }
        login(formData.email, formData.password);
      }
      onClose();
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal show={show} onHide={onClose} centered size="sm">
      <Modal.Body className="p-4">
        <div className="text-center mb-4">
          <h2 style={{ fontSize: "32px", fontWeight: "bold" }}>🚚 Trip Planner</h2>
          <p className="text-muted">{isSignup ? "Create Account" : "Welcome Back"}</p>
        </div>

        {error && <Alert variant="danger">{error}</Alert>}

        <Form onSubmit={handleSubmit}>
          {isSignup && (
            <Form.Group className="mb-3">
              <Form.Label>Full Name</Form.Label>
              <Form.Control
                type="text"
                name="name"
                placeholder="John Doe"
                value={formData.name}
                onChange={handleChange}
                required
              />
            </Form.Group>
          )}

          <Form.Group className="mb-3">
            <Form.Label>Email Address</Form.Label>
            <Form.Control
              type="email"
              name="email"
              placeholder="you@example.com"
              value={formData.email}
              onChange={handleChange}
              required
            />
          </Form.Group>

          {isSignup && (
            <Form.Group className="mb-3">
              <Form.Label>Phone Number</Form.Label>
              <Form.Control
                type="tel"
                name="phone"
                placeholder="+91 XXXXX XXXXX"
                value={formData.phone}
                onChange={handleChange}
                required
              />
            </Form.Group>
          )}

          <Form.Group className="mb-4">
            <Form.Label>Password</Form.Label>
            <Form.Control
              type="password"
              name="password"
              placeholder="••••••••"
              value={formData.password}
              onChange={handleChange}
              required
            />
          </Form.Group>

          <Button
            variant="primary"
            type="submit"
            className="w-100"
            disabled={loading}
            style={{
              background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
              border: "none",
              fontWeight: "bold",
            }}
          >
            {loading ? (
              <>
                <Spinner size="sm" className="me-2" /> Loading...
              </>
            ) : isSignup ? (
              "Create Account"
            ) : (
              "Sign In"
            )}
          </Button>
        </Form>

        <div className="text-center mt-3">
          <small>
            {isSignup ? "Already have an account?" : "Don't have an account?"}{" "}
            <button
              style={{
                background: "none",
                border: "none",
                color: "#667eea",
                cursor: "pointer",
                fontWeight: "bold",
                textDecoration: "underline",
              }}
              onClick={() => {
                setIsSignup(!isSignup);
                setError("");
              }}
            >
              {isSignup ? "Sign In" : "Sign Up"}
            </button>
          </small>
        </div>
      </Modal.Body>
    </Modal>
  );
}

export default function HomePage() {
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const [showAuth, setShowAuth] = useState(false);

  // Redirect AFTER render commit to avoid setState-in-render warnings
  useEffect(() => {
    if (user) navigate("/dashboard", { replace: true });
  }, [user, navigate]);

  if (user) return null; // render nothing while redirecting


  return (
    <div
      style={{
        minHeight: "100vh",
        background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
      }}
    >
      {/* Navbar */}
      <div className="bg-dark bg-opacity-75">
        <Container fluid>
          <div className="d-flex justify-content-between align-items-center py-3 px-4">
            <h1 style={{ fontSize: "28px", fontWeight: "bold", color: "white", margin: 0 }}>
              🚚 Trip Planner Pro
            </h1>
            <Button
              variant="outline-light"
              onClick={() => setShowAuth(true)}
              size="lg"
            >
              Get Started
            </Button>
          </div>
        </Container>
      </div>

      {/* Hero Section */}
      <Container className="py-5">
        <Row className="align-items-center">
          <Col lg={6} className="text-white mb-5 mb-lg-0">
            <h1 style={{ fontSize: "56px", fontWeight: "bold", marginBottom: "20px" }}>
              Plan Your Routes Smarter
            </h1>
            <p style={{ fontSize: "20px", opacity: 0.95, marginBottom: "30px" }}>
              Optimize multi-stop routes with AI-powered suggestions. Save time,
              reduce costs, and travel efficiently across India.
            </p>
            <div className="d-flex gap-3">
              <Button
                size="lg"
                onClick={() => setShowAuth(true)}
                style={{
                  background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                  border: "none",
                  fontSize: "16px",
                  padding: "12px 40px",
                }}
              >
                Start Planning →
              </Button>
              <Button
                size="lg"
                variant="outline-light"
                style={{
                  fontSize: "16px",
                  padding: "12px 40px",
                }}
              >
                Learn More
              </Button>
            </div>
          </Col>

          {/* Features Grid */}
          <Col lg={6}>
            <div className="row">
              {[
                {
                  icon: "🗺️",
                  title: "Smart Planning",
                  desc: "AI-powered route optimization",
                },
                {
                  icon: "📍",
                  title: "Multi-Stop Routes",
                  desc: "Add unlimited stops & waypoints",
                },
                { icon: "📊", title: "Analytics", desc: "Track distance, time & costs" },
                { icon: "💾", title: "Save & Share", desc: "Store & share your routes" },
              ].map((feature, i) => (
                <Col key={i} md={6} className="mb-4">
                  <Card
                    className="h-100"
                    style={{
                      background: "rgba(255,255,255,0.1)",
                      border: "1px solid rgba(255,255,255,0.2)",
                      backdropFilter: "blur(10px)",
                    }}
                  >
                    <Card.Body className="text-white text-center">
                      <div style={{ fontSize: "40px", marginBottom: "15px" }}>
                        {feature.icon}
                      </div>
                      <h5>{feature.title}</h5>
                      <small>{feature.desc}</small>
                    </Card.Body>
                  </Card>
                </Col>
              ))}
            </div>
          </Col>
        </Row>
      </Container>

      {/* Auth Modal */}
      <AuthModal show={showAuth} onClose={() => setShowAuth(false)} />
    </div>
  );
}
