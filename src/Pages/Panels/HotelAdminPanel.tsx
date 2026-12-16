import { useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BarChart3, Calendar, Building2 } from "lucide-react";
import api from "../../api/axios";
import { AuthContext } from "../../Context/AuthContext";
import "./Styles/AgentPanel.css";

interface HotelPropertyRow {
  id: number;
  name: string;
  city: string;
  state: string;
  room_types_count: number;
  rooms_count: number;
  status: string;
}

const HotelAdminPanel = () => {
  const auth = useContext(AuthContext);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ total_properties: 0, total_room_types: 0, total_rooms: 0, busy_rooms_today: 0 });
  const [properties, setProperties] = useState<HotelPropertyRow[]>([]);

  useEffect(() => {
    api.get("/hotel/dashboard").then((res) => {
      if (res.data?.status) {
        setStats(res.data.data.stats);
        setProperties(res.data.data.properties || []);
      }
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  return (
    <div className="ag-wrap">
      <section className="ag-hero">
        <div>
          <h1 className="ag-hero-title">Welcome, {auth?.user?.name || "Hotel Partner"}</h1>
          <p className="ag-hero-sub">Manage your property rooms, busy schedules, and confirmed bookings.</p>
        </div>
        <div className="ag-quick-row">
          <Link to="/dashboard/bookings" className="ag-fab"><Calendar size={17} /> View Bookings</Link>
          <Link to="/dashboard/hotel/mark-busy" className="ag-tonal-btn">Mark Room Busy</Link>
        </div>
      </section>

      <section className="ag-kpi-grid">
        <div className="ag-kpi">
          <div className="ag-kpi-label">My Properties</div>
          <div className="ag-kpi-val">{loading ? "—" : stats.total_properties}</div>
        </div>
        <div className="ag-kpi">
          <div className="ag-kpi-label">Room Types</div>
          <div className="ag-kpi-val">{loading ? "—" : stats.total_room_types}</div>
        </div>
        <div className="ag-kpi">
          <div className="ag-kpi-label">Total Rooms</div>
          <div className="ag-kpi-val ag-kpi-green">{loading ? "—" : stats.total_rooms}</div>
        </div>
        <div className="ag-kpi">
          <div className="ag-kpi-label">Busy / Booked Today</div>
          <div className="ag-kpi-val ag-kpi-orange">{loading ? "—" : stats.busy_rooms_today}</div>
        </div>
      </section>

      <section className="ag-surface">
        <div className="ag-sec-head">
          <h2 className="ag-sec-title">My Properties</h2>
        </div>
        {loading ? (
          <div style={{ padding: 20, textAlign: "center", color: "#64748b" }}>Loading properties...</div>
        ) : properties.length === 0 ? (
          <div style={{ padding: 20, textAlign: "center", color: "#64748b" }}>No properties assigned to your account yet.</div>
        ) : (
          properties.map((p) => (
            <div key={p.id} className="ag-item">
              <div>
                <div style={{ fontWeight: 700, fontSize: 15, display: "flex", alignItems: "center", gap: 6 }}>
                  <Building2 size={15} /> {p.name}
                </div>
                <div style={{ fontSize: 12.5, color: "#49454f", marginTop: 3 }}>
                  {p.city}, {p.state} • {p.room_types_count} Room Type(s) • {p.rooms_count} Room(s)
                </div>
              </div>
              <Link to={`/dashboard/inventory/analytics/${p.id}`} className="ag-chip-btn">
                <BarChart3 size={14} /> Room Analytics
              </Link>
            </div>
          ))
        )}
      </section>
    </div>
  );
};

export default HotelAdminPanel;
