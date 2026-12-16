import { useState, type FormEvent } from "react";
import { X, Save } from "lucide-react";
import api from "../../../api/axios";

export interface EditableActivity {
  id: number;
  name: string;
  category: string | null;
  description: string | null;
  duration: number;
  duration_unit: string;
  start_time: string;
  end_time: string | null;
  base_price: string | number;
  status: string;
}

interface ActivityEditModalProps {
  activity: EditableActivity;
  onClose: () => void;
  onSaved: (updated: EditableActivity) => void;
}

export const ActivityEditModal = ({ activity, onClose, onSaved }: ActivityEditModalProps) => {
  const [name, setName] = useState(activity.name);
  const [category, setCategory] = useState(activity.category || "Sightseeing");
  const [description, setDescription] = useState(activity.description || "");
  const [duration, setDuration] = useState(String(activity.duration || 1));
  const [durationUnit, setDurationUnit] = useState(activity.duration_unit || "hours");
  const [startTime, setStartTime] = useState((activity.start_time || "09:00").slice(0, 5));
  const [endTime, setEndTime] = useState((activity.end_time || "").slice(0, 5));
  const [basePrice, setBasePrice] = useState(String(activity.base_price ?? 0));
  const [status, setStatus] = useState(activity.status || "active");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await api.patch(`/activity/${activity.id}`, {
        name: name.trim(),
        category: category.trim() || null,
        description: description.trim() || null,
        duration: Number(duration),
        duration_unit: durationUnit,
        start_time: startTime,
        end_time: endTime || null,
        base_price: Number(basePrice),
        status,
      });
      onSaved(res.data?.data ?? {
        ...activity,
        name,
        category,
        description,
        duration: Number(duration),
        duration_unit: durationUnit,
        start_time: startTime,
        end_time: endTime || null,
        base_price: Number(basePrice),
        status,
      });
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(msg || "Failed to update activity.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="acti-overlay" onClick={onClose}>
      <div className="acti-modal-card acti-detail-modal" onClick={(e) => e.stopPropagation()}>
        <div className="acti-detail-head">
          <h2 style={{ margin: 0, fontSize: 18 }}>Edit Activity</h2>
          <button type="button" className="acti-btn-secondary" style={{ padding: "6px 10px" }} onClick={onClose}>
            <X size={15} /> Close
          </button>
        </div>

        {error && <div className="acti-msg-err" style={{ marginTop: 12 }}>{error}</div>}

        <form onSubmit={handleSubmit} style={{ marginTop: 14 }}>
          <div className="acti-form-grid">
            <div className="acti-field">
              <label className="acti-label">Activity Name *</label>
              <input className="acti-input" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div className="acti-field">
              <label className="acti-label">Category</label>
              <input className="acti-input" value={category} onChange={(e) => setCategory(e.target.value)} />
            </div>
            <div className="acti-field">
              <label className="acti-label">Base Price (₹) *</label>
              <input className="acti-input" type="number" min={0} value={basePrice} onChange={(e) => setBasePrice(e.target.value)} required />
            </div>
            <div className="acti-field">
              <label className="acti-label">Duration *</label>
              <div style={{ display: "flex", gap: 8 }}>
                <input className="acti-input" type="number" min={1} value={duration} onChange={(e) => setDuration(e.target.value)} required />
                <select className="acti-input" value={durationUnit} onChange={(e) => setDurationUnit(e.target.value)}>
                  <option value="minutes">Minutes</option>
                  <option value="hours">Hours</option>
                  <option value="days">Days</option>
                </select>
              </div>
            </div>
            <div className="acti-field">
              <label className="acti-label">Start Time *</label>
              <input className="acti-input" type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} required />
            </div>
            <div className="acti-field">
              <label className="acti-label">End Time</label>
              <input className="acti-input" type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
            </div>
            <div className="acti-field">
              <label className="acti-label">Status</label>
              <select className="acti-input" value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
            <div className="acti-field" style={{ gridColumn: "1 / -1" }}>
              <label className="acti-label">Description</label>
              <textarea className="acti-input" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 16 }}>
            <button type="button" className="acti-btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="acti-btn-primary" disabled={saving}>
              <Save size={15} /> {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
