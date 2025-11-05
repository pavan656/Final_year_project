import { useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Container,
  Row,
  Col,
  Card,
  Form,
  Button,
  Alert,
} from "react-bootstrap";
import { AuthContext } from "../context/AuthContext";
import Sidebar from "../components/Sidebar";
import HeaderBar from "../components/HeaderBar";

export default function ProfilePage() {
  const navigate = useNavigate();
  const { user, updateProfile, logout } = useContext(AuthContext);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [editing, setEditing] = useState(false);
  const [success, setSuccess] = useState("");

  const [formData, setFormData] = useState({
    name: user?.name || "",
    email: user?.email || "",
    phone: user?.phone || "",
  });

  if (!user) {
    navigate("/");
    return null;
  }

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSave = () => {
    updateProfile(formData);
    setSuccess("Profile updated successfully!");
    setEditing(false);
    setTimeout(() => setSuccess(""), 3000);
  };

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "#f8f9fa" }}>
      <Sidebar open={sidebarOpen} />
      <div
        style={{
          flex: 1,
          marginLeft: sidebarOpen ? "250px" : "0",
          transition: "all 0.3s",
        }}
      >
        {/* Header with Back Button */}
        <HeaderBar
          title="Profile Settings"
          icon="👤"
          onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
          backPath="/dashboard"
        />

        <Container className="py-5">
          <Row>
            <Col lg={8} className="mx-auto">
              <Card className="shadow-sm border-0">
                <Card.Body className="p-5">
                  <div className="text-center mb-5">
                    <div
                      style={{
                        width: "120px",
                        height: "120px",
                        borderRadius: "50%",
                        marginBottom: "20px",
                        marginLeft: "auto",
                        marginRight: "auto",
                        background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: "60px",
                        border: "4px solid #667eea",
                      }}
                    >
                      👤
                    </div>
                    <h3 style={{ fontWeight: "bold" }}>{user.name}</h3>
                    <small className="text-muted">
                      Member since{" "}
                      {new Date(user.createdAt).toLocaleDateString()}
                    </small>
                  </div>

                  {success && <Alert variant="success">{success}</Alert>}

                  <Form>
                    <Form.Group className="mb-3">
                      <Form.Label style={{ fontWeight: "600" }}>Full Name</Form.Label>
                      <Form.Control
                        type="text"
                        name="name"
                        value={formData.name}
                        onChange={handleChange}
                        disabled={!editing}
                        size="lg"
                      />
                    </Form.Group>

                    <Form.Group className="mb-3">
                      <Form.Label style={{ fontWeight: "600" }}>Email</Form.Label>
                      <Form.Control
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        disabled={!editing}
                        size="lg"
                      />
                    </Form.Group>

                    <Form.Group className="mb-4">
                      <Form.Label style={{ fontWeight: "600" }}>Phone</Form.Label>
                      <Form.Control
                        type="tel"
                        name="phone"
                        value={formData.phone}
                        onChange={handleChange}
                        disabled={!editing}
                        size="lg"
                      />
                    </Form.Group>

                    <div className="d-flex gap-2 flex-wrap">
                      {!editing ? (
                        <Button
                          variant="primary"
                          onClick={() => setEditing(true)}
                          style={{
                            background:
                              "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                            border: "none",
                          }}
                        >
                          ✎ Edit Profile
                        </Button>
                      ) : (
                        <>
                          <Button variant="success" onClick={handleSave}>
                            ✓ Save Changes
                          </Button>
                          <Button
                            variant="outline-secondary"
                            onClick={() => setEditing(false)}
                          >
                            Cancel
                          </Button>
                        </>
                      )}
                      <Button
                        variant="outline-danger"
                        onClick={handleLogout}
                        className="ms-auto"
                      >
                        🚪 Logout
                      </Button>
                    </div>
                  </Form>
                </Card.Body>
              </Card>
            </Col>
          </Row>
        </Container>
      </div>
    </div>
  );
}
