// src/pages/AnalyticsPage.jsx
import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import {
  Container,
  Row,
  Col,
  Card,
  Button,
  ListGroup,
  Badge,
  Spinner,
  Table,
  Alert,
  Form,
} from "react-bootstrap";
import { orsMatrixDriving, orsDirectionsDriving } from "../services/orsClient";
import { getCurrentWeather } from "../services/weatherClient";
import { solveTspBetweenFixedEnds } from "../utils/tsp";
import { estimateFuelCostINR, weatherPenaltyFactor } from "../utils/cost";
import "leaflet/dist/leaflet.css";

export default function AnalyticsPage() {
  const mapRef = useRef(null);
  const mapElRef = useRef(null);

  const [routes, setRoutes] = useState([]);
  const [selected, setSelected] = useState(null);

  const [loading, setLoading] = useState(false);
  const [geojson, setGeojson] = useState(null);
  const [steps, setSteps] = useState([]);
  const [etaPerStop, setEtaPerStop] = useState([]);
  const [legDurationsMin, setLegDurationsMin] = useState([]);
  const [totalKm, setTotalKm] = useState(0);
  const [totalMin, setTotalMin] = useState(0);
  const [fuelCost, setFuelCost] = useState(0);
  const [wxPerStop, setWxPerStop] = useState([]);
  const [wxAlong, setWxAlong] = useState([]);

  // Assumptions
  const [fuelPrice, setFuelPrice] = useState(105);
  const [mileage, setMileage] = useState(14);
  const [trafficBuffer, setTrafficBuffer] = useState(0);

  // Scroll helpers
  const leftScrollRef = useRef(null);
  const stepsBoxRef = useRef(null);

  // Load saved routes
  useEffect(() => {
    try {
      const raw = localStorage.getItem("tripPlannerRoutes");
      if (raw) setRoutes(JSON.parse(raw));
    } catch {}
  }, []);

  // Init map
  useEffect(() => {
    if (!mapRef.current && mapElRef.current) {
      const map = L.map(mapElRef.current, { center: [20.59, 78.96], zoom: 5 });
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap",
        maxZoom: 19,
      }).addTo(map);
      mapRef.current = map;
    }
  }, []);

  const hasSelection = useMemo(
    () => !!selected?.source && !!selected?.destination,
    [selected]
  );

  const buildLocations = (route) => {
    const arr = [
      route.source,
      ...(route.intermediateStops ?? route.stops ?? []),
      route.destination,
    ].filter(Boolean);
    return arr;
  };

  // Draw map features on change
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // clear polylines/markers (keep base tiles)
    map.eachLayer((layer) => {
      if (layer instanceof L.Polyline || layer instanceof L.GeoJSON || layer instanceof L.CircleMarker) {
        try { map.removeLayer(layer); } catch {}
      }
    });

    if (!geojson) return;

    // main route
    L.geoJSON(geojson, { style: { color: "#1d4ed8", weight: 4 } }).addTo(map);

    // stops
    if (selected) {
      const pts = [selected.source, ...selected.stops, selected.destination].filter(Boolean);
      pts.forEach((p, i) => {
        const color = i === 0 ? "green" : i === pts.length - 1 ? "red" : "blue";
        L.circleMarker([p.lat, p.lng], {
          radius: 8,
          fillColor: color,
          color: "#fff",
          weight: 2,
          opacity: 1,
          fillOpacity: 0.9,
        })
          .bindPopup(
            i === 0
              ? `<b>Source</b><br/>${p.address}`
              : i === pts.length - 1
              ? `<b>Destination</b><br/>${p.address}`
              : `<b>Stop ${i}</b><br/>${p.address}`
          )
          .addTo(map);
      });
    }

    // risk markers along route
    wxAlong.forEach((s) => {
      const main = (s.wx?.weather?.[0]?.main || "").toLowerCase();
      let color = null;
      if (["thunderstorm","rain","drizzle"].some(k => main.includes(k))) color = "#ef4444";
      else if (["fog","mist","haze","smoke"].some(k => main.includes(k))) color = "#f59e0b";
      else if ((s.wx?.main?.temp ?? 0) >= 38) color = "#f97316";
      if (color) {
        L.circleMarker([s.lat, s.lng], {
          radius: 5, fillColor: color, color: "#fff", weight: 1, opacity: 1, fillOpacity: 0.9
        }).addTo(map);
      }
    });

    // fit to route
    try {
      const coords = geojson.features?.[0]?.geometry?.coordinates || [];
      const group = new L.featureGroup(coords.map(([lng, lat]) => L.marker([lat, lng])));
      map.fitBounds(group.getBounds().pad(0.2));
    } catch {}
  }, [geojson, selected, wxAlong]);

  const optimizeAndSimulate = async () => {
    if (!hasSelection) return;
    setLoading(true);
    try {
      const rawPts = buildLocations(selected);
      if (rawPts.length < 2) { alert("Route requires source and destination."); setLoading(false); return; }
      if (rawPts.length > 25) { alert("Reduce stops to 23 or fewer for free-tier."); setLoading(false); return; }

      // Helper: non-fatal weather fetch
      const safeGetWeather = async (lat, lng) => {
        try { return await getCurrentWeather(lat, lng); }
        catch (e) { console.warn("Weather fetch failed for", lat, lng, e?.message); return null; }
      };

      // Helper: pair duration via Directions (fallback)
      async function getPairDurationMinutes(a, b) {
        const geo = await orsDirectionsDriving([[a.lng, a.lat], [b.lng, b.lat]], { radiuses: [-1, -1] });
        const seg = geo.features?.[0]?.properties?.segments?.[0];
        return seg ? (seg.duration || 0) / 60 : Infinity;
      }

      let orderedPts;
      try {
        // Preferred: Matrix + TSP between fixed ends
        const coords = rawPts.map((p) => [p.lng, p.lat]);
        const matrix = await orsMatrixDriving(coords);
        const order = solveTspBetweenFixedEnds(matrix.durations);
        orderedPts = order.map((i) => rawPts[i]);
      } catch (err) {
        // Fallback: Directions-only greedy NN if Matrix not allowed
        console.warn("Matrix unavailable, using Directions-only greedy ordering:", err?.message);
        const start = rawPts[0];
        const end = rawPts[rawPts.length - 1];
        const middle = rawPts.slice(1, -1);
        const route = [start];
        const pool = [...middle];
        let current = start;

        while (pool.length) {
          const durations = await Promise.all(
            pool.map(async (p, idx) => ({ idx, min: await getPairDurationMinutes(current, p) }))
          );
          durations.sort((a, b) => a.min - b.min);
          const pick = pool.splice(durations[0].idx, 1)[0];
          route.push(pick);
          current = pick;
        }
        route.push(end);
        orderedPts = route;
      }

      const orderedCoords = orderedPts.map((p) => [p.lng, p.lat]);

      // Full-route directions (meters, radiuses handled by client)
      const dir = await orsDirectionsDriving(orderedCoords);
      setGeojson(dir);

      const feat = dir.features?.[0];
      const segments = feat?.properties?.segments || [];

      // Steps and totals (distance in meters -> km once)
      const allSteps = [];
      let totDistKm = 0;
      const legs = [];
      segments.forEach((seg) => {
        const segDistKm = (seg.distance || 0) / 1000;
        totDistKm += segDistKm;
        legs.push(Math.round((seg.duration || 0) / 60));
        (seg.steps || []).forEach((st) => {
          allSteps.push({
            name: st.name,
            instruction: st.instruction,
            distanceKm: ((st.distance || 0) / 1000).toFixed(2),
            durationMin: Math.round((st.duration || 0) / 60),
          });
        });
      });
      setSteps(allSteps);
      setLegDurationsMin(legs);
      setTotalKm(totDistKm);

      // Weather (non-fatal, parallel)
      const stopWxSettled = await Promise.allSettled(
        orderedPts.map(p => safeGetWeather(p.lat, p.lng))
      );
      const wxStops = stopWxSettled.map((r, i) => ({ address: orderedPts[i].address, wx: r.value || null }));
      setWxPerStop(wxStops);

      // Along-route samples (up to 20)
      const lineCoords = feat?.geometry?.coordinates || [];
      const step = Math.max(1, Math.floor(lineCoords.length / 20));
      const alongPromises = [];
      for (let i = 0; i < lineCoords.length; i += step) {
        const [lng, lat] = lineCoords[i];
        alongPromises.push(safeGetWeather(lat, lng).then(wx => ({ lat, lng, wx })));
      }
      const alongSettled = await Promise.allSettled(alongPromises);
      setWxAlong(alongSettled.map(r => r.value).filter(Boolean));

      // ETAs with penalties + buffer
      const now = Date.now();
      const etaOut = [];
      let tAcc = 0;
      const trafficFactor = 1 + (Number(trafficBuffer) || 0) / 100;

      for (let i = 0; i < orderedPts.length; i++) {
        if (i === 0) {
          etaOut.push({ label: "Source", address: orderedPts[i].address, eta: new Date(now).toLocaleString(), penalty: "1.00" });
        } else {
          const segDurMin = (segments[i - 1]?.duration || 0) / 60;
          const wx = wxStops[i]?.wx || wxStops[i - 1]?.wx || null;
          const wFactor = weatherPenaltyFactor(wx);
          const leg = segDurMin * wFactor * trafficFactor;
          tAcc += leg;
          etaOut.push({
            label: i === orderedPts.length - 1 ? "Destination" : `Stop ${i}`,
            address: orderedPts[i].address,
            eta: new Date(now + tAcc * 60 * 1000).toLocaleString(),
            penalty: (wFactor * trafficFactor).toFixed(2),
          });
        }
      }
      setEtaPerStop(etaOut);
      setTotalMin(Math.round(tAcc));
      setFuelCost(Math.round(estimateFuelCostINR(totDistKm, Number(fuelPrice) || 105, Number(mileage) || 14)));

      // Scroll directions to top for visibility
      setTimeout(() => {
        try { stepsBoxRef.current?.scrollTo?.({ top: 0, behavior: "smooth" }); } catch {}
      }, 0);
    } catch (e) {
      console.error("Optimize error:", e);
      alert("Optimization failed. Check API keys and try again.");
    } finally {
      setLoading(false);
    }
  };

  const wxSummary = (wx) => {
    if (!wx) return "n/a";
    const main = wx.weather?.[0]?.main || "—";
    const temp = Math.round(wx.main?.temp ?? NaN);
    return Number.isFinite(temp) ? `${main} • ${temp}°C` : `${main}`;
  };

  return (
    <Container fluid style={{ height: "100vh", display: "flex", overflow: "hidden" }}>
      <Row style={{ width: "100%", margin: 0 }}>
        {/* Left sidebar with its own scroller */}
        <Col
          md={4}
          style={{
            padding: 0,
            borderRight: "1px solid #e5e7eb",
            background: "#f8fafc",
            display: "flex",
            flexDirection: "column",
            height: "100vh",
          }}
        >
          <div
            ref={leftScrollRef}
            style={{
              flex: 1,
              overflowY: "auto",
              overscrollBehavior: "contain",
              padding: 16,
            }}
            onWheel={(e) => e.stopPropagation()}
          >
            <Card className="mb-3 shadow-sm">
              <Card.Header>Saved Routes</Card.Header>
              <Card.Body style={{ padding: 0 }}>
                {routes.length === 0 ? (
                  <Alert variant="secondary" className="m-3">No saved routes yet.</Alert>
                ) : (
                  <ListGroup style={{ maxHeight: 220, overflowY: "auto" }}>
                    {routes.map((r) => (
                      <ListGroup.Item
                        key={r.id}
                        action
                        active={selected?.id === r.id}
                        onClick={() =>
                          setSelected({
                            id: r.id,
                            name: r.name,
                            source: r.source,
                            stops: r.intermediateStops || r.stops || [],
                            destination: r.destination,
                          })
                        }
                      >
                        <div className="d-flex justify-content-between align-items-center">
                          <div>
                            <div style={{ fontWeight: 600 }}>{r.name}</div>
                            <small className="text-muted">
                              {r.distance ? `${r.distance.toFixed(1)} km` : ""} • {r.intermediateStops?.length ?? r.stops?.length ?? 0} stops
                            </small>
                          </div>
                          <Badge bg="info">{r.updatedAt ? "Updated" : "Saved"}</Badge>
                        </div>
                      </ListGroup.Item>
                    ))}
                  </ListGroup>
                )}
              </Card.Body>
            </Card>

            <Card className="mb-3 shadow-sm">
              <Card.Header>Assumptions</Card.Header>
              <Card.Body>
                <div className="d-flex gap-2">
                  <Form.Group className="flex-grow-1">
                    <Form.Label className="small">Fuel price (₹/L)</Form.Label>
                    <Form.Control
                      size="sm"
                      type="number"
                      min={50}
                      max={200}
                      step={1}
                      value={fuelPrice}
                      onChange={(e) => setFuelPrice(e.target.value)}
                    />
                  </Form.Group>
                  <Form.Group className="flex-grow-1">
                    <Form.Label className="small">Mileage (km/L)</Form.Label>
                    <Form.Control
                      size="sm"
                      type="number"
                      min={5}
                      max={35}
                      step={0.5}
                      value={mileage}
                      onChange={(e) => setMileage(e.target.value)}
                    />
                  </Form.Group>
                  <Form.Group className="flex-grow-1">
                    <Form.Label className="small">Traffic buffer %</Form.Label>
                    <Form.Control
                      size="sm"
                      type="number"
                      min={0}
                      max={50}
                      step={1}
                      value={trafficBuffer}
                      onChange={(e) => setTrafficBuffer(e.target.value)}
                    />
                  </Form.Group>
                </div>
                <div className="mt-3">
                  <Button variant="primary" disabled={!hasSelection || loading} onClick={optimizeAndSimulate}>
                    {loading ? <Spinner animation="border" size="sm" /> : "Optimize & Simulate"}
                  </Button>
                </div>
              </Card.Body>
            </Card>

            <Card className="mb-3 shadow-sm">
              <Card.Header>Trip KPIs</Card.Header>
              <Card.Body>
                <div className="d-flex justify-content-between">
                  <div>Total Distance</div><div><strong>{totalKm.toFixed(2)} km</strong></div>
                </div>
                <div className="d-flex justify-content-between">
                  <div>Travel Time</div><div><strong>{Math.round(totalMin)} min</strong></div>
                </div>
                <div className="d-flex justify-content-between">
                  <div>Fuel Cost (est.)</div><div><strong>₹ {fuelCost.toLocaleString("en-IN")}</strong></div>
                </div>
              </Card.Body>
            </Card>

            <Card className="mb-3 shadow-sm">
              <Card.Header>Departure & ETAs</Card.Header>
              <Card.Body style={{ maxHeight: 260, overflowY: "auto" }}>
                {etaPerStop.length === 0 ? (
                  <Alert variant="secondary">Run Optimize & Simulate to see ETAs.</Alert>
                ) : (
                  <>
                    <div className="mb-3">
                      <strong>Depart at:</strong> {etaPerStop[0]?.eta}
                    </div>
                    <Table size="sm" striped hover responsive>
                      <thead>
                        <tr>
                          <th>Point</th>
                          <th>ETA</th>
                          <th>Leg min</th>
                          <th>Penalty</th>
                          <th>Weather</th>
                        </tr>
                      </thead>
                      <tbody>
                        {etaPerStop.map((e, i) => (
                          <tr key={i}>
                            <td>{e.label}</td>
                            <td>{e.eta}</td>
                            <td>{i === 0 ? "—" : legDurationsMin[i - 1] ?? "—"}</td>
                            <td>{e.penalty || "1.00"}</td>
                            <td>{wxSummary(wxPerStop[i]?.wx)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  </>
                )}
              </Card.Body>
            </Card>

            <Card className="mb-3 shadow-sm">
              <Card.Header>Weather at Stops</Card.Header>
              <Card.Body style={{ maxHeight: 220, overflowY: "auto" }}>
                {wxPerStop.length === 0 ? (
                  <Alert variant="secondary">No weather data yet.</Alert>
                ) : (
                  wxPerStop.map((w, i) => {
                    const main = w.wx?.weather?.[0]?.main || "-";
                    const temp = Math.round(w.wx?.main?.temp ?? 0);
                    const risk =
                      ["Thunderstorm","Rain","Drizzle"].includes(main) ? "Rain"
                      : ["Fog","Mist","Haze","Smoke"].includes(main) ? "Low Vis"
                      : temp >= 38 ? "Heat" : "OK";
                    const badge = risk === "OK" ? "success" : risk === "Heat" ? "warning" : "danger";
                    return (
                      <div key={i} className="d-flex justify-content-between align-items-center mb-2">
                        <div style={{ width: "72%" }}>
                          <div style={{ fontWeight: 600, fontSize: 12 }}>{w.address?.split(",")[0] || "-"}</div>
                          <small className="text-muted">{wxSummary(w.wx)}</small>
                        </div>
                        <Badge bg={badge}>{risk}</Badge>
                      </div>
                    );
                  })
                )}
              </Card.Body>
            </Card>
          </div>
        </Col>

        {/* Right: Map + directions (directions panel has its own scroller) */}
        <Col
          md={8}
          style={{ padding: 0, display: "flex", flexDirection: "column", height: "100vh" }}
        >
          <div style={{ flex: 1, minHeight: 0 }}>
            <div ref={mapElRef} style={{ width: "100%", height: "100%" }} />
          </div>

          <div
            ref={stepsBoxRef}
            style={{
              height: 260,
              overflowY: "auto",
              borderTop: "1px solid #e5e7eb",
              background: "#fff",
            }}
            onWheel={(e) => e.stopPropagation()}
          >
            <Card className="border-0 rounded-0">
              <Card.Header className="bg-white">Turn‑by‑Turn Directions</Card.Header>
              <Card.Body style={{ padding: 0 }}>
                {steps.length === 0 ? (
                  <Alert variant="secondary" className="m-3">No directions yet.</Alert>
                ) : (
                  <ListGroup variant="flush">
                    {steps.map((s, i) => (
                      <ListGroup.Item key={i} style={{ fontSize: 13 }}>
                        <div style={{ fontWeight: 600 }}>{s.instruction}</div>
                        <small className="text-muted">
                          {s.name || "Unnamed road"} • {s.distanceKm} km • {s.durationMin} min
                        </small>
                      </ListGroup.Item>
                    ))}
                  </ListGroup>
                )}
              </Card.Body>
            </Card>
          </div>
        </Col>
      </Row>
    </Container>
  );
}
