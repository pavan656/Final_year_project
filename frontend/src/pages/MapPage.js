import { useEffect, useRef, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import L from "leaflet";
import {
  Form,
  Container,
  Row,
  Col,
  Card,
  Badge,
  ListGroup,
  Toast,
  ToastContainer,
  Spinner,
  Button,
  Alert,
  ProgressBar,
} from "react-bootstrap";
import Sidebar from "../components/Sidebar";
import "leaflet/dist/leaflet.css";

/* ---------- small utilities ---------- */

// Debounce (keeps your original “type to search” experience smooth)
const debounce = (func, delay, immediate = false) => {
  let timeoutId;
  let lastCallTime = 0;
  return function (...args) {
    const now = Date.now();
    clearTimeout(timeoutId);
    if (immediate && now - lastCallTime > delay) {
      func(...args);
      lastCallTime = now;
    }
    timeoutId = setTimeout(() => func(...args), delay);
  };
};

// Trigram similarity
const getTrigrams = (str) => {
  const trigrams = new Set();
  const s = String(str || "").toLowerCase().replace(/\s+/g, "");
  for (let i = 0; i <= s.length - 2; i++) trigrams.add(s.substring(i, i + 2));
  return trigrams;
};

const trigramSimilarity = (query, text) => {
  const q = getTrigrams(query);
  const t = getTrigrams(text);
  if (!q.size || !t.size) return 0;
  let matches = 0;
  for (const g of q) if (t.has(g)) matches++;
  return matches / Math.max(q.size, t.size);
};

// Jaro–Winkler
const jaroWinkler = (a, b) => {
  const s1 = String(a || "").toLowerCase();
  const s2 = String(b || "").toLowerCase();
  if (s1 === s2) return 1;

  const matchDist = Math.floor(Math.max(s1.length, s2.length) / 2) - 1;
  const s1Matches = new Array(s1.length).fill(false);
  const s2Matches = new Array(s2.length).fill(false);

  let matches = 0;
  for (let i = 0; i < s1.length; i++) {
    const start = Math.max(0, i - matchDist);
    const end = Math.min(i + matchDist + 1, s2.length);
    for (let j = start; j < end; j++) {
      if (s2Matches[j] || s1[i] !== s2[j]) continue;
      s1Matches[i] = true;
      s2Matches[j] = true;
      matches++;
      break;
    }
  }
  if (!matches) return 0;

  let t = 0;
  let k = 0;
  for (let i = 0; i < s1.length; i++) {
    if (!s1Matches[i]) continue;
    while (!s2Matches[k]) k++;
    if (s1[i] !== s2[k]) t++;
    k++;
  }
  const j = (matches / s1.length + matches / s2.length + (matches - t / 2) / matches) / 3;
  let p = 0;
  const maxP = Math.min(4, Math.min(s1.length, s2.length));
  for (let i = 0; i < maxP && s1[i] === s2[i]; i++) p++;
  return j + p * 0.1 * (1 - j);
};

// Levenshtein similarity (normalized)
const levenshteinSimilarity = (s, t) => {
  const a = String(s || "").toLowerCase();
  const b = String(t || "").toLowerCase();
  const m = a.length;
  const n = b.length;
  if (!m && !n) return 1;
  if (!m || !n) return 0;
  const dp = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      dp[j] = a[i - 1] === b[j - 1] ? prev : 1 + Math.min(prev, dp[j - 1], dp[j]);
      prev = temp;
    }
  }
  const dist = dp[n];
  return 1 - dist / Math.max(m, n);
};

// Common India entities to bias scores a bit
const INDIAN_PLACES_DB = {
  majorCities: [
    "Delhi","Mumbai","Bangalore","Hyderabad","Chennai","Kolkata","Pune","Ahmedabad","Jaipur","Lucknow","Indore","Surat","Nagpur","Bhopal","Visakhapatnam","Kochi","Chandigarh","Coimbatore","Vadodara","Ghaziabad","Agra","Nashik","Faridabad","Meerut"
  ],
  states: [
    "Maharashtra","Karnataka","Tamil Nadu","Telangana","Delhi","Uttar Pradesh","Gujarat","Rajasthan","Bihar","Punjab"
  ],
  amenities: ["Hospital","Restaurant","Cafe","Hotel","Railway Station","Airport","Bank","Mall","University","College","School","Park","Museum","Temple","Mosque","Church","Market"],
};

// Category hint
const categorizeSearch = (query) => {
  const q = String(query || "").toLowerCase();
  if (INDIAN_PLACES_DB.majorCities.some(c => q.includes(c.toLowerCase()))) return "city";
  if (INDIAN_PLACES_DB.states.some(s => q.includes(s.toLowerCase()))) return "state";
  if (INDIAN_PLACES_DB.amenities.some(a => q.includes(a.toLowerCase()))) return "amenity";
  return "general";
};

// SAFE scoring (keeps your original behavior, fixes the startsWith crash)
const calculateAdvancedScore = (query, item, categoryHint) => {
  const address = String(item?.address || "");
  const q = String(query || "");
  const A = address.toLowerCase();
  const Q = q.toLowerCase();

  if (!A || !Q) return 0;
  if (A === Q) return 100;

  let score = 0;

  // direct/contains
  if (A.includes(Q)) score += 80;
  if (A.startsWith(Q)) score += 20;

  // token matches
  const qWords = Q.split(/[\s,\-_/()]+/).filter(Boolean);
  const aWords = A.split(/[\s,\-_/()]+/).filter(Boolean);

  // exact token matches
  let tokenMatches = 0;
  for (const qw of qWords) if (aWords.some(aw => aw === qw)) tokenMatches++;
  score += tokenMatches * 15;

  // first word prefix (SAFE on both sides)
  if (aWords[0] && qWords[0] && aWords[0].startsWith(qWords[0])) score += 10;

  // fuzzy measures
  score += jaroWinkler(Q, A) * 50;
  score += trigramSimilarity(Q, A) * 40;
  score += levenshteinSimilarity(Q, A) * 30;

  // India biases
  if (INDIAN_PLACES_DB.majorCities.some(c => A.includes(c.toLowerCase()))) score += 15;
  if (INDIAN_PLACES_DB.states.some(s => A.includes(s.toLowerCase()))) score += 10;
  if (A.includes("india")) score += 10;

  // source hint
  if (item.source === "Nominatim") score += 5;
  if (item.source === "OpenCage") score += 3;

  // priority weight if present
  if (item.priority) score += 20 * item.priority;

  // category hint
  if (categoryHint && categorizeSearch(address) === categoryHint) score += 15;

  return Math.min(100, score);
};

/* ---------- map helpers ---------- */

const haversineKm = (lat1, lon1, lat2, lon2) => {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

const OPENCAGE_KEY =
  (typeof import.meta !== "undefined" && import.meta.env && import.meta.env.VITE_OPENCAGE_KEY) ||
  (typeof process !== "undefined" && process.env && process.env.REACT_APP_OPENCAGE_KEY) ||
  "";

/* ---------- component ---------- */

export default function MapPage() {
  const navigate = useNavigate();
  const mapRef = useRef(null);
  const mapElRef = useRef(null);

  // cache and history
  const geocodeCache = useRef({});
  const historyRef = useRef([]);

  // locations
  const [source, setSource] = useState(null);
  const [stops, setStops] = useState([]);
  const [destination, setDestination] = useState(null);

  // inputs
  const [sourceInput, setSourceInput] = useState("");
  const [stopInput, setStopInput] = useState("");
  const [destinationInput, setDestinationInput] = useState("");

  // suggestions
  const [sourceSugs, setSourceSugs] = useState([]);
  const [stopSugs, setStopSugs] = useState([]);
  const [destSugs, setDestSugs] = useState([]);

  // loading
  const [sourceLoading, setSourceLoading] = useState(false);
  const [stopLoading, setStopLoading] = useState(false);
  const [destLoading, setDestLoading] = useState(false);

  // ui
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [toasts, setToasts] = useState([]);
  const [totalKm, setTotalKm] = useState(0);
  const [savedRoutes, setSavedRoutes] = useState([]);
  const [routeName, setRouteName] = useState("");
  const [showSave, setShowSave] = useState(false);

  const addToast = useCallback((msg, type = "info") => {
    const id = Date.now();
    setToasts((p) => [...p, { id, msg, type }]);
    setTimeout(() => setToasts((p) => p.filter((t) => t.id !== id)), 3500);
  }, []);

  /* ----- init & storage ----- */

  useEffect(() => {
    // load saved routes
    try {
      const raw = localStorage.getItem("tripPlannerRoutes");
      if (raw) setSavedRoutes(JSON.parse(raw));
    } catch {}
  }, []);

  useEffect(() => {
    // init map
    if (!mapRef.current && mapElRef.current) {
      const map = L.map(mapElRef.current, {
        center: [20.5937, 78.9629],
        zoom: 5,
      });
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap",
        maxZoom: 19,
      }).addTo(map);
      mapRef.current = map;
    }
  }, []);

  /* ----- distance + map drawing ----- */

  useEffect(() => {
    const pts = [
      ...(source ? [source] : []),
      ...stops,
      ...(destination ? [destination] : []),
    ];
    // total distance
    let sum = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      sum += haversineKm(pts[i].lat, pts[i].lng, pts[i + 1].lat, pts[i + 1].lng);
    }
    setTotalKm(sum);

    // draw
    const map = mapRef.current;
    if (!map) return;

    // remove old vector layers
    map.eachLayer((layer) => {
      if (layer instanceof L.Polyline || layer instanceof L.CircleMarker) {
        try {
          map.removeLayer(layer);
        } catch {}
      }
    });

    const addMarker = (lat, lng, color, label) =>
      L.circleMarker([lat, lng], {
        radius: 8,
        fillColor: color,
        color: "#fff",
        weight: 2,
        opacity: 1,
        fillOpacity: 0.85,
      })
        .bindPopup(label)
        .addTo(map);

    if (source) addMarker(source.lat, source.lng, "green", `<b>Source</b><br/>${source.address}`);
    stops.forEach((s, i) => addMarker(s.lat, s.lng, "blue", `<b>Stop ${i + 1}</b><br/>${s.address}`));
    if (destination) addMarker(destination.lat, destination.lng, "red", `<b>Destination</b><br/>${destination.address}`);

    const latlngs = [
      ...(source ? [[source.lat, source.lng]] : []),
      ...stops.map((s) => [s.lat, s.lng]),
      ...(destination ? [[destination.lat, destination.lng]] : []),
    ];
    if (latlngs.length > 1) {
      L.polyline(latlngs, { color: "#3b82f6", weight: 3, dashArray: "5 5" }).addTo(map);
      const group = new L.featureGroup(latlngs.map((p) => L.marker(p)));
      map.fitBounds(group.getBounds().pad(0.2));
    } else if (latlngs.length === 1) {
      map.setView(latlngs[0], 13);
    }
  }, [source, stops, destination]);

  /* ----- providers (resilient) ----- */

  // Nominatim (with email hint instead of forbidden User-Agent header)
  const fetchNominatim = async (query) => {
    try {
      const url =
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
          `${query} India`
        )}&countrycodes=in&limit=40&addressdetails=1&extratags=1&email=youremail@example.com`;
      const resp = await fetch(url, { headers: { "Accept-Language": "en-IN,en;q=0.9" } });
      if (!resp.ok) return [];
      const data = await resp.json();
      if (!Array.isArray(data)) return [];
      return data
        .filter((x) => x?.lat && x?.lon && x?.display_name)
        .map((x) => ({
          lat: parseFloat(x.lat),
          lng: parseFloat(x.lon),
          address: x.display_name,
          priority: parseFloat(x.importance) || 0,
          source: "Nominatim",
        }));
    } catch {
      return [];
    }
  };

  // OpenCage (only if a valid key is present; never breaks the pipeline)
  const fetchOpenCage = async (query) => {
    try {
      if (!OPENCAGE_KEY) return [];
      const url =
        `https://api.opencagedata.com/geocode/v1/json?q=${encodeURIComponent(
          `${query} India`
        )}&key=${OPENCAGE_KEY}&limit=25&countrycode=in&language=en`;
      const resp = await fetch(url);
      if (!resp.ok) return [];
      const data = await resp.json();
      if (!data?.results?.length) return [];
      return data.results.map((r) => ({
        lat: r?.geometry?.lat,
        lng: r?.geometry?.lng,
        address: r?.formatted || "",
        priority: (r?.confidence || 0) / 10,
        source: "OpenCage",
      }));
    } catch {
      return [];
    }
  };

  /* ----- smart autocomplete (type-to-search) ----- */

  const smartSearch = useCallback(
    debounce(async (query, type, setLoading, setSuggestions) => {
      if (String(query || "").trim().length < 2) {
        setSuggestions([]);
        return;
      }
      const cacheKey = `${type}:${query}`;
      if (geocodeCache.current[cacheKey]) {
        setSuggestions(geocodeCache.current[cacheKey]);
        return;
      }

      setLoading(true);
      try {
        const providers = [fetchNominatim(query)];
        if (OPENCAGE_KEY) providers.push(fetchOpenCage(query));

        const arrays = await Promise.all(providers);
        const combined = arrays.flat();

        // dedupe by coarse lat/lng bucket
        const seen = new Set();
        const unique = [];
        for (const it of combined) {
          if (!it?.lat || !it?.lng) continue;
          const key = `${it.lat.toFixed(4)}_${it.lng.toFixed(4)}`;
          if (!seen.has(key)) {
            seen.add(key);
            unique.push(it);
          }
        }

        const cat = categorizeSearch(query);
        const ranked = unique
          .map((it) => ({ ...it, score: calculateAdvancedScore(query, it, cat) }))
          .filter((it) => it.score > 5)
          .sort((a, b) => b.score - a.score)
          .slice(0, 15); // UI limit

        geocodeCache.current[cacheKey] = ranked;
        setSuggestions(ranked);

        // history
        const entry = { query, type, ts: Date.now() };
        historyRef.current = [entry, ...historyRef.current.filter((h) => h.query !== query)].slice(0, 50);
        localStorage.setItem("searchHistory", JSON.stringify(historyRef.current));

        if (!ranked.length) addToast("No matching places found. Try a fuller name (e.g., city, state).", "warning");
      } catch {
        setSuggestions([]);
        addToast("Search failed. Check network and retry.", "danger");
      } finally {
        setLoading(false);
      }
    }, 250),
    [addToast]
  );

  /* ----- input handlers (auto-suggest) ----- */

  const onSourceChange = (e) => {
    const v = e.target.value;
    setSourceInput(v);
    smartSearch(v, "source", setSourceLoading, setSourceSugs);
  };
  const onStopChange = (e) => {
    const v = e.target.value;
    setStopInput(v);
    smartSearch(v, "intermediate", setStopLoading, setStopSugs);
  };
  const onDestinationChange = (e) => {
    const v = e.target.value;
    setDestinationInput(v);
    smartSearch(v, "destination", setDestLoading, setDestSugs);
  };

  /* ----- selection / edit ----- */

  const pickSource = (s) => {
    setSource(s);
    setSourceInput("");
    setSourceSugs([]);
    addToast(`Source set: ${s.address.split(",")[0]}`, "success");
  };

  const pickStop = (s) => {
    setStops((p) => [...p, s]);
    setStopInput("");
    setStopSugs([]);
    addToast(`Stop added: ${s.address.split(",")[0]}`, "success");
  };

  const pickDestination = (s) => {
    setDestination(s);
    setDestinationInput("");
    setDestSugs([]);
    addToast(`Destination set: ${s.address.split(",")[0]}`, "success");
  };

  const removeStop = (idx) => {
    const rem = stops[idx];
    setStops((p) => p.filter((_, i) => i !== idx));
    addToast(`Removed stop: ${rem.address.split(",")[0]}`, "info");
  };

  const clearAll = () => {
    setSource(null);
    setStops([]);
    setDestination(null);
    setSourceInput("");
    setStopInput("");
    setDestinationInput("");
    setSourceSugs([]);
    setStopSugs([]);
    setDestSugs([]);
    addToast("Cleared route", "info");
  };

  /* ----- save/load ----- */

  const saveRoute = () => {
    if (!source || !destination) {
      addToast("Set source and destination first.", "warning");
      return;
    }
    if (!routeName.trim()) {
      addToast("Enter a route name.", "warning");
      return;
    }
    const now = new Date().toISOString();
    setSavedRoutes((prev) => {
      const idx = prev.findIndex((r) => r.name.toLowerCase() === routeName.trim().toLowerCase());
      const next = [...prev];
      const payload = {
        id: idx !== -1 ? next[idx].id : Date.now(),
        name: routeName.trim(),
        source,
        stops,
        destination,
        distance: totalKm,
        createdAt: idx !== -1 ? next[idx].createdAt : now,
        updatedAt: now,
      };
      if (idx !== -1) next[idx] = payload;
      else next.push(payload);
      localStorage.setItem("tripPlannerRoutes", JSON.stringify(next));
      return next;
    });
    setRouteName("");
    setShowSave(false);
    addToast("Route saved", "success");
  };

  const loadRoute = (r) => {
    setSource(r.source || null);
    setStops(r.stops || []);
    setDestination(r.destination || null);
    addToast("Route loaded", "success");
  };

  /* ----- route status ----- */
  const status = (() => {
    const s = !!source;
    const d = !!destination;
    const h = stops.length > 0;
    const done = s && d;
    const count = (s ? 1 : 0) + (h ? 1 : 0) + (d ? 1 : 0);
    const pct = (count / 3) * 100;
    let text = "Route in progress";
    let color = "primary";
    let icon = "🚀";
    if (!s && !h && !d) {
      text = "Start planning your route";
      color = "secondary";
      icon = "🗺️";
    } else if (s && !h && !d) {
      text = "Add destination to complete";
      color = "warning";
      icon = "📍";
    } else if (s && h && !d) {
      text = "Add final destination";
      color = "info";
      icon = "🎯";
    } else if (done) {
      text = "Route ready! Save to continue";
      color = "success";
      icon = "✅";
    }
    return { text, color, icon, pct, count };
  })();

  /* ---------- UI ---------- */

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "#f8f9fa" }}>
      {/* Collapsible Sidebar */}
      <Sidebar open={sidebarOpen} onToggle={setSidebarOpen} />

      <div
        style={{
          flex: 1,
          marginLeft: sidebarOpen ? "250px" : "0",
          transition: "margin 0.3s ease",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* Optional: rely on GlobalHeader from App.js (no duplicate header here) */}

        <Container fluid style={{ flex: 1, display: "flex", overflow: "hidden", paddingBottom: 140 }}>
          <Row style={{ width: "100%", margin: 0 }}>
            {/* Controls */}
            <Col
              md={4}
              style={{
                display: "flex",
                flexDirection: "column",
                overflowY: "auto",
                padding: 16,
                backgroundColor: "#f8f9fa",
                borderRight: "1px solid #dee2e6",
              }}
            >
              <Alert variant={status.color} className="mb-3">
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ fontSize: 18 }}>{status.icon}</span>
                  <div style={{ fontSize: 13 }}>
                    <small style={{ opacity: 0.8 }}>Route Status</small>
                    <p className="mb-0" style={{ fontWeight: 600, fontSize: 13 }}>
                      {status.text}
                    </p>
                  </div>
                </div>
              </Alert>

              {/* Source */}
              <Card className="mb-3 p-3 border-success shadow-sm">
                <h5 className="text-success mb-3" style={{ fontSize: 16 }}>
                  📍 Source
                </h5>
                <Form.Control
                  type="text"
                  placeholder="Type 2+ letters (auto-suggest)…"
                  value={sourceInput}
                  onChange={onSourceChange}
                  className="mb-2"
                  autoComplete="off"
                  disabled={!!source || sourceLoading}
                  style={{ fontSize: 13 }}
                />
                {sourceLoading && <Spinner animation="border" size="sm" className="mb-2" />}
                {sourceSugs.length > 0 && !source && (
                  <ListGroup className="mb-2" style={{ maxHeight: 120, overflowY: "auto" }}>
                    {sourceSugs.map((s, i) => (
                      <ListGroup.Item
                        key={i}
                        style={{ cursor: "pointer", fontSize: "0.8rem", padding: "6px 8px" }}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => pickSource(s)}
                      >
                        {s.address.split(",").slice(0, 2).join(", ")}
                        <br />
                        <small className="text-muted">{s.source} • {Math.round(s.score)} pts</small>
                      </ListGroup.Item>
                    ))}
                  </ListGroup>
                )}
                {source ? (
                  <div className="mt-2 p-2 bg-success bg-opacity-10 rounded border border-success d-flex justify-content-between">
                    <div>
                      <Badge bg="success" style={{ fontSize: 11 }}>✓ Added</Badge>
                      <p className="mt-1 mb-0 small" style={{ fontSize: 14 }}>{source.address.split(",")[0]}</p>
                    </div>
                    <div className="btn-group btn-group-sm">
                      <button className="btn btn-outline-danger" onClick={() => setSource(null)} style={{ fontSize: 12, padding: "2px 6px" }}>
                        ✕
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-muted small mt-2">Not set</p>
                )}
              </Card>

              {/* Stops */}
              <Card className="mb-3 p-3 border-primary shadow-sm">
                <h5 className="text-primary mb-3" style={{ fontSize: 16 }}>
                  📌 Intermediate Stops ({stops.length})
                </h5>
                <Form.Control
                  type="text"
                  placeholder="Type 2+ letters (auto-suggest)…"
                  value={stopInput}
                  onChange={onStopChange}
                  className="mb-2"
                  autoComplete="off"
                  disabled={stopLoading}
                  style={{ fontSize: 13 }}
                />
                {stopLoading && <Spinner animation="border" size="sm" className="mb-2" />}
                {stopSugs.length > 0 && (
                  <ListGroup className="mb-2" style={{ maxHeight: 100, overflowY: "auto" }}>
                    {stopSugs.map((s, i) => (
                      <ListGroup.Item
                        key={i}
                        style={{ cursor: "pointer", fontSize: "0.8rem", padding: "6px 8px" }}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => pickStop(s)}
                      >
                        {s.address.split(",").slice(0, 2).join(", ")}
                        <br />
                        <small className="text-muted">{s.source} • {Math.round(s.score)} pts</small>
                      </ListGroup.Item>
                    ))}
                  </ListGroup>
                )}

                <div style={{ maxHeight: 100, overflowY: "auto" }}>
                  {stops.map((s, i) => (
                    <div
                      key={`${s.lat}_${s.lng}_${i}`}
                      className="p-2 mb-1 bg-primary bg-opacity-10 rounded border border-primary d-flex justify-content-between"
                      style={{ fontSize: 12 }}
                    >
                      <div className="flex-grow-1">
                        <Badge bg="primary" style={{ fontSize: 10 }}>
                          Stop {i + 1}
                        </Badge>
                        <p className="mt-1 mb-0 small" style={{ fontSize: 14 }}>
                          {s.address.split(",")[0]}
                        </p>
                      </div>
                      <div className="btn-group btn-group-sm">
                        <button
                          className="btn btn-outline-danger"
                          onClick={() => removeStop(i)}
                          style={{ fontSize: 11, padding: "2px 4px" }}
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  ))}
                  {stops.length === 0 && <p className="text-muted small">No stops</p>}
                </div>
              </Card>

              {/* Destination */}
              <Card className="p-3 border-danger shadow-sm mb-3">
                <h5 className="text-danger mb-3" style={{ fontSize: 16 }}>
                  🏁 Destination
                </h5>
                <Form.Control
                  type="text"
                  placeholder="Type 2+ letters (auto-suggest)…"
                  value={destinationInput}
                  onChange={onDestinationChange}
                  className="mb-2"
                  autoComplete="off"
                  disabled={!!destination || destLoading}
                  style={{ fontSize: 13 }}
                />
                {destLoading && <Spinner animation="border" size="sm" className="mb-2" />}
                {destSugs.length > 0 && !destination && (
                  <ListGroup className="mb-2" style={{ maxHeight: 120, overflowY: "auto" }}>
                    {destSugs.map((s, i) => (
                      <ListGroup.Item
                        key={i}
                        style={{ cursor: "pointer", fontSize: "0.8rem", padding: "6px 8px" }}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => pickDestination(s)}
                      >
                        {s.address.split(",").slice(0, 2).join(", ")}
                        <br />
                        <small className="text-muted">{s.source} • {Math.round(s.score)} pts</small>
                      </ListGroup.Item>
                    ))}
                  </ListGroup>
                )}
                {destination ? (
                  <div className="mt-2 p-2 bg-danger bg-opacity-10 rounded border border-danger d-flex justify-content-between">
                    <div>
                      <Badge bg="danger" style={{ fontSize: 11 }}>✓ Added</Badge>
                      <p className="mt-1 mb-0 small" style={{ fontSize: 14 }}>{destination.address.split(",")[0]}</p>
                    </div>
                    <div className="btn-group btn-group-sm">
                      <button className="btn btn-outline-danger" onClick={() => setDestination(null)} style={{ fontSize: 12, padding: "2px 6px" }}>
                        ✕
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-muted small mt-2">Not set</p>
                )}
              </Card>

              {/* Summary */}
              <Card className="mb-3 p-3 bg-light shadow-sm">
                <h6 style={{ fontWeight: 600, fontSize: 14 }}>📏 Route Summary</h6>
                <p className="mb-1" style={{ fontSize: 13 }}>
                  <strong>Distance:</strong>{" "}
                  <span style={{ color: "#667eea", fontWeight: "bold" }}>{totalKm.toFixed(2)} km</span>
                </p>
                <p className="mb-0" style={{ fontSize: 13 }}>
                  <strong>Stops:</strong> <Badge bg="primary">{stops.length}</Badge>
                </p>
              </Card>

              {/* Actions */}
              <div className="d-grid gap-2 mb-2">
                {source && destination && (
                  <Button variant="success" size="sm" onClick={() => setShowSave(true)} style={{ fontSize: 14 }}>
                    💾 Save Route
                  </Button>
                )}
                <Button variant="outline-danger" size="sm" onClick={clearAll} style={{ fontSize: 14 }}>
                  🗑️ Clear All
                </Button>
              </div>

              {/* Saved routes */}
              {savedRoutes.length > 0 && (
                <Card className="p-2 border-secondary shadow-sm">
                  <h6 className="mb-2" style={{ fontSize: 14, fontWeight: 600 }}>
                    📚 Saved ({savedRoutes.length})
                  </h6>
                  <div style={{ maxHeight: 120, overflowY: "auto" }}>
                    {savedRoutes.map((r) => (
                      <div key={r.id} className="p-1 mb-1 bg-light rounded border" style={{ fontSize: 12 }}>
                        <p className="mb-0" style={{ fontWeight: 600, fontSize: 13 }}>
                          {r.name}
                        </p>
                        <p className="mb-1 text-muted" style={{ fontSize: 11 }}>
                          {r.distance?.toFixed(2)} km • {r.stops?.length ?? 0} stops
                        </p>
                        <Button
                          variant="outline-primary"
                          size="sm"
                          className="w-100"
                          onClick={() => loadRoute(r)}
                          style={{ padding: "3px 6px", fontSize: 12 }}
                        >
                          ↻ Load
                        </Button>
                      </div>
                    ))}
                  </div>
                </Card>
              )}
            </Col>

            {/* Map */}
            <Col md={8} style={{ height: "100%", padding: 0 }}>
              <div ref={mapElRef} className="leaflet-container" style={{ width: "100%", height: "100%" }} />
            </Col>
          </Row>
        </Container>

        {/* Footer summary bar */}
        <Row
          style={{
            backgroundImage:
              status.color === "success"
                ? "linear-gradient(135deg, #667eea 0%, #764ba2 100%)"
                : status.color === "info"
                ? "linear-gradient(135deg, #f093fb 0%, #f5576c 100%)"
                : status.color === "warning"
                ? "linear-gradient(135deg, #fa709a 0%, #fee140 100%)"
                : "linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)",
            color: "white",
            boxShadow: "0 -5px 20px rgba(0,0,0,0.2)",
            minHeight: 120,
            position: "fixed",
            left: sidebarOpen ? 250 : 0,
            right: 0,
            bottom: 0,
            zIndex: 1000,
            padding: 16,
            margin: 0,
            transition: "left 0.3s ease",
          }}
        >
          <Col>
            <div className="mb-2">
              <small style={{ fontSize: 13, opacity: 0.9 }}>
                Progress: {status.count}/3 • {Math.round(status.pct)}%
              </small>
              <ProgressBar now={status.pct} style={{ height: 6 }} />
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12 }}>
              <div className="text-center">
                <div style={{ fontSize: 20, marginBottom: 2 }}>📍</div>
                <small style={{ fontSize: 12, opacity: 0.9 }}>FROM</small>
                <p className="mb-0" style={{ fontSize: 14, fontWeight: 600 }}>
                  {source ? source.address.split(",")[0] : "Add"}
                </p>
              </div>
              <div className="text-center">
                <div style={{ fontSize: 20, marginBottom: 2 }}>📦</div>
                <small style={{ fontSize: 12, opacity: 0.9 }}>STOPS</small>
                <p className="mb-0" style={{ fontSize: 14, fontWeight: 600 }}>
                  {stops.length}
                </p>
              </div>
              <div className="text-center">
                <div style={{ fontSize: 20, marginBottom: 2 }}>🏁</div>
                <small style={{ fontSize: 12, opacity: 0.9 }}>TO</small>
                <p className="mb-0" style={{ fontSize: 14, fontWeight: 600 }}>
                  {destination ? destination.address.split(",")[0] : "Add"}
                </p>
              </div>
              <div className="text-center">
                <div style={{ fontSize: 20, marginBottom: 2 }}>📏</div>
                <small style={{ fontSize: 12, opacity: 0.9 }}>DISTANCE</small>
                <p className="mb-0" style={{ fontSize: 14, fontWeight: 600 }}>
                  {totalKm > 0 ? `${totalKm.toFixed(2)} km` : "—"}
                </p>
              </div>
            </div>
          </Col>
        </Row>
      </div>

      {/* Save modal (simple inline) */}
      {showSave && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1050,
          }}
        >
          <Card style={{ width: 360 }}>
            <Card.Header className="bg-primary text-white">💾 Save Route</Card.Header>
            <Card.Body>
              <Form.Group className="mb-3">
                <Form.Label>Route name</Form.Label>
                <Form.Control
                  value={routeName}
                  onChange={(e) => setRouteName(e.target.value)}
                  placeholder="e.g., Monday Deliveries"
                />
              </Form.Group>
              <div className="d-grid gap-2">
                <Button variant="success" disabled={!routeName.trim()} onClick={saveRoute}>
                  Save
                </Button>
                <Button variant="outline-secondary" onClick={() => setShowSave(false)}>
                  Cancel
                </Button>
              </div>
            </Card.Body>
          </Card>
        </div>
      )}

      {/* Toasts */}
      <ToastContainer position="top-end" className="p-3">
        {toasts.map((t) => (
          <Toast key={t.id} bg={t.type} show autohide delay={3500}>
            <Toast.Body className={t.type === "danger" ? "text-white" : ""}>{t.msg}</Toast.Body>
          </Toast>
        ))}
      </ToastContainer>
    </div>
  );
}
