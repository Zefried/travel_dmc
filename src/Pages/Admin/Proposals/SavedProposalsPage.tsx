import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "react-hot-toast";
import api from "../../../api/axios";
import { getStatusPillClass } from "./proposalUtils";
import "./ProposalBuilder.css";

interface ProposalItem {
  id: number;
  reference_code: string;
  title: string;
  start_date: string;
  end_date: string;
  adults: number;
  children: number;
  total_nights: number;
  total_price: string | number;
  per_adult_price: string | number;
  status: string;
}

const SavedProposalsPage = () => {
  const [proposals, setProposals] = useState<ProposalItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/proposals").then((res) => {
      setProposals(res.data?.data || []);
    }).catch(() => toast.error("Failed to load proposals.")).finally(() => setLoading(false));
  }, []);

  const handleDelete = async (p: ProposalItem) => {
    if (!window.confirm(`Delete proposal "${p.title}"?`)) return;
    try {
      await api.delete(`/proposals/${p.id}`);
      setProposals((prev) => prev.filter((x) => x.id !== p.id));
      toast.success("Proposal deleted.");
    } catch {
      toast.error("Failed to delete proposal.");
    }
  };

  return (
    <div className="prop-container">
      <div className="prop-header">
        <div>
          <h1 className="prop-title">Saved Proposals</h1>
          <p className="prop-subtitle">All dynamically generated trip proposals.</p>
        </div>
        <Link to="/dashboard/proposals/create" className="prop-btn-primary">
          <Plus size={15} /> Create Proposal
        </Link>
      </div>

      {loading ? (
        <div className="prop-empty">Loading proposals...</div>
      ) : proposals.length === 0 ? (
        <div className="prop-empty">No proposals saved yet. Click "+ Create Proposal" to build one.</div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 16 }}>
          {proposals.map((p) => (
            <article key={p.id} className="prop-card" style={{ marginBottom: 0 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: 16 }}>{p.title}</h3>
                  <div style={{ fontSize: 12, color: "#64748b", marginTop: 4, display: "flex", alignItems: "center", gap: 6 }}>
                    <span>{p.reference_code}</span>
                    <span className={getStatusPillClass(p.status)}>{p.status}</span>
                  </div>
                </div>
                <strong style={{ fontSize: 17 }}>₹{Number(p.total_price).toLocaleString()}</strong>
              </div>
              <div style={{ fontSize: 12.5, color: "#475569", marginTop: 10 }}>
                {p.start_date.slice(0, 10)} → {p.end_date.slice(0, 10)} ({p.total_nights}N) • {p.adults} Adult(s)
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 12 }}>
                <span style={{ fontSize: 12, color: "#64748b" }}>₹{Number(p.per_adult_price).toLocaleString()} / adult</span>
                <div style={{ display: "flex", gap: 6 }}>
                  <Link to={`/dashboard/proposals/${p.id}`} className="prop-btn-secondary">View</Link>
                  {p.status !== "confirmed" && (
                    <Link to={`/dashboard/proposals/${p.id}/book`} className="prop-btn-primary" style={{ padding: "6px 11px", fontSize: 12 }}>Book</Link>
                  )}
                  <button type="button" className="prop-btn-danger" onClick={() => handleDelete(p)}>
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

export default SavedProposalsPage;
