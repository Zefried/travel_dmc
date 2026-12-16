import { useContext, useEffect, useMemo, useState } from "react";
import { Eye, Trash2, X } from "lucide-react";
import { toast } from "react-hot-toast";
import api from "../../../api/axios";
import { AuthContext } from "../../../Context/AuthContext";
import type { ProposalDraft } from "./proposalTypes";
import { formatAmPm, getStatusPillClass } from "./proposalUtils";
import "./ProposalBuilder.css";

interface BookingRow {
  id: number;
  booking_reference: string;
  payment_mode: string;
  payment_plan: string;
  paid_amount: string | number;
  remaining_amount: string | number;
  special_occasion?: string;
  status: "confirmed" | "partially_paid" | "payment_failed" | "cancelled";
  travelers: { title: string; first_name: string; last_name: string; bed_preference?: string }[];
  contact_info?: { email?: string; phone?: string; city?: string; client_profile?: string; agent_reference?: string };
  agent?: { id: number; name: string; email: string; phone?: string };
  proposal?: {
    id: number;
    reference_code: string;
    title: string;
    start_date: string;
    end_date: string;
    adults?: number;
    children?: number;
    total_nights: number;
    payload?: ProposalDraft;
  };
  hotel_names?: string[];
  allocated_rooms?: string[];
}

const BookingsPage = () => {
  const auth = useContext(AuthContext);
  const isAdmin = auth?.user?.role === "admin";
  const [bookings, setBookings] = useState<BookingRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [viewLimit, setViewLimit] = useState<"latest5" | "all">("latest5");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [search, setSearch] = useState("");
  const [selectedBooking, setSelectedBooking] = useState<BookingRow | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  useEffect(() => {
    api.get("/bookings").then((res) => {
      setBookings(res.data?.data || []);
    }).catch(() => toast.error("Failed to load bookings.")).finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const rows = bookings.filter((b) => {
      if (statusFilter !== "all" && b.status !== statusFilter) return false;
      const start = b.proposal?.start_date?.slice(0, 10) || "";
      if (fromDate && start && start < fromDate) return false;
      if (toDate && start && start > toDate) return false;
      if (!q) return true;
      const clientNames = (b.travelers || []).map((t) => `${t.first_name} ${t.last_name}`).join(" ").toLowerCase();
      return (
        b.booking_reference.toLowerCase().includes(q) ||
        (b.agent?.name || "").toLowerCase().includes(q) ||
        (b.hotel_names || []).join(" ").toLowerCase().includes(q) ||
        clientNames.includes(q)
      );
    });
    return viewLimit === "latest5" ? rows.slice(0, 5) : rows;
  }, [bookings, statusFilter, viewLimit, fromDate, toDate, search]);

  const handleDeleteBooking = async (b: BookingRow) => {
    if (!window.confirm(`Are you sure you want to delete booking ${b.booking_reference}? This will release allocated rooms and remove its follow-up.`)) {
      return;
    }
    try {
      await api.delete(`/admin/bookings/${b.id}`);
      setBookings((prev) => prev.filter((x) => x.id !== b.id));
      if (selectedBooking?.id === b.id) setSelectedBooking(null);
      toast.success("Booking deleted.");
    } catch {
      toast.error("Failed to delete booking.");
    }
  };

  const handleStatusChange = async (b: BookingRow, status: "confirmed" | "payment_failed" | "cancelled") => {
    if (!window.confirm(`Update booking ${b.booking_reference} to ${status.replace("_", " ")}?`)) return;
    setUpdatingStatus(true);
    try {
      const res = await api.patch(`/admin/bookings/${b.id}/status`, { status });
      const nextStatus = res.data?.data?.status || status;
      setBookings((prev) => prev.map((x) => (x.id === b.id ? { ...x, status: nextStatus } : x)));
      setSelectedBooking((prev) => (prev && prev.id === b.id ? { ...prev, status: nextStatus } : prev));
      toast.success(res.data?.message || "Status updated.");
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg || "Failed to update status.");
    } finally {
      setUpdatingStatus(false);
    }
  };

  return (
    <div className="prop-container">
      <div className="prop-header">
        <div>
          <h1 className="prop-title">Bookings</h1>
          <p className="prop-subtitle">Overview of confirmed and partial bookings across hotels, rooms, and activities.</p>
        </div>
      </div>

      <div className="prop-config-card">
        <div style={{ display: "flex", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
          <button type="button" className={viewLimit === "latest5" ? "prop-btn-primary" : "prop-btn-secondary"} style={{ padding: "5px 11px", fontSize: 12 }} onClick={() => setViewLimit("latest5")}>
            Latest 5
          </button>
          <button type="button" className={viewLimit === "all" ? "prop-btn-primary" : "prop-btn-secondary"} style={{ padding: "5px 11px", fontSize: 12 }} onClick={() => setViewLimit("all")}>
            All Bookings ({bookings.length})
          </button>
        </div>
        <div className="prop-config-grid">
          <div className="prop-field">
            <label className="prop-label">Search</label>
            <input className="prop-input" placeholder="Booking ref, agent, hotel, client..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <div className="prop-field">
            <label className="prop-label">Status</label>
            <select className="prop-input" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">All ({bookings.length})</option>
              <option value="confirmed">Confirmed</option>
              <option value="partially_paid">Partially Paid</option>
              <option value="payment_failed">Payment Failed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
          <div className="prop-field">
            <label className="prop-label">From Date</label>
            <input type="date" className="prop-input" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          </div>
          <div className="prop-field">
            <label className="prop-label">To Date</label>
            <input type="date" className="prop-input" value={toDate} min={fromDate} onChange={(e) => setToDate(e.target.value)} />
          </div>
        </div>
      </div>

      {loading ? (
        <div className="prop-empty">Loading bookings...</div>
      ) : filtered.length === 0 ? (
        <div className="prop-empty">No bookings found.</div>
      ) : (
        <div className="prop-card" style={{ overflowX: "auto" }}>
          <table className="acti-preview-table">
            <thead>
              <tr>
                <th>Booking</th>
                <th>Agent</th>
                <th>Dates &amp; Nights</th>
                <th>Paid / Due</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((b) => (
                <tr key={b.id}>
                  <td>
                    <strong>{b.booking_reference}</strong>
                    <div style={{ fontSize: 11.5, color: "#64748b" }}>{b.proposal?.title || b.proposal?.reference_code}</div>
                  </td>
                  <td>
                    <strong>{b.agent?.name || "—"}</strong>
                    <div style={{ fontSize: 11.5, color: "#64748b" }}>{b.agent?.email}</div>
                  </td>
                  <td>
                    <div>{b.proposal?.start_date?.slice(0, 10) || "—"} → {b.proposal?.end_date?.slice(0, 10) || "—"}</div>
                    <div style={{ fontSize: 11.5, color: "#64748b" }}>
                      {b.proposal?.total_nights ?? 1}N / {(b.proposal?.total_nights ?? 1) + 1}D
                    </div>
                  </td>
                  <td>
                    <strong style={{ color: "#15803d" }}>₹{Number(b.paid_amount).toLocaleString()}</strong>
                    {Number(b.remaining_amount) > 0 && (
                      <div style={{ fontSize: 11.5, color: "#b45309" }}>Due: ₹{Number(b.remaining_amount).toLocaleString()}</div>
                    )}
                  </td>
                  <td><span className={getStatusPillClass(b.status)}>{b.status.replace("_", " ")}</span></td>
                  <td>
                    <div style={{ display: "flex", gap: 6 }}>
                      <button type="button" className="prop-btn-secondary" style={{ padding: "5px 10px", fontSize: 12 }} onClick={() => setSelectedBooking(b)}>
                        <Eye size={13} /> View
                      </button>
                      {isAdmin && (
                        <button type="button" className="prop-btn-danger" style={{ padding: "5px 8px" }} title="Delete Booking" onClick={() => handleDeleteBooking(b)}>
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selectedBooking && (
        <div className="prop-overlay" onClick={() => setSelectedBooking(null)}>
          <div className="prop-modal" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 18 }}>{selectedBooking.booking_reference} • {selectedBooking.proposal?.title}</h2>
                <div style={{ fontSize: 12, color: "#64748b", marginTop: 4, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <span>{selectedBooking.proposal?.total_nights ?? 1} Nights / {(selectedBooking.proposal?.total_nights ?? 1) + 1} Days • Pay {selectedBooking.payment_mode.toUpperCase()}</span>
                  <span className={getStatusPillClass(selectedBooking.status)}>{selectedBooking.status.replace("_", " ")}</span>
                </div>
              </div>
              <button type="button" className="prop-btn-secondary" onClick={() => setSelectedBooking(null)}><X size={14} /></button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, fontSize: 13, background: "#f8fafc", padding: 12, borderRadius: 10, border: "1px solid #e2e8f0" }}>
              <div><strong>Agent:</strong> {selectedBooking.agent?.name} ({selectedBooking.agent?.email})</div>
              <div><strong>Contact:</strong> {selectedBooking.contact_info?.phone || "—"} • {selectedBooking.contact_info?.city || "—"}</div>
              <div><strong>Paid:</strong> ₹{Number(selectedBooking.paid_amount).toLocaleString()}</div>
              <div><strong>Remaining Due:</strong> ₹{Number(selectedBooking.remaining_amount).toLocaleString()}</div>
              <div style={{ gridColumn: "1 / -1" }}>
                <strong>Travelers:</strong> {(selectedBooking.travelers || []).map((t) => `${t.title} ${t.first_name} ${t.last_name}`).join(", ") || "—"}
              </div>
            </div>

            <h4 style={{ margin: "14px 0 8px", fontSize: 14 }}>Hotels &amp; Allocated Rooms</h4>
            {(selectedBooking.proposal?.payload?.stops || []).map((s, idx) => (
              <div key={s.uid || idx} className="prop-act-row">
                <div>
                  <strong>{s.hotelName || s.cityName}</strong> ({s.nights}N)
                  <div style={{ fontSize: 12, color: "#64748b" }}>{s.roomName || "Standard Room"} • {s.mealName || "Room Only"}</div>
                </div>
                <span className="prop-day-badge">
                  Rooms: {(selectedBooking.allocated_rooms || []).length > 0 ? selectedBooking.allocated_rooms?.join(", ") : "Unassigned"}
                </span>
              </div>
            ))}

            <h4 style={{ margin: "14px 0 8px", fontSize: 14 }}>Scheduled Activities</h4>
            {Object.entries(selectedBooking.proposal?.payload?.dayActivities || {}).flatMap(([day, acts]) =>
              acts.map((a) => (
                <div key={a.uid} className="prop-act-row">
                  <span><strong>Day {day}:</strong> {a.name} ({formatAmPm(a.startTime)}–{formatAmPm(a.endTime)})</span>
                  <span style={{ fontSize: 12, color: "#64748b" }}>{a.transferName || "No transfer"}</span>
                </div>
              ))
            ).length === 0 && <div style={{ fontSize: 12.5, color: "#64748b" }}>No activities scheduled.</div>}

            {isAdmin && selectedBooking.status !== "cancelled" && (
              <div style={{ marginTop: 16, paddingTop: 12, borderTop: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                <span style={{ fontSize: 12.5, fontWeight: 600, color: "#475569" }}>Admin Status Action:</span>
                <div style={{ display: "flex", gap: 8 }}>
                  {selectedBooking.status !== "confirmed" && (
                    <button type="button" className="prop-btn-primary" disabled={updatingStatus} onClick={() => handleStatusChange(selectedBooking, "confirmed")}>
                      Mark Confirmed
                    </button>
                  )}
                  {selectedBooking.status !== "payment_failed" && (
                    <button type="button" className="prop-btn-danger" disabled={updatingStatus} onClick={() => handleStatusChange(selectedBooking, "payment_failed")}>
                      Payment Failed
                    </button>
                  )}
                  <button type="button" className="prop-btn-danger" disabled={updatingStatus} onClick={() => handleStatusChange(selectedBooking, "cancelled")}>
                    Cancel Booking
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default BookingsPage;
