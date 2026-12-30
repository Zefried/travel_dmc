import { useContext, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Printer, Edit3, CheckCircle2, ChevronDown, ChevronUp } from "lucide-react";
import { toast } from "react-hot-toast";
import api from "../../../api/axios";
import { AuthContext } from "../../../Context/AuthContext";
import type { ProposalDraft } from "./proposalTypes";
import { addDays, formatAmPm, formatDisplayDate, getStatusPillClass } from "./proposalUtils";
import { downloadBookingBillPdf, downloadProposalPdf, getSacCodeForProposal } from "./proposalPdf";
import "./ProposalBuilder.css";

interface ExistingBooking {
  id: number;
  booking_reference: string;
  payment_mode: string;
  net_amount: string | number;
  markup_amount: string | number;
  paid_amount: string | number;
  remaining_amount: string | number;
  status: string;
  travelers?: { title: string; first_name: string; last_name: string }[];
  contact_info?: { email?: string; phone?: string; city?: string };
}

interface ProposalDetail {
  id: number;
  reference_code: string;
  title: string;
  customer_name: string | null;
  customer_type: string | null;
  estimated_booking_date: string | null;
  flights_booked: boolean;
  markup_type: "percentage" | "flat";
  markup_value: string | number;
  start_date: string;
  end_date: string;
  adults: number;
  children: number;
  total_nights: number;
  net_price: string | number;
  gross_price: string | number;
  total_price: string | number;
  per_adult_price: string | number;
  status: string;
  payload: ProposalDraft;
  bookings?: ExistingBooking[];
}

const ProposalDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const auth = useContext(AuthContext);
  const isCustomer = auth?.user?.role === "user";
  const [proposal, setProposal] = useState<ProposalDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"itinerary" | "inclusions" | "policies">("itinerary");
  const [expandedDays, setExpandedDays] = useState<Record<number, boolean>>({ 1: true });
  const [editingMarkup, setEditingMarkup] = useState(false);
  const [markupType, setMarkupType] = useState<"percentage" | "flat">("percentage");
  const [markupVal, setMarkupVal] = useState("0");

  useEffect(() => {
    api.get(`/proposals/${id}`).then((res) => {
      const p = res.data?.data as ProposalDetail;
      setProposal(p);
      setMarkupType(p.markup_type || "percentage");
      setMarkupVal(String(p.markup_value ?? 0));
    }).catch(() => toast.error("Failed to load proposal.")).finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="prop-container"><div className="prop-empty">Loading proposal...</div></div>;
  if (!proposal) return <div className="prop-container"><div className="prop-empty">Proposal not found.</div></div>;

  const draft = proposal.payload || ({ stops: [], dayActivities: {}, dayOverrides: {} } as ProposalDraft);
  const stops = draft.stops || [];
  const totalDays = (proposal.total_nights || 1) + 1;
  const net = Number(proposal.net_price || proposal.total_price || 0);
  const gross = Number(proposal.gross_price || proposal.total_price || 0);
  const markupAmt = Math.max(0, gross - net);
  const activeBooking = proposal.bookings?.find((b) => b.status === "confirmed" || b.status === "partially_paid");
  const isConfirmed = proposal.status === "confirmed" && Boolean(activeBooking);

  const handleUpdateMarkup = async () => {
    try {
      const res = await api.patch(`/proposals/${proposal.id}/markup`, {
        markup_type: markupType,
        markup_value: Math.max(0, Number(markupVal) || 0),
      });
      setProposal(res.data?.data);
      setEditingMarkup(false);
      toast.success("Markup updated.");
    } catch {
      toast.error("Failed to update markup.");
    }
  };

  const handleEditProposal = () => {
    localStorage.setItem("proposal_builder_draft_v1", JSON.stringify(draft));
    navigate("/dashboard/proposals/create");
  };

  return (
    <div className="prop-container">
      <div className="prop-header">
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#2563eb" }}>Proposal No: {proposal.reference_code}</span>
            <span className={getStatusPillClass(proposal.status)}>{proposal.status}</span>
          </div>
          <h1 className="prop-title">{proposal.title}</h1>
          <p className="prop-subtitle">
            {formatDisplayDate(proposal.start_date.slice(0, 10))} ({proposal.total_nights}N/{totalDays}D) • {proposal.adults} Adult(s){proposal.children > 0 ? `, ${proposal.children} Child` : ""}
            {proposal.customer_name ? ` • Customer: ${proposal.customer_name} (${proposal.customer_type || "Standard"})` : ""}
          </p>
        </div>
        <div className="prop-actions prop-no-print">
          <button type="button" className="prop-btn-secondary" onClick={() => downloadProposalPdf(proposal)}><Printer size={14} /> Download PDF</button>
          {!isConfirmed && (
            <button type="button" className="prop-btn-secondary" onClick={handleEditProposal}><Edit3 size={14} /> Edit Proposal</button>
          )}
          <Link to="/dashboard/proposals" className="prop-btn-secondary">← All Proposals</Link>
        </div>
      </div>

      <div className="prop-actions prop-no-print" style={{ marginBottom: 16 }}>
        {(["itinerary", "inclusions", "policies"] as const).map((t) => (
          <button
            key={t}
            type="button"
            className={tab === t ? "prop-btn-primary" : "prop-btn-secondary"}
            onClick={() => setTab(t)}
          >
            {t === "itinerary" ? "ITINERARY" : t === "inclusions" ? "INCLUSIONS" : "TERMS & POLICIES"}
          </button>
        ))}
      </div>

      <div className="prop-layout">
        <div>
          {tab === "itinerary" && (
            <>
              <div className="prop-card">
                <h3 style={{ margin: "0 0 12px", fontSize: 16 }}>Hotels &amp; Stays</h3>
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {stops.map((s, idx) => (
                    <div key={s.uid || idx} style={{ border: "1px solid #e2e8f0", borderRadius: 10, padding: 12, background: "#f8fafc" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                        <div>
                          <strong style={{ fontSize: 15 }}>{s.hotelName || `Stay in ${s.cityName}`}</strong>
                          {s.starRating ? <span style={{ marginLeft: 6, fontSize: 12, color: "#b45309", fontWeight: 700 }}>{s.starRating}★</span> : null}
                          <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>
                            {s.cityName}{s.hotelAddress ? ` • ${s.hotelAddress}` : ""}
                          </div>
                        </div>
                        <span className="prop-day-badge">{s.nights} Night(s)</span>
                      </div>
                      <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginTop: 8, fontSize: 12.5, color: "#334155" }}>
                        <span><strong>Room:</strong> {s.roomName || "Standard Room"}</span>
                        <span><strong>Meal Plan:</strong> {s.mealName || "Room Only (EP)"}</span>
                        <span><strong>Dates:</strong> {formatDisplayDate(proposal.start_date.slice(0, 10))} → {formatDisplayDate(proposal.end_date.slice(0, 10))}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="prop-card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                  <h3 style={{ margin: 0, fontSize: 16 }}>Day-wise Itinerary</h3>
                  <div className="prop-no-print" style={{ display: "flex", gap: 6 }}>
                    <button
                      type="button"
                      className="prop-btn-secondary"
                      onClick={() => {
                        const all: Record<number, boolean> = {};
                        for (let i = 1; i <= totalDays; i++) all[i] = true;
                        setExpandedDays(all);
                      }}
                    >
                      Expand All
                    </button>
                    <button type="button" className="prop-btn-secondary" onClick={() => setExpandedDays({})}>Collapse All</button>
                  </div>
                </div>

                {Array.from({ length: totalDays }, (_, i) => i + 1).map((dayNum) => {
                  const acts = draft.dayActivities?.[dayNum] || [];
                  const ov = draft.dayOverrides?.[dayNum];
                  const isOpen = expandedDays[dayNum] ?? true;
                  return (
                    <div key={dayNum} style={{ border: "1px solid #e2e8f0", borderRadius: 10, padding: 12, marginBottom: 10 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer" }} onClick={() => setExpandedDays((p) => ({ ...p, [dayNum]: !isOpen }))}>
                        <div>
                          <span className="prop-pill prop-pill-blue">Day {dayNum} • {formatDisplayDate(addDays(proposal.start_date.slice(0, 10), dayNum - 1))}</span>
                          <div style={{ fontWeight: 700, marginTop: 6 }}>{ov?.title || (dayNum === 1 ? "Arrival & Hotel Check-in" : dayNum === totalDays ? "Departure" : "Sightseeing & Leisure")}</div>
                        </div>
                        {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </div>
                      {isOpen && (
                        <div style={{ marginTop: 10, fontSize: 13, color: "#475569" }}>
                          {ov?.transferLabel && <div>• <strong>Transfer:</strong> {ov.transferLabel} (₹{Number(ov.transferPrice || 0).toLocaleString()})</div>}
                          {ov?.notes && <div style={{ marginTop: 4 }}>{ov.notes}</div>}
                          {acts.length === 0 ? (
                            <div style={{ color: "#94a3b8", marginTop: 4 }}>No scheduled activities on this day.</div>
                          ) : (
                            acts.map((a) => (
                              <div key={a.uid} className="prop-act-row">
                                <span><strong>{a.name}</strong> ({formatAmPm(a.startTime)} – {formatAmPm(a.endTime)}){a.transferName ? ` • ${a.transferName}` : ""}</span>
                                <strong>₹{(a.basePrice * proposal.adults + a.transferPrice).toLocaleString()}</strong>
                              </div>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {tab === "inclusions" && (
            <div className="prop-card">
              <h3 style={{ margin: "0 0 10px", fontSize: 16 }}>Inclusions</h3>
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13.5, color: "#334155", lineHeight: 1.8 }}>
                {stops.map((s) => (
                  <li key={s.uid}>{s.nights} night(s) accommodation in {s.cityName}</li>
                ))}
                {Object.values(draft.dayActivities || {}).flat().map((a) => (
                  <li key={a.uid}>{a.name}{a.transferName ? ` (${a.transferName})` : ""}</li>
                ))}
              </ul>
            </div>
          )}

          {tab === "policies" && (
            <div className="prop-card">
              <h3 style={{ margin: "0 0 10px", fontSize: 16 }}>Terms &amp; Policies</h3>
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13.5, color: "#475569", lineHeight: 1.8 }}>
                <li>Standard hotel check-in is 12:00 PM and check-out is 11:00 AM.</li>
                <li>Government-issued photo ID is mandatory for all travelers at check-in.</li>
                <li>Rates and availability are subject to confirmation at the time of booking.</li>
              </ul>
            </div>
          )}
        </div>

        {/* Sticky Price Breakdown */}
        <aside className="prop-summary">
          <h3 style={{ margin: "0 0 12px", fontSize: 18 }}>Price Breakdown</h3>
          <div className="prop-price-row"><span>Price per adult</span><strong>₹{Number(proposal.per_adult_price).toLocaleString()}</strong></div>
          {!isCustomer && (
            <>
              <div className="prop-price-row"><span>Net Price</span><strong>₹{net.toLocaleString()}</strong></div>
              <div className="prop-price-row"><span>Partner Markup</span><strong style={{ color: "#15803d" }}>+₹{markupAmt.toLocaleString()}</strong></div>
            </>
          )}

          {!isCustomer && !isConfirmed && (editingMarkup ? (
            <div style={{ background: "#f8fafc", padding: 10, borderRadius: 8, marginTop: 8 }}>
              <div style={{ display: "flex", gap: 6 }}>
                <input type="number" min={0} className="prop-input" value={markupVal} onChange={(e) => setMarkupVal(e.target.value)} />
                <select className="prop-input" value={markupType} onChange={(e) => setMarkupType(e.target.value as "percentage" | "flat")}>
                  <option value="percentage">%</option>
                  <option value="flat">₹</option>
                </select>
              </div>
              <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
                <button type="button" className="prop-btn-primary" onClick={handleUpdateMarkup}>Save</button>
                <button type="button" className="prop-btn-secondary" onClick={() => setEditingMarkup(false)}>Cancel</button>
              </div>
            </div>
          ) : (
            <button type="button" className="prop-btn-secondary prop-no-print" style={{ marginTop: 6 }} onClick={() => setEditingMarkup(true)}>
              Update Markup
            </button>
          ))}

          <hr style={{ border: "none", borderTop: "1px solid #e2e8f0", margin: "12px 0" }} />
          <div className="prop-price-row" style={{ alignItems: "center" }}>
            <strong style={{ color: "#0f172a" }}>{isCustomer ? "Total Price" : "Total Gross Price"}</strong>
            <span className="prop-total">₹{(isCustomer ? net : gross).toLocaleString()}</span>
          </div>

          {isConfirmed && activeBooking ? (
            <div style={{ marginTop: 14, padding: 12, background: "#f0fdf4", border: "1px solid #86efac", borderRadius: 10 }}>
              <div style={{ fontSize: 12.5, fontWeight: 700, color: "#15803d", marginBottom: 8 }}>
                Booking Confirmed • {activeBooking.booking_reference}
              </div>
              <button
                type="button"
                className="prop-btn-primary"
                style={{ width: "100%" }}
                onClick={() =>
                  downloadBookingBillPdf({
                    bookingReference: activeBooking.booking_reference,
                    proposalReference: proposal.reference_code,
                    title: proposal.title,
                    paymentMode: activeBooking.payment_mode,
                    netAmount: Number(activeBooking.net_amount),
                    markupAmount: Number(activeBooking.markup_amount),
                    paidAmount: Number(activeBooking.paid_amount),
                    remainingAmount: Number(activeBooking.remaining_amount),
                    status: activeBooking.status,
                    maxStarRating: stops.length > 0 ? Math.max(...stops.map((s) => Number(s.starRating) || 0)) : 0,
                    hsnCode: getSacCodeForProposal({
                      hasHotels: stops.some((s) => Boolean(s.hotelId)),
                      hasActivities: Object.values(draft.dayActivities || {}).some((list) => (list || []).length > 0),
                      hasTransfers: Object.values(draft.dayOverrides || {}).some((ov) => Boolean(ov?.transferLabel)),
                    }),
                    travelers: activeBooking.travelers || [],
                    contact: {
                      email: activeBooking.contact_info?.email || "",
                      phone: activeBooking.contact_info?.phone || "",
                      city: activeBooking.contact_info?.city || "",
                    },
                  })
                }
              >
                <Printer size={15} /> Download Bill PDF
              </button>
              <Link to="/dashboard/bookings" className="prop-btn-secondary" style={{ width: "100%", marginTop: 8, justifyContent: "center" }}>
                View in Bookings
              </Link>
            </div>
          ) : (
            <Link to={`/dashboard/proposals/${proposal.id}/book`} className="prop-btn-primary prop-no-print" style={{ width: "100%", marginTop: 14, padding: "11px 16px", background: "#9a3412" }}>
              <CheckCircle2 size={15} /> BOOK NOW
            </Link>
          )}
        </aside>
      </div>
    </div>
  );
};

export default ProposalDetailPage;
