import { useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, FileText, Calendar, History, X } from "lucide-react";
import api from "../../api/axios";
import { AuthContext } from "../../Context/AuthContext";
import { getStatusPillClass } from "../Admin/Proposals/proposalUtils";
import "../Admin/Proposals/ProposalBuilder.css";
import "./Styles/AgentPanel.css";

interface AgentDashboardData {
  summary: {
    total_proposals: number;
    total_bookings: number;
    pending_due_amount: number;
    markup_earnings: number;
  };
  bookings: {
    id: number;
    booking_reference: string;
    paid_amount: string | number;
    remaining_amount: string | number;
    payment_mode: string;
    status: string;
    proposal?: { id: number; reference_code: string; title: string; start_date: string; end_date: string; total_nights: number };
  }[];
  followups: {
    id: number;
    total_amount: string | number;
    paid_amount: string | number;
    remaining_amount: string | number;
    status: string;
    notes?: string | null;
    history?: { amount: number; note: string; recorded_by: string; recorded_at: string }[];
    proposal?: { id: number; title: string };
    booking?: { booking_reference: string };
  }[];
}

const AgentPanel = () => {
  const auth = useContext(AuthContext);
  const isCustomer = auth?.user?.role === "user";
  const [data, setData] = useState<AgentDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [historyItem, setHistoryItem] = useState<AgentDashboardData["followups"][0] | null>(null);

  useEffect(() => {
    api.get("/agent/dashboard").then((res) => {
      setData(res.data?.data || null);
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const s = data?.summary;

  return (
    <div className="ag-wrap">
      <section className="ag-hero">
        <div>
          <h1 className="ag-hero-title">Welcome, {auth?.user?.name || (isCustomer ? "Traveler" : "Partner")}</h1>
          <p className="ag-hero-sub">
            {isCustomer
              ? "Plan custom trips, view your bookings, and track pending payments."
              : "Build proposals, track bookings, and manage your pending payments."}
          </p>
        </div>
        <div className="ag-quick-row">
          <Link to="/dashboard/proposals/create" className="ag-fab">
            <Plus size={18} /> Create Proposal
          </Link>
          <Link to="/dashboard/proposals" className="ag-tonal-btn">
            <FileText size={16} /> Proposals
          </Link>
          <Link to="/dashboard/bookings" className="ag-tonal-btn">
            <Calendar size={16} /> Bookings
          </Link>
        </div>
      </section>

      <section className="ag-kpi-grid">
        <div className="ag-kpi">
          <div className="ag-kpi-label">Pending Payment Due</div>
          <div className="ag-kpi-val ag-kpi-orange">₹{Number(s?.pending_due_amount ?? 0).toLocaleString()}</div>
        </div>
        {!isCustomer && (
          <div className="ag-kpi">
            <div className="ag-kpi-label">Markup Earnings</div>
            <div className="ag-kpi-val ag-kpi-green">₹{Number(s?.markup_earnings ?? 0).toLocaleString()}</div>
          </div>
        )}
        <div className="ag-kpi">
          <div className="ag-kpi-label">Total Bookings</div>
          <div className="ag-kpi-val">{s?.total_bookings ?? 0}</div>
        </div>
        <div className="ag-kpi">
          <div className="ag-kpi-label">Saved Proposals</div>
          <div className="ag-kpi-val">{s?.total_proposals ?? 0}</div>
        </div>
      </section>

      {loading ? (
        <div className="prop-empty">Loading your dashboard...</div>
      ) : (
        <div className="ag-sections">
          <section className="ag-surface">
            <div className="ag-sec-head">
              <h2 className="ag-sec-title">Pending &amp; Past Installments</h2>
            </div>
            {(data?.followups || []).length === 0 ? (
              <div className="prop-empty">No partial payment follow-ups.</div>
            ) : (
              data!.followups.map((f) => (
                <div key={f.id} className="ag-item">
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>
                      {f.booking?.booking_reference} • {f.proposal?.title || "Trip"}
                    </div>
                    <div style={{ fontSize: 12.5, color: "#49454f", marginTop: 3 }}>
                      Paid: <strong>₹{Number(f.paid_amount).toLocaleString()}</strong> • Due: <strong style={{ color: "#c2410c" }}>₹{Number(f.remaining_amount).toLocaleString()}</strong>
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span className={getStatusPillClass(f.status)}>{f.status}</span>
                    {f.history && f.history.length > 0 && (
                      <button type="button" className="ag-chip-btn" onClick={() => setHistoryItem(f)}>
                        <History size={13} /> ({f.history.length})
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </section>

          <section className="ag-surface">
            <div className="ag-sec-head">
              <h2 className="ag-sec-title">Recent Bookings</h2>
              <Link to="/dashboard/bookings" className="ag-chip-btn">View All</Link>
            </div>
            {(data?.bookings || []).length === 0 ? (
              <div className="prop-empty">No bookings yet. Tap "Create Proposal" to start!</div>
            ) : (
              data!.bookings.map((b) => (
                <div key={b.id} className="ag-item">
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>
                      {b.booking_reference} • {b.proposal?.title || "Trip"}
                    </div>
                    <div style={{ fontSize: 12, color: "#49454f", marginTop: 3 }}>
                      {b.proposal?.start_date?.slice(0, 10)} → {b.proposal?.end_date?.slice(0, 10)} • Paid ₹{Number(b.paid_amount).toLocaleString()}
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span className={getStatusPillClass(b.status)}>{b.status.replace("_", " ")}</span>
                    {b.proposal?.id && (
                      <Link to={`/dashboard/proposals/${b.proposal.id}`} className="ag-chip-btn">Bill / PDF</Link>
                    )}
                  </div>
                </div>
              ))
            )}
          </section>
        </div>
      )}

      {historyItem && (
        <div className="prop-overlay" onClick={() => setHistoryItem(null)}>
          <div className="prop-modal" style={{ maxWidth: 520 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 17 }}>Payment History — {historyItem.booking?.booking_reference}</h3>
              <button type="button" className="prop-btn-secondary" onClick={() => setHistoryItem(null)}><X size={14} /></button>
            </div>
            {(historyItem.history || []).map((h, i) => (
              <div key={i} className="prop-act-row">
                <div>
                  <strong>₹{Number(h.amount).toLocaleString()}</strong> — {h.note}
                  <div style={{ fontSize: 11.5, color: "#64748b" }}>By {h.recorded_by} • {h.recorded_at}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default AgentPanel;
