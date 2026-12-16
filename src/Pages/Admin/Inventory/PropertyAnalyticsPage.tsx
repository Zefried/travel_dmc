import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { CheckCircle2, Clock, XCircle } from "lucide-react";
import api from "../../../api/axios";
import "./PropertyAnalyticsPage.css";

interface BusySchedule {
  id: number;
  start_date: string;
  end_date: string;
  reason: string;
  note: string | null;
}

interface RoomWithSchedules {
  id: number;
  room_no: string;
  status: string;
  busy_schedules?: BusySchedule[];
}

interface RoomTypeWithRooms {
  id: number;
  name: string;
  type: string;
  base_price: string | number | null;
  rooms?: RoomWithSchedules[];
}

interface PropertyAnalyticsData {
  id: number;
  name: string;
  city?: { name: string };
  state?: { name: string };
  room_types?: RoomTypeWithRooms[];
}

type FilterTab = "all" | "available" | "busy" | "about_to_free" | "booked";

const toDateOnly = (isoOrDate: string): string => isoOrDate.slice(0, 10);

const diffDays = (fromDate: string, toDate: string): number => {
  const a = new Date(`${fromDate}T00:00:00`).getTime();
  const b = new Date(`${toDate}T00:00:00`).getTime();
  return Math.round((b - a) / (1000 * 60 * 60 * 24));
};

const PropertyAnalyticsPage = () => {
  const { id } = useParams<{ id: string }>();
  const [property, setProperty] = useState<PropertyAnalyticsData | null>(null);
  const [fromDate, setFromDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [toDate, setToDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().slice(0, 10);
  });
  const [activeTab, setActiveTab] = useState<FilterTab>("all");
  const [modalRoom, setModalRoom] = useState<{ roomNo: string; roomTypeName: string; schedules: BusySchedule[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadAnalytics = async () => {
      if (!id) return;
      setLoading(true);
      setError("");
      try {
        const res = await api.get(`/hotel/properties/${id}`);
        if (res.data?.status) {
          setProperty(res.data.data);
        }
      } catch (err: any) {
        setError(err?.response?.data?.message || "Failed to load room analytics.");
      } finally {
        setLoading(false);
      }
    };

    loadAnalytics();
  }, [id]);

  const roomRows = useMemo(() => {
    if (!property?.room_types) return [];
    const rangeEnd = toDate || fromDate;

    return property.room_types.flatMap((rt) =>
      (rt.rooms || []).map((room) => {
        const overlappingSchedules = (room.busy_schedules || []).filter((s) => {
          const start = toDateOnly(s.start_date);
          const end = toDateOnly(s.end_date);
          return start <= rangeEnd && end >= fromDate;
        });
        const activeSchedule = overlappingSchedules[0];

        let statusKind: "available" | "busy" | "about_to_free" = "available";
        let daysLeft: number | null = null;

        if (activeSchedule) {
          daysLeft = diffDays(fromDate, toDateOnly(activeSchedule.end_date));
          statusKind = daysLeft >= 0 && daysLeft <= 3 ? "about_to_free" : "busy";
        }

        const bookedSchedules = overlappingSchedules.filter((s) => s.reason === "Booking");

        return {
          roomId: room.id,
          roomNo: room.room_no,
          roomTypeName: rt.name,
          basePrice: rt.base_price,
          statusKind,
          daysLeft,
          activeSchedule,
          bookedSchedules,
        };
      })
    );
  }, [property, fromDate, toDate]);

  const counts = useMemo(() => {
    const available = roomRows.filter((r) => r.statusKind === "available").length;
    const aboutToFree = roomRows.filter((r) => r.statusKind === "about_to_free").length;
    const busy = roomRows.filter((r) => r.statusKind === "busy" || r.statusKind === "about_to_free").length;
    const booked = roomRows.filter((r) => r.bookedSchedules.length > 0).length;
    return { total: roomRows.length, available, busy, aboutToFree, booked };
  }, [roomRows]);

  const visibleRows = useMemo(() => {
    if (activeTab === "all") return roomRows;
    if (activeTab === "booked") {
      return roomRows.filter((r) => r.bookedSchedules.length > 0);
    }
    if (activeTab === "busy") {
      return roomRows.filter((r) => r.statusKind === "busy" || r.statusKind === "about_to_free");
    }
    return roomRows.filter((r) => r.statusKind === activeTab);
  }, [roomRows, activeTab]);

  return (
    <div className="pa-container">
      <div className="pa-header">
        <div>
          <h1 className="pa-title">
            {property ? `${property.name} — Room Analytics` : "Room Analytics"}
          </h1>
          {property && (
            <p className="pa-subtitle">
              {property.city?.name}, {property.state?.name} • Live availability, busy & upcoming free rooms
            </p>
          )}
        </div>

        <div className="pa-header-actions">
          <Link to="/dashboard/inventory" className="pa-link">
            ← Back to Inventory
          </Link>
          {property && (
            <Link to={`/dashboard/properties/details/${property.id}`} className="pa-link">
              Property Details →
            </Link>
          )}
        </div>
      </div>

      {loading && <div className="pa-table-card"><p className="pa-empty">Loading analytics...</p></div>}
      {error && <div className="pa-table-card"><p className="pa-empty" style={{ color: "#dc2626" }}>{error}</p></div>}

      {!loading && !error && property && (
        <>
          <div className="pa-kpi-grid">
            <div className="pa-kpi-card">
              <span className="pa-kpi-label">Total Rooms</span>
              <span className="pa-kpi-value">{counts.total}</span>
            </div>
            <div className="pa-kpi-card">
              <span className="pa-kpi-label">Available</span>
              <span className="pa-kpi-value pa-kpi-value--green">{counts.available}</span>
            </div>
            <div className="pa-kpi-card">
              <span className="pa-kpi-label">Busy Now</span>
              <span className="pa-kpi-value pa-kpi-value--red">{counts.busy}</span>
            </div>
            <div className="pa-kpi-card">
              <span className="pa-kpi-label">About to be Free (≤ 3d)</span>
              <span className="pa-kpi-value pa-kpi-value--amber">{counts.aboutToFree}</span>
            </div>
            <div className="pa-kpi-card">
              <span className="pa-kpi-label">Booked (Active &amp; Upcoming)</span>
              <span className="pa-kpi-value" style={{ color: "#1d4ed8" }}>{counts.booked}</span>
            </div>
          </div>

          <div className="pa-toolbar">
            <div className="pa-tabs">
              <button
                type="button"
                className={`pa-tab ${activeTab === "all" ? "active" : ""}`}
                onClick={() => setActiveTab("all")}
              >
                All ({counts.total})
              </button>
              <button
                type="button"
                className={`pa-tab ${activeTab === "available" ? "active" : ""}`}
                onClick={() => setActiveTab("available")}
              >
                Available ({counts.available})
              </button>
              <button
                type="button"
                className={`pa-tab ${activeTab === "busy" ? "active" : ""}`}
                onClick={() => setActiveTab("busy")}
              >
                Busy ({counts.busy})
              </button>
              <button
                type="button"
                className={`pa-tab ${activeTab === "about_to_free" ? "active" : ""}`}
                onClick={() => setActiveTab("about_to_free")}
              >
                About to be Free ({counts.aboutToFree})
              </button>
              <button
                type="button"
                className={`pa-tab ${activeTab === "booked" ? "active" : ""}`}
                onClick={() => setActiveTab("booked")}
              >
                Booked ({counts.booked})
              </button>
            </div>

            <div className="pa-date-wrap" style={{ gap: 8, flexWrap: "wrap" }}>
              <label htmlFor="pa-from-date">From:</label>
              <input
                id="pa-from-date"
                type="date"
                className="pa-date-input"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
              />
              <label htmlFor="pa-to-date">To:</label>
              <input
                id="pa-to-date"
                type="date"
                className="pa-date-input"
                value={toDate}
                min={fromDate}
                onChange={(e) => setToDate(e.target.value)}
              />
            </div>
          </div>

          <div className="pa-table-card">
            {visibleRows.length === 0 ? (
              <p className="pa-empty">No rooms match this filter.</p>
            ) : (
              <div className="pa-table-wrap">
                <table className="pa-table">
                  <thead>
                    <tr>
                      <th>Room No</th>
                      <th>Room Type</th>
                      <th>Base Price</th>
                      <th>Status</th>
                      <th>Schedule / Bookings</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleRows.map((row) => (
                      <tr key={row.roomId}>
                        <td><strong>#{row.roomNo}</strong></td>
                        <td>{row.roomTypeName}</td>
                        <td>{row.basePrice ? `₹${Number(row.basePrice).toLocaleString()}` : "—"}</td>
                        <td>
                          {activeTab === "booked" ? (
                            <span className="pa-badge" style={{ background: "#dbeafe", color: "#1d4ed8" }}>
                              <Clock size={13} /> Booked ({row.bookedSchedules.length})
                            </span>
                          ) : row.statusKind === "available" ? (
                            <span className="pa-badge pa-badge--available">
                              <CheckCircle2 size={13} /> Available ({fromDate} → {toDate})
                            </span>
                          ) : null}
                          {activeTab !== "booked" && row.statusKind === "busy" && (
                            <span className="pa-badge pa-badge--busy">
                              <XCircle size={13} /> Busy ({fromDate} → {toDate})
                            </span>
                          )}
                          {activeTab !== "booked" && row.statusKind === "about_to_free" && (
                            <span className="pa-badge pa-badge--soon">
                              <Clock size={13} />{" "}
                              {row.daysLeft === 0
                                ? "Free Today"
                                : `Free in ${row.daysLeft} day${row.daysLeft === 1 ? "" : "s"}`}
                            </span>
                          )}
                        </td>
                        <td>
                          {(() => {
                            const sched = row.activeSchedule || row.bookedSchedules[0];
                            if (!sched) return "Open";
                            return (
                              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                                <span>{toDateOnly(sched.start_date)} → {toDateOnly(sched.end_date)}</span>
                                {row.bookedSchedules.length > 0 && (
                                  <button
                                    type="button"
                                    className="pa-tab"
                                    style={{ padding: "2px 8px", fontSize: 11 }}
                                    onClick={() => setModalRoom({ roomNo: row.roomNo, roomTypeName: row.roomTypeName, schedules: row.bookedSchedules })}
                                  >
                                    View All ({row.bookedSchedules.length})
                                  </button>
                                )}
                              </div>
                            );
                          })()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {modalRoom && (
            <div style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 20 }} onClick={() => setModalRoom(null)}>
              <div style={{ background: "#fff", borderRadius: 14, padding: 20, maxWidth: 540, width: "100%", border: "1px solid #e2e8f0" }} onClick={(e) => e.stopPropagation()}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                  <h3 style={{ margin: 0, fontSize: 17 }}>Room #{modalRoom.roomNo} ({modalRoom.roomTypeName}) — All Bookings</h3>
                  <button type="button" className="pa-tab" onClick={() => setModalRoom(null)}>Close</button>
                </div>
                {modalRoom.schedules.map((s) => (
                  <div key={s.id} style={{ padding: "10px 12px", border: "1px solid #e2e8f0", borderRadius: 8, marginBottom: 8, background: "#f8fafc", fontSize: 13 }}>
                    <div><strong>{toDateOnly(s.start_date)} → {toDateOnly(s.end_date)}</strong></div>
                    <div style={{ color: "#475569", marginTop: 2 }}>{s.reason}{s.note ? ` • ${s.note}` : ""}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default PropertyAnalyticsPage;
