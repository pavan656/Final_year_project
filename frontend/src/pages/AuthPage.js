import { useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { Container, Row, Col, Form, Button, Card, Alert, Spinner } from "react-bootstrap";
import { AuthContext } from "../context/AuthContext";

export default function AuthPage({ onClose }) {
  const navigate = useNavigate();
  const { signup, login } = useContext(AuthContext);
  const [isSignup, setIsSignup] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    email: "",
    password: "",
    name: "",
    phone: "",
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError("");
  };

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
      navigate("/dashboard");
    } catch (err) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "20px",
      }}
    >
      <Card
        className="shadow-lg"
        style={{
          width: "100%",
          maxWidth: "450px",
          border: "none",
          borderRadius: "15px",
        }}
      >
        <Card.Body className="p-5">
          <div className="text-center mb-4">
            <h2 style={{ fontSize: "32px", fontWeight: "bold" }}>
              🚚 Trip Planner
            </h2>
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
                  size="lg"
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
                size="lg"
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
                  size="lg"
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
                size="lg"
              />
            </Form.Group>

            <Button
              variant="primary"
              type="submit"
              className="w-100"
              size="lg"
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

          <div className="text-center mt-4">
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
        </Card.Body>
      </Card>
    </div>
  );
}
