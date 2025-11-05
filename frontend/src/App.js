import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import GlobalHeader from "./components/GlobalHeader";

// Import all pages
import HomePage from "./pages/HomePage";
import DashboardPage from "./pages/DashboardPage";
import MapPage from "./pages/MapPage";
import ProfilePage from "./pages/ProfilePage";
import RoutesHistoryPage from "./pages/RoutesHistoryPage";
import AnalyticsPage from "./pages/AnalyticsPage";

// Import CSS
import "bootstrap/dist/css/bootstrap.min.css";
import "leaflet/dist/leaflet.css";
import "./App.css";

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <GlobalHeader />
        <div 
          style={{ 
            paddingTop: "70px",      // Account for fixed header
            minHeight: "100vh",      // Full viewport height
          }}
        >
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/map" element={<MapPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/routes" element={<RoutesHistoryPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
