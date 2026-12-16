import { useState, type FormEvent } from "react";
import { Pencil, Trash2, Plus, X, Save } from "lucide-react";
import api from "../../../api/axios";

export interface TransferRecord {
  id: number;
  name: string;
  transfer_type: string;
  transfer_duration: number | null;
  transfer_duration_unit: string | null;
  transfer_price: string | number;
  pickup_type: string | null;
  pickup_description: string | null;
  status?: string;
}

interface ActivityTransfersModalProps {
  activityId: number;
  activityName: string;
  subtitle: string;
  transfers: TransferRecord[];
  onClose: () => void;
  onTransfersChanged: (activityId: number, nextTransfers: TransferRecord[]) => void;
}

interface TransferFormState {
  name: string;
  transfer_type: "shared" | "private";
  transfer_duration: string;
  transfer_duration_unit: "minutes" | "hours";
  transfer_price: string;
  pickup_type: "hotel_pickup" | "meeting_point" | "airport";
  pickup_description: string;
}

const EMPTY_FORM: TransferFormState = {
  name: "",
  transfer_type: "shared",
  transfer_duration: "30",
  transfer_duration_unit: "minutes",
  transfer_price: "0",
  pickup_type: "hotel_pickup",
  pickup_description: "",
};

export const ActivityTransfersModal = ({
  activityId,
  activityName,
  subtitle,
  transfers,
  onClose,
  onTransfersChanged,
}: ActivityTransfersModalProps) => {
  const [editingId, setEditingId] = useState<number | "new" | null>(null);
  const [form, setForm] = useState<TransferFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const startEdit = (tr: TransferRecord) => {
    setEditingId(tr.id);
    setError("");
    setForm({
      name: tr.name,
      transfer_type: tr.transfer_type === "private" ? "private" : "shared",
      transfer_duration: String(tr.transfer_duration ?? 30),
      transfer_duration_unit: tr.transfer_duration_unit === "hours" ? "hours" : "minutes",
      transfer_price: String(tr.transfer_price ?? 0),
      pickup_type:
        tr.pickup_type === "meeting_point" || tr.pickup_type === "airport"
          ? tr.pickup_type
          : "hotel_pickup",
      pickup_description: tr.pickup_description || "",
    });
  };

  const startNew = () => {
    setEditingId("new");
    setError("");
    setForm(EMPTY_FORM);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    const payload = {
      activity_id: activityId,
      name: form.name.trim(),
      transfer_type: form.transfer_type,
      transfer_duration: Number(form.transfer_duration) || 30,
      transfer_duration_unit: form.transfer_duration_unit,
      transfer_price: Number(form.transfer_price) || 0,
      pickup_type: form.pickup_type,
      pickup_description: form.pickup_description.trim() || null,
    };

    try {
      if (editingId === "new") {
        const res = await api.post("/activity/transfers", payload);
        const created = res.data?.data as TransferRecord;
        onTransfersChanged(activityId, [...transfers, created]);
      } else if (typeof editingId === "number") {
        const res = await api.patch(`/activity/transfers/${editingId}`, payload);
        const updated = res.data?.data as TransferRecord;
        onTransfersChanged(
          activityId,
          transfers.map((t) => (t.id === editingId ? updated : t))
        );
      }
      setEditingId(null);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(msg || "Failed to save transfer.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (trId: number) => {
    if (!window.confirm("Delete this transfer option?")) return;
    setError("");
    try {
      await api.delete(`/activity/transfers/${trId}`);
      onTransfersChanged(
        activityId,
        transfers.filter((t) => t.id !== trId)
      );
      if (editingId === trId) setEditingId(null);
    } catch {
      setError("Failed to delete transfer.");
    }
  };

  return (
    <div className="acti-overlay" onClick={onClose}>
      <div className="acti-modal-card acti-detail-modal" onClick={(e) => e.stopPropagation()}>
        <div className="acti-detail-head">
          <div>
            <h2 style={{ margin: 0, fontSize: 18 }}>{activityName}</h2>
            <p style={{ margin: "4px 0 0", fontSize: 13, color: "#64748b" }}>{subtitle}</p>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button type="button" className="acti-btn-primary" style={{ padding: "6px 12px", fontSize: 12 }} onClick={startNew}>
              <Plus size={14} /> Add Transfer
            </button>
            <button type="button" className="acti-btn-secondary" style={{ padding: "6px 10px" }} onClick={onClose}>
              <X size={15} /> Close
            </button>
          </div>
        </div>

        {error && <div className="acti-msg-err" style={{ marginTop: 12 }}>{error}</div>}

        {editingId !== null && (
          <form onSubmit={handleSave} style={{ marginTop: 14, padding: 14, background: "#f8fafc", borderRadius: 10, border: "1px solid #e2e8f0" }}>
            <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 10 }}>
              {editingId === "new" ? "New Transfer Option" : "Edit Transfer Option"}
            </div>
            <div className="acti-form-grid">
              <div className="acti-field">
                <label className="acti-label">Name *</label>
                <input className="acti-input" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} required />
              </div>
              <div className="acti-field">
                <label className="acti-label">Type *</label>
                <select className="acti-input" value={form.transfer_type} onChange={(e) => setForm((p) => ({ ...p, transfer_type: e.target.value as "shared" | "private" }))}>
                  <option value="shared">Shared</option>
                  <option value="private">Private</option>
                </select>
              </div>
              <div className="acti-field">
                <label className="acti-label">Price (₹) *</label>
                <input className="acti-input" type="number" min={0} value={form.transfer_price} onChange={(e) => setForm((p) => ({ ...p, transfer_price: e.target.value }))} required />
              </div>
              <div className="acti-field">
                <label className="acti-label">Duration *</label>
                <div style={{ display: "flex", gap: 6 }}>
                  <input className="acti-input" type="number" min={1} value={form.transfer_duration} onChange={(e) => setForm((p) => ({ ...p, transfer_duration: e.target.value }))} required />
                  <select className="acti-input" value={form.transfer_duration_unit} onChange={(e) => setForm((p) => ({ ...p, transfer_duration_unit: e.target.value as "minutes" | "hours" }))}>
                    <option value="minutes">Minutes</option>
                    <option value="hours">Hours</option>
                  </select>
                </div>
              </div>
              <div className="acti-field">
                <label className="acti-label">Pickup Type</label>
                <select className="acti-input" value={form.pickup_type} onChange={(e) => setForm((p) => ({ ...p, pickup_type: e.target.value as TransferFormState["pickup_type"] }))}>
                  <option value="hotel_pickup">Hotel Pickup</option>
                  <option value="meeting_point">Meeting Point</option>
                  <option value="airport">Airport</option>
                </select>
              </div>
              <div className="acti-field">
                <label className="acti-label">Pickup Details</label>
                <input className="acti-input" value={form.pickup_description} onChange={(e) => setForm((p) => ({ ...p, pickup_description: e.target.value }))} />
              </div>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 12 }}>
              <button type="button" className="acti-btn-secondary" onClick={() => setEditingId(null)}>Cancel</button>
              <button type="submit" className="acti-btn-primary" disabled={saving}>
                <Save size={14} /> {saving ? "Saving..." : "Save Transfer"}
              </button>
            </div>
          </form>
        )}

        {transfers.length === 0 ? (
          <div className="acti-empty" style={{ marginTop: 14 }}>No transfer options configured for this activity.</div>
        ) : (
          <div className="acti-preview-wrap" style={{ marginTop: 14 }}>
            <table className="acti-preview-table">
              <thead>
                <tr>
                  <th>Transfer Name</th>
                  <th>Type</th>
                  <th>Duration</th>
                  <th>Pickup</th>
                  <th>Pickup Details</th>
                  <th>Price</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {transfers.map((tr) => (
                  <tr key={tr.id}>
                    <td><strong>{tr.name}</strong></td>
                    <td style={{ textTransform: "capitalize" }}>{tr.transfer_type}</td>
                    <td>{tr.transfer_duration ? `${tr.transfer_duration} ${tr.transfer_duration_unit || "minutes"}` : "—"}</td>
                    <td style={{ textTransform: "capitalize" }}>{(tr.pickup_type || "—").replace(/_/g, " ")}</td>
                    <td>{tr.pickup_description || "—"}</td>
                    <td><strong>₹{Number(tr.transfer_price).toLocaleString()}</strong></td>
                    <td>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button type="button" className="acti-btn-secondary" style={{ padding: "4px 8px" }} title="Edit Transfer" onClick={() => startEdit(tr)}>
                          <Pencil size={13} />
                        </button>
                        <button type="button" className="acti-btn-danger" style={{ padding: "4px 8px" }} title="Delete Transfer" onClick={() => handleDelete(tr.id)}>
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
