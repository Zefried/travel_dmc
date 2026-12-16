import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Building2, BedDouble, DoorOpen, Compass, Car, Users, CalendarCheck, IndianRupee, Calendar } from "lucide-react";
import api from "../../api/axios";
import "./Styles/AdminPanel.css";

interface AdminStats {
  total_properties: number;
  total_room_types: number;
  total_rooms: number;
  total_activities: number;
  total_vehicles: number;
  hotel_admins: number;
  total_bookings: number;
  pending_followup_due: number;
}

interface RecentProperty {
  id: number;
  name: string;
  city: string;
  country: string;
  room_types_count: number;
  rooms_count: number;
  status: string;
}

const AdminPanel = () => {
  const navigate = useNavigate();
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [recentProperties, setRecentProperties] = useState<RecentProperty[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (fromDate) params.set("from_date", fromDate);
    if (toDate) params.set("to_date", toDate);
    const qs = params.toString() ? `?${params.toString()}` : "";

    api.get(`/admin/dashboard${qs}`).then((res) => {
      if (res.data?.status) {
        setStats(res.data.data.stats);
        setRecentProperties(res.data.data.recent_properties || []);
      }
    }).catch(() => {}).finally(() => setLoading(false));
  }, [fromDate, toDate]);

  const statCards = [
    { title: "Total Properties", value: stats?.total_properties ?? 0, icon: Building2, pill: "adm-pill-blue" },
    { title: "Room Types", value: stats?.total_room_types ?? 0, icon: BedDouble, pill: "adm-pill-indigo" },
    { title: "Total Rooms", value: stats?.total_rooms ?? 0, icon: DoorOpen, pill: "adm-pill-blue" },
    { title: "Activities", value: stats?.total_activities ?? 0, icon: Compass, pill: "adm-pill-indigo" },
    { title: "Vehicles", value: stats?.total_vehicles ?? 0, icon: Car, pill: "adm-pill-blue" },
    { title: "Hotel Admins", value: stats?.hotel_admins ?? 0, icon: Users, pill: "adm-pill-indigo" },
    { title: "Bookings", value: stats?.total_bookings ?? 0, icon: CalendarCheck, pill: "adm-pill-green" },
    { title: "Pending Due", value: `₹${Number(stats?.pending_followup_due ?? 0).toLocaleString()}`, icon: IndianRupee, pill: "adm-pill-orange" },
  ];

  return (
    <div className="adm-wrap">
      <div className="adm-topbar">
        <div>
          <h1 className="adm-title">Overview</h1>
          <p className="adm-sub">Live inventory, bookings, fleet &amp; payment summary</p>
        </div>
        <div className="adm-toolbar">
          <div className="adm-cal-box">
            <Calendar size={14} color="#2b83ea" />
            <input type="date" className="adm-cal-input" value={fromDate} onChange={(e) => setFromDate(e.target.value)} title="From Date" />
            <span>→</span>
            <input type="date" className="adm-cal-input" value={toDate} min={fromDate} onChange={(e) => setToDate(e.target.value)} title="To Date" />
            {(fromDate || toDate) && (
              <button type="button" style={{ border: "none", background: "none", color: "#2b83ea", fontWeight: 600, cursor: "pointer", fontSize: 12 }} onClick={() => { setFromDate(""); setToDate(""); }}>
                Reset
              </button>
            )}
          </div>
          <button type="button" className="adm-btn-outline" onClick={() => navigate("/dashboard/bookings")}>Bookings</button>
          <button type="button" className="adm-btn-outline" onClick={() => navigate("/dashboard/payment-followups")}>Follow-ups</button>
          <button type="button" className="adm-btn-rzp" onClick={() => navigate("/dashboard/proposals/create")}>+ Create Proposal</button>
        </div>
      </div>

      <div className="adm-stats-grid">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <div className="adm-stat-card" key={stat.title}>
              <div>
                <span className="adm-stat-title">{stat.title}</span>
                <span className="adm-stat-val">{loading ? "—" : stat.value}</span>
              </div>
              <div className={`adm-icon-pill ${stat.pill}`}>
                <Icon size={18} />
              </div>
            </div>
          );
        })}
      </div>

      <div className="adm-card">
        <div className="adm-sec-head">
          <h2 className="adm-sec-title">Recent Properties</h2>
          <button type="button" className="adm-btn-outline" onClick={() => navigate("/dashboard/inventory")}>
            View All Properties →
          </button>
        </div>

        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Property</th>
                <th>City</th>
                <th>Country</th>
                <th>Room Types</th>
                <th>Rooms</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} style={{ textAlign: "center" }}>Loading...</td></tr>
              ) : recentProperties.length === 0 ? (
                <tr><td colSpan={8} style={{ textAlign: "center" }}>No properties added yet.</td></tr>
              ) : (
                recentProperties.map((item) => (
                  <tr key={item.id}>
                    <td><strong>#{item.id}</strong></td>
                    <td><strong>{item.name}</strong></td>
                    <td>{item.city}</td>
                    <td>{item.country}</td>
                    <td>{item.room_types_count}</td>
                    <td>{item.rooms_count}</td>
                    <td>
                      <span className={`adm-badge ${item.status.toLowerCase() === "active" ? "adm-badge-active" : "adm-badge-inactive"}`}>
                        {item.status}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="adm-action-btn"
                        onClick={() => navigate(`/dashboard/properties/details/${item.id}`)}
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminPanel;
