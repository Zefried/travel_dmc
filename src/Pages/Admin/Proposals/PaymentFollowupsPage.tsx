import { useEffect, useMemo, useState, type FormEvent } from "react";
import { CheckCircle2, History, Pencil, Save, X } from "lucide-react";
import { toast } from "react-hot-toast";
import api from "../../../api/axios";
import { getStatusPillClass } from "./proposalUtils";
import "./ProposalBuilder.css";

interface HistoryEntry {
  amount: number;
  note: string;
  recorded_by: string;
  recorded_at: string;
}

interface FollowupRow {
  id: number;
  agent_id?: number;
  total_amount: string | number;
  paid_amount: string | number;
  remaining_amount: string | number;
  status: "pending" | "paid";
  notes?: string | null;
  history?: HistoryEntry[] | null;
  created_at?: string;
  agent?: { id: number; name: string; email: string; phone?: string };
  proposal?: { id: number; reference_code: string; title: string };
  booking?: { id: number; booking_reference: string; payment_mode: string };
}

const PaymentFollowupsPage = () => {
  const [enabled, setEnabled] = useState(true);
  const [percent, setPercent] = useState("30");
  const [savingRule, setSavingRule] = useState(false);
  const [followups, setFollowups] = useState<FollowupRow[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [viewMode, setViewMode] = useState<"latest5" | "pending" | "paid" | "all">("latest5");
  const [agentFilter, setAgentFilter] = useState<string>("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  // Modals
  const [editingRow, setEditingRow] = useState<FollowupRow | null>(null);
  const [receivedAmount, setReceivedAmount] = useState("");
  const [paymentNote, setPaymentNote] = useState("");
  const [recording, setRecording] = useState(false);
  const [historyRow, setHistoryRow] = useState<FollowupRow | null>(null);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [setRes, folRes] = await Promise.all([
        api.get("/payment-settings"),
        api.get("/admin/payment-followups"),
      ]);
      if (setRes.data?.data) {
        setEnabled(Boolean(setRes.data.data.partial_payment_enabled));
        setPercent(String(setRes.data.data.partial_payment_percent ?? 30));
      }
      setFollowups(folRes.data?.data || []);
    } catch {
      toast.error("Failed to load payment settings or follow-ups.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const agentOptions = useMemo(() => {
    const map = new Map<number, string>();
    followups.forEach((f) => {
      if (f.agent?.id) map.set(f.agent.id, f.agent.name);
    });
    return Array.from(map.entries());
  }, [followups]);

  const filteredFollowups = useMemo(() => {
    const base = followups.filter((f) => {
      if (viewMode === "latest5" || viewMode === "pending") {
        if (f.status !== "pending") return false;
      } else if (viewMode === "paid" && f.status !== "paid") {
        return false;
      }
      if (agentFilter && String(f.agent?.id ?? f.agent_id ?? "") !== agentFilter) return false;
      const dateStr = (f.created_at || "").slice(0, 10);
      if (fromDate && dateStr && dateStr < fromDate) return false;
      if (toDate && dateStr && dateStr > toDate) return false;
      return true;
    });
    return viewMode === "latest5" ? base.slice(0, 5) : base;
  }, [followups, viewMode, agentFilter, fromDate, toDate]);

  const handleSaveRule = async (e: FormEvent) => {
    e.preventDefault();
    setSavingRule(true);
    try {
      await api.patch("/admin/payment-settings", {
        partial_payment_enabled: enabled,
        partial_payment_percent: Math.min(99, Math.max(1, Number(percent) || 30)),
      });
      toast.success("Global partial payment rule updated.");
    } catch {
      toast.error("Failed to update payment rule.");
    } finally {
      setSavingRule(false);
    }
  };

  const handleMarkPaid = async (id: number) => {
    try {
      const res = await api.patch(`/admin/payment-followups/${id}/mark-paid`);
      const updated = res.data?.data as FollowupRow;
      setFollowups((prev) => prev.map((r) => (r.id === id ? updated : r)));
      toast.success("Marked as paid.");
    } catch {
      toast.error("Failed to mark as paid.");
    }
  };

  const handleRecordInstallment = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingRow) return;
    setRecording(true);
    try {
      const res = await api.patch(`/admin/payment-followups/${editingRow.id}/record-payment`, {
        received_amount: Number(receivedAmount),
        notes: paymentNote.trim() || null,
      });
      const updated = res.data?.data as FollowupRow;
      setFollowups((prev) => prev.map((r) => (r.id === editingRow.id ? updated : r)));
      toast.success(res.data?.message || "Payment recorded.");
      setEditingRow(null);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg || "Failed to record payment.");
    } finally {
      setRecording(false);
    }
  };

  return (
    <div className="prop-container">
      <div className="prop-header">
        <div>
          <h1 className="prop-title">Payment Rules &amp; Follow-ups</h1>
          <p className="prop-subtitle">Configure global partial upfront payment rule and track agent installments.</p>
        </div>
      </div>

      <form className="prop-card" onSubmit={handleSaveRule}>
        <h3 style={{ margin: "0 0 12px", fontSize: 16 }}>Global Partial Payment Rule</h3>
        <div className="prop-config-grid">
          <div className="prop-field">
            <label className="prop-label">Allow Partial Upfront Payment</label>
            <select className="prop-input" value={enabled ? "yes" : "no"} onChange={(e) => setEnabled(e.target.value === "yes")}>
              <option value="yes">Enabled</option>
              <option value="no">Disabled (Full Payment Only)</option>
            </select>
          </div>
          <div className="prop-field">
            <label className="prop-label">Upfront Percentage (%)</label>
            <input type="number" min={1} max={99} className="prop-input" value={percent} onChange={(e) => setPercent(e.target.value)} disabled={!enabled} />
          </div>
          <button type="submit" className="prop-btn-primary" disabled={savingRule} style={{ height: 38 }}>
            <Save size={14} /> {savingRule ? "Saving..." : "Save Rule"}
          </button>
        </div>
      </form>

      <div className="prop-card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 14 }}>
          <h3 style={{ margin: 0, fontSize: 16 }}>Payment Follow-ups ({filteredFollowups.length})</h3>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {([
              ["latest5", "5 Latest Pending"],
              ["pending", "All Pending"],
              ["paid", "Settled"],
              ["all", "All"],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={viewMode === key ? "prop-btn-primary" : "prop-btn-secondary"}
                style={{ padding: "5px 11px", fontSize: 12 }}
                onClick={() => setViewMode(key)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="prop-config-grid" style={{ marginBottom: 14 }}>
          <div className="prop-field">
            <label className="prop-label">Filter by Agent</label>
            <select className="prop-input" value={agentFilter} onChange={(e) => setAgentFilter(e.target.value)}>
              <option value="">All Agents</option>
              {agentOptions.map(([id, name]) => (
                <option key={id} value={id}>{name}</option>
              ))}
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
          {(agentFilter || fromDate || toDate) && (
            <button type="button" className="prop-btn-secondary" style={{ height: 36 }} onClick={() => { setAgentFilter(""); setFromDate(""); setToDate(""); }}>
              Clear Filters
            </button>
          )}
        </div>

        {loading ? (
          <div className="prop-empty">Loading follow-ups...</div>
        ) : filteredFollowups.length === 0 ? (
          <div className="prop-empty">No payment follow-ups match your filters.</div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="acti-preview-table">
              <thead>
                <tr>
                  <th>Agent</th>
                  <th>Booking Ref</th>
                  <th>Proposal</th>
                  <th>Total</th>
                  <th>Paid</th>
                  <th>Remaining</th>
                  <th>Status / Note</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredFollowups.map((f) => (
                  <tr key={f.id}>
                    <td>
                      <strong>{f.agent?.name || `Agent #${f.id}`}</strong>
                      <div style={{ fontSize: 11.5, color: "#64748b" }}>{f.agent?.email}</div>
                    </td>
                    <td>{f.booking?.booking_reference || "—"}</td>
                    <td>{f.proposal?.title || f.proposal?.reference_code || "—"}</td>
                    <td>₹{Number(f.total_amount).toLocaleString()}</td>
                    <td>₹{Number(f.paid_amount).toLocaleString()}</td>
                    <td><strong style={{ color: f.status === "pending" ? "#b45309" : "#15803d" }}>₹{Number(f.remaining_amount).toLocaleString()}</strong></td>
                    <td>
                      <span className={getStatusPillClass(f.status)}>{f.status}</span>
                      {f.notes && <div style={{ fontSize: 11.5, color: "#64748b", marginTop: 4 }}>{f.notes}</div>}
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                        {f.history && f.history.length > 0 && (
                          <button type="button" className="prop-btn-secondary" style={{ padding: "5px 8px", fontSize: 12 }} onClick={() => setHistoryRow(f)}>
                            <History size={12} /> ({f.history.length})
                          </button>
                        )}
                        {f.status === "pending" && (
                          <>
                            <button
                              type="button"
                              className="prop-btn-secondary"
                              style={{ padding: "5px 9px", fontSize: 12 }}
                              onClick={() => {
                                setEditingRow(f);
                                setReceivedAmount(String(f.remaining_amount));
                                setPaymentNote("");
                              }}
                            >
                              <Pencil size={12} /> Edit
                            </button>
                            <button type="button" className="prop-btn-primary" style={{ padding: "5px 10px", fontSize: 12 }} onClick={() => handleMarkPaid(f.id)}>
                              <CheckCircle2 size={13} /> Mark Paid
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editingRow && (
        <div className="prop-overlay" onClick={() => setEditingRow(null)}>
          <div className="prop-modal" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 17 }}>Record Received Payment</h3>
              <button type="button" className="prop-btn-secondary" onClick={() => setEditingRow(null)}><X size={14} /></button>
            </div>
            <p style={{ margin: "0 0 12px", fontSize: 13, color: "#64748b" }}>
              Booking: <strong>{editingRow.booking?.booking_reference}</strong> • Remaining: <strong>₹{Number(editingRow.remaining_amount).toLocaleString()}</strong>
            </p>
            <form onSubmit={handleRecordInstallment} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div className="prop-field">
                <label className="prop-label">Received Amount (₹) *</label>
                <input type="number" step="0.01" min="0.01" max={Number(editingRow.remaining_amount)} className="prop-input" value={receivedAmount} onChange={(e) => setReceivedAmount(e.target.value)} required />
              </div>
              <div className="prop-field">
                <label className="prop-label">Note (Optional)</label>
                <input className="prop-input" placeholder="e.g. NEFT / UPI installment" value={paymentNote} onChange={(e) => setPaymentNote(e.target.value)} />
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                <button type="button" className="prop-btn-secondary" onClick={() => setEditingRow(null)}>Cancel</button>
                <button type="submit" className="prop-btn-primary" disabled={recording}><Save size={14} /> {recording ? "Saving..." : "Save Payment"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {historyRow && (
        <div className="prop-overlay" onClick={() => setHistoryRow(null)}>
          <div className="prop-modal" style={{ maxWidth: 540 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 17 }}>Payment History — {historyRow.booking?.booking_reference}</h3>
              <button type="button" className="prop-btn-secondary" onClick={() => setHistoryRow(null)}><X size={14} /></button>
            </div>
            {(historyRow.history || []).map((h, i) => (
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

export default PaymentFollowupsPage;
