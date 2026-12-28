import { useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bell, CalendarDays, CarFront, CheckCircle2, Clock3, RefreshCw } from "lucide-react";
import api from "../../api/axios";
import { AuthContext } from "../../Context/AuthContext";
import "./Styles/VehiclePanelDB.css";

interface VehicleRow {
  id: number;
  name: string | null;
  type: string | null;
  registration_no: string | null;
  seating_capacity: number | null;
  status: string | null;
}

interface PendingReq {
  id: number;
  start_date: string;
  end_date: string;
  passenger_count: number;
  vehicle?: { name: string; registration_no: string };
  main_admin?: { name: string };
}

interface BusySched {
  id: number;
  start_date: string;
  end_date: string;
  reason: string;
  vehicle?: { name: string; registration_no: string };
}

const VehiclePanelDB = () => {
  const auth = useContext(AuthContext);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "active" | "inactive">("all");
  const [stats, setStats] = useState({ total_vehicles: 0, active_vehicles: 0, inactive_vehicles: 0, pending_requests: 0 });
  const [vehicles, setVehicles] = useState<VehicleRow[]>([]);
  const [pendingRequests, setPendingRequests] = useState<PendingReq[]>([]);
  const [schedules, setSchedules] = useState<BusySched[]>([]);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get("/vehicle/dashboard");
      if (res.data?.status) {
        setStats(res.data.data.stats);
        setVehicles(res.data.data.vehicles || []);
        setPendingRequests(res.data.data.pending_requests || []);
        setSchedules(res.data.data.schedules || []);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const visibleVehicles = vehicles.filter((v) => {
    if (filter === "all") return true;
    return (v.status || "active").toLowerCase() === filter;
  });

  const statCards = [
    { title: "Total Vehicles", value: stats.total_vehicles, icon: CarFront, pill: "vdb-pill-blue" },
    { title: "Active Fleet", value: stats.active_vehicles, icon: CheckCircle2, pill: "vdb-pill-green" },
    { title: "Inactive", value: stats.inactive_vehicles, icon: Clock3, pill: "vdb-pill-indigo" },
    { title: "Pending Requests", value: stats.pending_requests, icon: Bell, pill: "vdb-pill-orange" },
  ];

  return (
    <div className="vdb-wrap">
      <div className="vdb-topbar">
        <div>
          <h1 className="vdb-title">Vehicle Overview</h1>
          <p className="vdb-sub">Welcome back, {auth?.user?.name || "Partner"} — fleet status, requests &amp; schedules</p>
        </div>
        <div className="vdb-toolbar">
          <button type="button" className="vdb-btn-outline" onClick={load}>
            <RefreshCw size={14} /> Refresh
          </button>
          <Link to="/dashboard/mark-busy" className="vdb-btn-outline">
            <CalendarDays size={14} /> Mark Busy
          </Link>
          <Link to="/dashboard/view-busy" className="vdb-btn-outline">
            <Clock3 size={14} /> View Busy
          </Link>
          <Link to="/dashboard/booking-requests" className="vdb-btn-rzp">
            Booking Requests
          </Link>
        </div>
      </div>

      <div className="vdb-stats-grid">
        {statCards.map((item) => {
          const Icon = item.icon;
          return (
            <div className="vdb-stat-card" key={item.title}>
              <div>
                <span className="vdb-stat-title">{item.title}</span>
                <span className="vdb-stat-val">{loading ? "—" : item.value}</span>
              </div>
              <div className={`vdb-icon-pill ${item.pill}`}>
                <Icon size={18} />
              </div>
            </div>
          );
        })}
      </div>

      <div className="vdb-grid-2">
        <div className="vdb-card">
          <div className="vdb-sec-head">
            <h2 className="vdb-sec-title">Pending Requests ({pendingRequests.length})</h2>
            <Link to="/dashboard/booking-requests" className="vdb-action-link">Manage →</Link>
          </div>
          {loading ? (
            <div className="vdb-empty">Loading...</div>
          ) : pendingRequests.length === 0 ? (
            <div className="vdb-empty">No pending booking requests.</div>
          ) : (
            <div className="vdb-table-wrap">
              <table className="vdb-table">
                <thead>
                  <tr>
                    <th>Vehicle</th>
                    <th>Dates</th>
                    <th>Pax</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {pendingRequests.map((r) => (
                    <tr key={r.id}>
                      <td>
                        <strong>{r.vehicle?.name || "Vehicle"}</strong>
                        <div style={{ fontSize: 11.5, color: "#5b6b7f" }}>{r.vehicle?.registration_no || "—"}</div>
                      </td>
                      <td>{r.start_date.slice(0, 10)} → {r.end_date.slice(0, 10)}</td>
                      <td>{r.passenger_count}</td>
                      <td><Link to="/dashboard/booking-requests" className="vdb-action-link">Review</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="vdb-card">
          <div className="vdb-sec-head">
            <h2 className="vdb-sec-title">Upcoming Busy Schedules ({schedules.length})</h2>
            <Link to="/dashboard/view-busy" className="vdb-action-link">View All →</Link>
          </div>
          {loading ? (
            <div className="vdb-empty">Loading...</div>
          ) : schedules.length === 0 ? (
            <div className="vdb-empty">No upcoming busy schedules.</div>
          ) : (
            <div className="vdb-table-wrap">
              <table className="vdb-table">
                <thead>
                  <tr>
                    <th>Vehicle</th>
                    <th>Dates</th>
                    <th>Reason</th>
                  </tr>
                </thead>
                <tbody>
                  {schedules.map((s) => (
                    <tr key={s.id}>
                      <td>
                        <strong>{s.vehicle?.name || "Vehicle"}</strong>
                        <div style={{ fontSize: 11.5, color: "#5b6b7f" }}>{s.vehicle?.registration_no || "—"}</div>
                      </td>
                      <td>{s.start_date.slice(0, 10)} → {s.end_date.slice(0, 10)}</td>
                      <td><span className="vdb-badge vdb-badge-inactive">{s.reason}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className="vdb-card">
        <div className="vdb-sec-head">
          <h2 className="vdb-sec-title">Your Fleet ({visibleVehicles.length})</h2>
          <div className="vdb-filter-row">
            {(["all", "active", "inactive"] as const).map((f) => (
              <button
                key={f}
                type="button"
                className={`vdb-filter-btn ${filter === f ? "is-active" : ""}`}
                onClick={() => setFilter(f)}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
        {loading ? (
          <div className="vdb-empty">Loading...</div>
        ) : visibleVehicles.length === 0 ? (
          <div className="vdb-empty">No vehicles found.</div>
        ) : (
          <div className="vdb-table-wrap">
            <table className="vdb-table">
              <thead>
                <tr>
                  <th>Vehicle</th>
                  <th>Registration No</th>
                  <th>Type</th>
                  <th>Seats</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {visibleVehicles.map((v) => {
                  const active = (v.status || "active").toLowerCase() === "active";
                  return (
                    <tr key={v.id}>
                      <td><strong>{v.name || "Vehicle"}</strong></td>
                      <td>{v.registration_no || "—"}</td>
                      <td>{v.type || "—"}</td>
                      <td>{v.seating_capacity ?? "—"}</td>
                      <td>
                        <span className={`vdb-badge ${active ? "vdb-badge-active" : "vdb-badge-inactive"}`}>
                          {v.status || "active"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default VehiclePanelDB;
