import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Ban, Send, X } from "lucide-react";
import { toast } from "react-hot-toast";
import Axios from "../../../../api/axios";
import "./RequestBookingStatus.css";

interface BookingRequest {
  id: number;
  vehicle_id: number;
  start_date: string;
  end_date: string;
  passenger_count: number;
  requested_price: number | null;
  note: string | null;
  rejection_note: string | null;
  status: "pending" | "accepted" | "rejected" | "cancelled";
  vehicle?: { id: number; name: string; registration_no: string; type: string };
  vehicle_admin?: { id: number; name: string; phone: string; email: string };
}

interface ReplacementVehicle {
  id: number;
  name: string;
  type: string;
  model: string | null;
  registration_no: string;
  seating_capacity: number;
  vehicle_admin?: { id: number; name: string; phone?: string };
}

type StatusFilter = "all" | "pending" | "accepted" | "rejected" | "cancelled";

const RequestBookingStatus = () => {
  const [requests, setRequests] = useState<BookingRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [search, setSearch] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [cancelTarget, setCancelTarget] = useState<BookingRequest | null>(null);
  const [cancellationNote, setCancellationNote] = useState("");
  const [cancelling, setCancelling] = useState(false);

  const [replacementContext, setReplacementContext] = useState<BookingRequest | null>(null);
  const [replacementVehicles, setReplacementVehicles] = useState<ReplacementVehicle[]>([]);
  const [requestingVehicleId, setRequestingVehicleId] = useState<number | null>(null);

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const res = await Axios.get("/admin/vehicles/booking-requests/status");
      if (res.data?.status) setRequests(res.data.data || []);
    } catch {
      toast.error("Failed to load booking statuses.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const counts = useMemo(() => {
    const map = { all: requests.length, pending: 0, accepted: 0, rejected: 0, cancelled: 0 };
    requests.forEach((r) => {
      map[r.status] = (map[r.status] || 0) + 1;
    });
    return map;
  }, [requests]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return requests.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (startDate && r.end_date.slice(0, 10) < startDate) return false;
      if (endDate && r.start_date.slice(0, 10) > endDate) return false;
      if (!q) return true;
      return (
        (r.vehicle?.name || "").toLowerCase().includes(q) ||
        (r.vehicle?.registration_no || "").toLowerCase().includes(q) ||
        (r.vehicle_admin?.name || "").toLowerCase().includes(q)
      );
    });
  }, [requests, statusFilter, search, startDate, endDate]);

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      const res = await Axios.patch(`/admin/vehicles/booking-requests/${cancelTarget.id}/cancel`, {
        cancellation_note: cancellationNote.trim() || null,
      });
      if (res.data?.status) {
        const updated: BookingRequest = res.data.data;
        setRequests((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
        toast.success("Booking request cancelled.");
        setReplacementContext(updated);
        setReplacementVehicles(res.data.replacement_vehicles || []);
        setCancelTarget(null);
        setCancellationNote("");
      }
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg || "Failed to cancel booking request.");
    } finally {
      setCancelling(false);
    }
  };

  const handleRequestReplacement = async (vehicleId: number) => {
    if (!replacementContext) return;
    setRequestingVehicleId(vehicleId);
    try {
      const res = await Axios.post("/admin/vehicles/booking-requests", {
        vehicle_id: vehicleId,
        start_date: replacementContext.start_date.slice(0, 10),
        end_date: replacementContext.end_date.slice(0, 10),
        passenger_count: replacementContext.passenger_count,
        requested_price: replacementContext.requested_price,
        note: `Replacement for cancelled booking #${replacementContext.id}`,
      });
      if (res.data?.status) {
        toast.success("Replacement booking request sent!");
        setReplacementContext(null);
        setReplacementVehicles([]);
        fetchRequests();
      }
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg || "Failed to send replacement request.");
    } finally {
      setRequestingVehicleId(null);
    }
  };

  return (
    <div className="vbs-container">
      <div className="vbs-header">
        <div>
          <h1 className="vbs-title">Vehicle Booking Status</h1>
          <p className="vbs-subtitle">Track pending, accepted, rejected, and cancelled vehicle booking requests.</p>
        </div>
        <Link to="/dashboard/request-vehicle-booking" className="vbs-btn-primary">
          <Plus size={15} /> Request Booking
        </Link>
      </div>

      <div className="vbs-filter-card">
        <div className="vbs-tabs">
          {(["all", "pending", "accepted", "rejected", "cancelled"] as StatusFilter[]).map((s) => (
            <button
              key={s}
              type="button"
              className={`vbs-tab ${statusFilter === s ? "vbs-tab-active" : ""}`}
              onClick={() => setStatusFilter(s)}
            >
              {s.charAt(0).toUpperCase() + s.slice(1)} ({counts[s]})
            </button>
          ))}
        </div>

        <div className="vbs-filter-row">
          <div className="vbs-field">
            <label className="vbs-label">Search Vehicle / Owner</label>
            <input className="vbs-input" placeholder="Name, reg no, owner..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <div className="vbs-field">
            <label className="vbs-label">From Date</label>
            <input type="date" className="vbs-input" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </div>
          <div className="vbs-field">
            <label className="vbs-label">To Date</label>
            <input type="date" className="vbs-input" value={endDate} min={startDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>
          {(search || startDate || endDate || statusFilter !== "all") && (
            <button
              type="button"
              className="vbs-btn-secondary"
              style={{ height: 36 }}
              onClick={() => { setSearch(""); setStartDate(""); setEndDate(""); setStatusFilter("all"); }}
            >
              Clear Filters
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="vbs-empty">Loading booking requests...</div>
      ) : filtered.length === 0 ? (
        <div className="vbs-empty">No booking requests match your filters.</div>
      ) : (
        <div className="vbs-grid">
          {filtered.map((req) => (
            <article key={req.id} className="vbs-card">
              <div className="vbs-card-head">
                <div>
                  <h3 className="vbs-card-title">{req.vehicle?.name || `Vehicle #${req.vehicle_id}`}</h3>
                  <div className="vbs-card-reg">
                    {req.vehicle?.registration_no || "—"} {req.vehicle?.type ? `• ${req.vehicle.type}` : ""}
                  </div>
                </div>
                <span className={`vbs-status vbs-status-${req.status}`}>{req.status}</span>
              </div>

              <div className="vbs-meta">
                <span><strong>Dates:</strong> {req.start_date.slice(0, 10)} → {req.end_date.slice(0, 10)}</span>
                <span><strong>Passengers:</strong> {req.passenger_count}</span>
                <span><strong>Owner:</strong> {req.vehicle_admin?.name || "—"}</span>
                <span><strong>Offered:</strong> {req.requested_price != null ? `₹${Number(req.requested_price).toLocaleString()}` : "—"}</span>
              </div>

              {req.note && <div className="vbs-note"><strong>Note:</strong> {req.note}</div>}
              {req.rejection_note && (
                <div className="vbs-note vbs-note-warn">
                  <strong>{req.status === "cancelled" ? "Cancellation Reason" : "Rejection Reason"}:</strong> {req.rejection_note}
                </div>
              )}

              <div className="vbs-card-footer">
                <span style={{ fontSize: 12, color: "#64748b" }}>Request #{req.id}</span>
                {(req.status === "pending" || req.status === "accepted") && (
                  <button type="button" className="vbs-btn-danger" onClick={() => { setCancelTarget(req); setCancellationNote(""); }}>
                    <Ban size={13} /> Cancel Booking
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {cancelTarget && (
        <div className="vbs-overlay" onClick={() => setCancelTarget(null)}>
          <div className="vbs-modal" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <h2 style={{ margin: 0, fontSize: 18 }}>Cancel Booking #{cancelTarget.id}</h2>
              <button type="button" className="vbs-btn-secondary" onClick={() => setCancelTarget(null)}><X size={14} /></button>
            </div>
            <p style={{ fontSize: 13, color: "#475569", margin: "0 0 12px" }}>
              Cancelling <strong>{cancelTarget.vehicle?.name}</strong> ({cancelTarget.start_date.slice(0, 10)} → {cancelTarget.end_date.slice(0, 10)}).
            </p>
            <textarea
              className="vbs-input"
              rows={3}
              placeholder="Optional cancellation reason..."
              value={cancellationNote}
              onChange={(e) => setCancellationNote(e.target.value)}
            />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 14 }}>
              <button type="button" className="vbs-btn-secondary" onClick={() => setCancelTarget(null)}>Keep Booking</button>
              <button type="button" className="vbs-btn-danger" disabled={cancelling} onClick={handleConfirmCancel}>
                {cancelling ? "Cancelling..." : "Confirm Cancel"}
              </button>
            </div>
          </div>
        </div>
      )}

      {replacementContext && (
        <div className="vbs-overlay" onClick={() => setReplacementContext(null)}>
          <div className="vbs-modal" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <h2 style={{ margin: 0, fontSize: 18 }}>Available Replacement Vehicles</h2>
              <button type="button" className="vbs-btn-secondary" onClick={() => setReplacementContext(null)}><X size={14} /></button>
            </div>
            <p style={{ fontSize: 13, color: "#64748b", margin: 0 }}>
              For {replacementContext.start_date.slice(0, 10)} → {replacementContext.end_date.slice(0, 10)} ({replacementContext.passenger_count} passengers):
            </p>
            {replacementVehicles.length === 0 ? (
              <div className="vbs-empty" style={{ marginTop: 12 }}>No available replacement vehicles found for these dates.</div>
            ) : (
              replacementVehicles.map((v) => (
                <div key={v.id} className="vbs-rep-row">
                  <div>
                    <strong>{v.name}</strong> ({v.type}) • {v.registration_no}
                    <div style={{ fontSize: 12, color: "#64748b" }}>Seats: {v.seating_capacity} • Owner: {v.vehicle_admin?.name || "—"}</div>
                  </div>
                  <button
                    type="button"
                    className="vbs-btn-primary"
                    disabled={requestingVehicleId === v.id}
                    onClick={() => handleRequestReplacement(v.id)}
                  >
                    <Send size={13} /> {requestingVehicleId === v.id ? "Sending..." : "Request"}
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default RequestBookingStatus;
