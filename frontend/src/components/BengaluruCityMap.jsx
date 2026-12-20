import { useEffect, useMemo, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { MapPin } from "lucide-react";

const BENGALURU_CENTER = [12.9716, 77.5946];

const AREA_COORDS = {
  koramangala: [12.9352, 77.6245],
  indiranagar: [12.9784, 77.6408],
  whitefield: [12.9698, 77.75],
  jayanagar: [12.9308, 77.5838],
  "hsr layout": [12.9121, 77.6446],
  malleshwaram: [13.0035, 77.571],
  "electronic city": [12.8399, 77.677],
  marathahalli: [12.9591, 77.6974],
  "jp nagar": [12.9063, 77.5857],
  "btm layout": [12.9166, 77.6101],
  yelahanka: [13.1007, 77.5963],
  hebbal: [13.0358, 77.597],
  "mg road": [12.9756, 77.6066],
  "ward 12": [12.9352, 77.6245],
  "ward 8": [12.9784, 77.6408],
  "ward 5": [12.9166, 77.6101],
  "ward 3": [12.9308, 77.5838],
};

const CATEGORY_HEX = {
  "Water Supply": "#38bdf8",
  Sanitation: "#10b981",
  Roads: "#ef4444",
  Streetlights: "#eab308",
};

const CLOSED_STATUSES = new Set(["Completed", "Closed", "Verified"]);

function hashJitter(str) {
  let h = 0;
  for (let i = 0; i < str.length; i += 1) {
    h = (h * 31 + str.charCodeAt(i)) | 0;
  }
  const latOff = (((h % 100) / 100) - 0.5) * 0.012;
  const lngOff = ((((h >> 4) % 100) / 100) - 0.5) * 0.012;
  return [latOff, lngOff];
}

function resolveCoords(complaint) {
  const candidates = [complaint.area, complaint.ward, complaint.landmark]
    .filter(Boolean)
    .map((s) => s.toLowerCase());

  let base = null;
  for (const text of candidates) {
    for (const [key, coords] of Object.entries(AREA_COORDS)) {
      if (text.includes(key)) {
        base = coords;
        break;
      }
    }
    if (base) break;
  }

  if (!base) {
    base = BENGALURU_CENTER;
  }
  const [jLat, jLng] = hashJitter(complaint.id || complaint.description || "jsa");
  return [base[0] + jLat, base[1] + jLng];
}

export default function BengaluruCityMap({ complaints, onSelectComplaint }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);

  const activeComplaints = useMemo(
    () => complaints.filter((c) => !CLOSED_STATUSES.has(c.status)),
    [complaints]
  );

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: BENGALURU_CENTER,
      zoom: 11,
      zoomControl: true,
      attributionControl: true,
    });

    L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
      attribution: "&copy; OpenStreetMap &copy; CARTO",
      subdomains: "abcd",
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const group = layerGroupRef.current;
    if (!group) return;

    group.clearLayers();

    for (const c of activeComplaints) {
      const [lat, lng] = resolveCoords(c);
      const color = CATEGORY_HEX[c.category] || "#38bdf8";
      const isUrgent =
        c.severity === "Critical" || c.severity === "High" || (c.inflow_count || 1) >= 2;

      const marker = L.circleMarker([lat, lng], {
        radius: isUrgent ? 11 : 8,
        color,
        weight: isUrgent ? 2.5 : 2,
        opacity: 0.95,
        fillColor: color,
        fillOpacity: isUrgent ? 0.38 : 0.65,
      });

      const areaLabel = c.area || c.ward || "Bengaluru";
      const landmarkHtml = c.landmark ? `<div style="color:#94a3b8;font-size:11px;">Near ${c.landmark}</div>` : "";

      marker.bindPopup(
        `<div style="min-width:190px;font-family:system-ui,sans-serif;">
          <div style="font-weight:700;font-size:12px;color:#0f172a;">${c.id} · ${c.category}</div>
          <div style="font-size:11px;color:#334155;margin-top:2px;"><b>${areaLabel}</b> · ${c.severity} · ${c.status}</div>
          ${landmarkHtml}
          <div style="font-size:11px;color:#475569;margin-top:4px;">${(c.description || "").slice(0, 90)}</div>
        </div>`
      );

      marker.on("click", () => {
        marker.openPopup();
      });
      marker.on("dblclick", () => {
        onSelectComplaint?.(c.id);
      });

      marker.addTo(group);
    }
  }, [activeComplaints, onSelectComplaint]);

  return (
    <section className="hud-tile rounded-3xl overflow-hidden border border-white/10">
      <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between bg-white/[0.02]">
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-cyan-300" />
          <h2 className="font-display font-bold text-sm sm:text-base text-white">
            Bengaluru City Map — Active Issues
          </h2>
        </div>
        <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-[11px] font-mono text-cyan-300">
          {activeComplaints.length} active on map
        </span>
      </div>

      <div ref={containerRef} className="w-full h-[320px] sm:h-[360px] bg-[#0a0f1e] z-0" />

      <div className="px-5 py-3 border-t border-white/10 bg-black/30 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-4">
          {Object.entries(CATEGORY_HEX).map(([cat, hex]) => (
            <span key={cat} className="inline-flex items-center gap-1.5 text-slate-300">
              <span
                className="w-2.5 h-2.5 rounded-full inline-block"
                style={{ backgroundColor: hex }}
              />
              {cat}
            </span>
          ))}
        </div>
        <span className="text-[11px] text-slate-400">
          Click pin for summary · Double-click to open ticket
        </span>
      </div>
    </section>
  );
}
