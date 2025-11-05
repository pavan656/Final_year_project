import { Button } from "react-bootstrap";
import { useNavigate } from "react-router-dom";

export default function HeaderBar({ title, icon, onToggleSidebar, backPath = "/dashboard" }) {
  const navigate = useNavigate();

  return (
    <div className="bg-white shadow-sm p-3 d-flex align-items-center gap-3 border-bottom">
      <Button
        variant="outline-primary"
        size="sm"
        onClick={() => navigate(backPath)}
        style={{ 
          fontSize: "16px", 
          padding: "8px 16px",
          fontWeight: "600"
        }}
      >
        ← Back
      </Button>
      <h4 className="mb-0" style={{ fontWeight: "bold", fontSize: "20px" }}>
        {icon} {title}
      </h4>
      {onToggleSidebar && (
        <Button
          variant="outline-secondary"
          size="sm"
          onClick={onToggleSidebar}
          className="ms-auto"
        >
          ☰
        </Button>
      )}
    </div>
  );
}
