import { useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Bell, CalendarDays, CarFront, CheckCircle2, Clock3, RefreshCw } from "lucide-react";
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
  const [filter, setFilter] = useState<"All" | "active" | "inactive">("All");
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
    if (filter === "All") return true;
    return (v.status || "active").toLowerCase() === filter;
  });

  const statCards = [
    { label: "Total vehicles", value: stats.total_vehicles, detail: "Across your fleet", icon: CarFront, tone: "blue" },
    { label: "Active", value: stats.active_vehicles, detail: "Ready for assignments", icon: CheckCircle2, tone: "green" },
    { label: "Inactive", value: stats.inactive_vehicles, detail: "Needs attention", icon: Clock3, tone: "amber" },
    { label: "Pending requests", value: stats.pending_requests, detail: "Waiting for response", icon: Bell, tone: "orange" },
  ];

  return (
    <div className="vdb">
      <div className="vdb__shell">
        <header className="vdb__hero">
          <div className="vdb__hero-main">
            <span className="vdb__pill">Fleet Operations</span>
            <h1 className="vdb__title">Welcome back, {auth?.user?.name || "Partner"}</h1>
            <p className="vdb__subtitle">Live overview of your fleet, booking requests, and busy schedules.</p>
          </div>
          <div className="vdb__hero-actions">
            <button type="button" className="vdb__btn vdb__btn--outline" onClick={load}>
              <RefreshCw size={15} /> Refresh
            </button>
            <Link to="/dashboard/booking-requests" className="vdb__btn vdb__btn--primary">
              Requests <ArrowRight size={15} />
            </Link>
          </div>
        </header>

        <section className="vdb__stats">
          {statCards.map((item) => {
            const Icon = item.icon;
            return (
              <article key={item.label} className={`vdb__stat vdb__stat--${item.tone}`}>
                <div className="vdb__stat-top">
                  <span className="vdb__stat-label">{item.label}</span>
                  <span className={`vdb__stat-icon vdb__stat-icon--${item.tone}`}><Icon size={17} /></span>
                </div>
                <strong className="vdb__stat-value">{loading ? "—" : item.value}</strong>
                <span className="vdb__stat-detail">{item.detail}</span>
              </article>
            );
          })}
        </section>

        <section className="vdb__main-grid">
          <article className="vdb__card">
            <div className="vdb__section-header">
              <div>
                <p className="vdb__eyebrow">Today &amp; Upcoming</p>
                <h2 className="vdb__section-title">Busy Schedules <span>{schedules.length}</span></h2>
              </div>
              <Link to="/dashboard/view-busy" className="vdb__link-btn">View All</Link>
            </div>
            {schedules.length === 0 ? (
              <div className="vdb__empty"><p className="vdb__empty-title">No upcoming busy schedules</p></div>
            ) : (
              <div className="vdb__timeline">
                {schedules.map((s) => (
                  <div key={s.id} className="vdb__timeline-item">
                    <div className="vdb__time-chip">{s.start_date.slice(0, 10)} → {s.end_date.slice(0, 10)}</div>
                    <div className="vdb__timeline-content">
                      <strong>{s.vehicle?.name || "Vehicle"}</strong>
                      <span>{s.reason} • {s.vehicle?.registration_no}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </article>

          <article className="vdb__card">
            <div className="vdb__section-header">
              <div>
                <p className="vdb__eyebrow">Pending Approvals</p>
                <h2 className="vdb__section-title">Booking Requests <span>{pendingRequests.length}</span></h2>
              </div>
              <Link to="/dashboard/booking-requests" className="vdb__link-btn">Manage</Link>
            </div>
            {pendingRequests.length === 0 ? (
              <div className="vdb__empty"><p className="vdb__empty-title">No pending requests</p></div>
            ) : (
              <div className="vdb__requests">
                {pendingRequests.map((r) => (
                  <div key={r.id} className="vdb__request-row">
                    <div>
                      <strong>{r.vehicle?.name || "Vehicle"}</strong>
                      <span>{r.start_date.slice(0, 10)} → {r.end_date.slice(0, 10)} • {r.passenger_count} Pax</span>
                      <small>Requested by {r.main_admin?.name || "Admin"}</small>
                    </div>
                    <Link to="/dashboard/booking-requests" className="vdb__link-btn">Review</Link>
                  </div>
                ))}
              </div>
            )}
          </article>
        </section>

        <article className="vdb__card">
          <div className="vdb__section-header">
            <div>
              <p className="vdb__eyebrow">Fleet</p>
              <h2 className="vdb__section-title">Your Vehicles <span>{visibleVehicles.length}</span></h2>
            </div>
            <div style={{ display: "flex", gap: 6 }}>
              {(["All", "active", "inactive"] as const).map((f) => (
                <button key={f} type="button" className={`vdb__filter ${filter === f ? "is-active" : ""}`} onClick={() => setFilter(f)}>
                  {f}
                </button>
              ))}
            </div>
          </div>
          {visibleVehicles.length === 0 ? (
            <div className="vdb__empty"><p className="vdb__empty-title">No vehicles found</p></div>
          ) : (
            <div className="vdb__fleet">
              {visibleVehicles.map((v) => (
                <div key={v.id} className="vdb__fleet-row">
                  <div>
                    <strong>{v.name || "Vehicle"}</strong>
                    <span>{v.registration_no || "—"} • {v.seating_capacity ?? "—"} seats • {v.type || "—"}</span>
                  </div>
                  <span className={`vdb__status vdb__status--${(v.status || "active").toLowerCase() === "active" ? "green" : "amber"}`}>
                    {v.status || "active"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </article>

        <section className="vdb__quick-links" style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link to="/dashboard/mark-busy" className="vdb__btn vdb__btn--outline"><CalendarDays size={15} /> Mark Busy</Link>
          <Link to="/dashboard/view-busy" className="vdb__btn vdb__btn--outline"><Clock3 size={15} /> View Busy</Link>
        </section>
      </div>
    </div>
  );
};

export default VehiclePanelDB;
