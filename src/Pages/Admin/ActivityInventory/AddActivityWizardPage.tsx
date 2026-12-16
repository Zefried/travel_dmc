import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Plus, RotateCcw, FileSpreadsheet, PenLine, ArrowLeftRight } from "lucide-react";
import api from "../../../api/axios";
import { ActivityTransferRow, type TransferDraft } from "./ActivityTransferRow";
import { ActivityBulkUploadPanel } from "./ActivityBulkUploadPanel";
import "./ActivityInventory.css";

const DRAFT_KEY = "activity_add_draft_v1";

interface LocationOption {
  id: number;
  name: string;
}

interface ActivityDraft {
  country_id: string;
  state_id: string;
  city_id: string;
  name: string;
  category: string;
  description: string;
  duration: string;
  duration_unit: "minutes" | "hours" | "days";
  start_time: string;
  end_time: string;
  base_price: string;
  transfers: TransferDraft[];
}

const createDefaultTransfer = (): TransferDraft => ({
  name: "Shared (SIC) Transfer",
  transfer_type: "shared",
  transfer_duration: "30",
  transfer_duration_unit: "minutes",
  transfer_price: "400",
  pickup_type: "meeting_point",
  pickup_description: "",
});

const INITIAL_DRAFT: ActivityDraft = {
  country_id: "",
  state_id: "",
  city_id: "",
  name: "",
  category: "Sightseeing",
  description: "",
  duration: "2",
  duration_unit: "hours",
  start_time: "09:00",
  end_time: "11:00",
  base_price: "",
  transfers: [createDefaultTransfer()],
};

const AddActivityWizardPage = () => {
  const navigate = useNavigate();
  const [draft, setDraft] = useState<ActivityDraft>(() => {
    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      if (saved) return { ...INITIAL_DRAFT, ...JSON.parse(saved) };
    } catch {
      // ignore invalid draft
    }
    return INITIAL_DRAFT;
  });

  const [countries, setCountries] = useState<LocationOption[]>([]);
  const [states, setStates] = useState<LocationOption[]>([]);
  const [cities, setCities] = useState<LocationOption[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [entryMode, setEntryMode] = useState<"choose" | "manual" | "bulk">("choose");

  useEffect(() => {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  }, [draft]);

  useEffect(() => {
    api.get("/admin/countries").then((res) => {
      const rows = res.data?.data?.data || res.data?.data || [];
      setCountries(rows);
      if (!draft.country_id && rows.length > 0) {
        setDraft((p) => ({ ...p, country_id: String(rows[0].id) }));
      }
    });
  }, []);

  useEffect(() => {
    if (!draft.country_id) return setStates([]);
    api.get("/admin/states/options", { params: { country_id: draft.country_id } })
      .then((res) => setStates(res.data?.data || []))
      .catch(() => setStates([]));
  }, [draft.country_id]);

  useEffect(() => {
    if (!draft.state_id) return setCities([]);
    api.get("/admin/cities/options", { params: { state_id: draft.state_id } })
      .then((res) => setCities(res.data?.data || []))
      .catch(() => setCities([]));
  }, [draft.state_id]);

  const updateField = <K extends keyof ActivityDraft>(key: K, value: ActivityDraft[K]) => {
    setDraft((p) => ({ ...p, [key]: value }));
  };

  const handleTransferChange = (idx: number, patch: Partial<TransferDraft>) => {
    setDraft((p) => {
      const next = [...p.transfers];
      next[idx] = { ...next[idx], ...patch };
      return { ...p, transfers: next };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const payload = {
        country_id: Number(draft.country_id),
        state_id: Number(draft.state_id),
        city_id: Number(draft.city_id),
        name: draft.name.trim(),
        category: draft.category.trim() || null,
        description: draft.description.trim() || null,
        duration: Number(draft.duration),
        duration_unit: draft.duration_unit,
        start_time: draft.start_time,
        end_time: draft.end_time || null,
        base_price: Number(draft.base_price),
        status: "active",
        transfers: draft.transfers
          .filter((t) => t.name.trim() !== "")
          .map((t) => ({
            name: t.name.trim(),
            transfer_type: t.transfer_type,
            transfer_duration: t.transfer_duration ? Number(t.transfer_duration) : null,
            transfer_duration_unit: t.transfer_duration_unit,
            transfer_price: Number(t.transfer_price || 0),
            pickup_type: t.pickup_type,
            pickup_description: t.pickup_description.trim() || null,
          })),
      };

      const res = await api.post("/activity", payload);
      if (res.data?.status) {
        localStorage.removeItem(DRAFT_KEY);
        setSuccess("Activity & transfers created successfully!");
        setTimeout(() => navigate("/dashboard/activities"), 700);
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to save activity.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="acti-container">
      <div className="acti-header">
        <div>
          <h1 className="acti-title">Add Activity & Transfers</h1>
          <p className="acti-subtitle">
            Create an activity along with its pickup/transfer options (auto-saved locally).
          </p>
        </div>
        <div className="acti-header-actions">
          {entryMode !== "choose" && (
            <button
              type="button"
              className="acti-btn-secondary"
              onClick={() => setEntryMode("choose")}
            >
              <ArrowLeftRight size={14} /> Switch Mode
            </button>
          )}
          {entryMode === "manual" && (
            <button
              type="button"
              className="acti-btn-secondary"
              onClick={() => {
                localStorage.removeItem(DRAFT_KEY);
                setDraft(INITIAL_DRAFT);
              }}
            >
              <RotateCcw size={14} /> Reset Draft
            </button>
          )}
          <Link to="/dashboard/activities" className="acti-btn-secondary">
            ← Back to Activities
          </Link>
        </div>
      </div>

      {entryMode === "choose" && (
        <div className="acti-modal-backdrop">
          <div className="acti-modal-card">
            <h2 style={{ margin: "0 0 6px", fontSize: 20 }}>How would you like to add activities?</h2>
            <p style={{ margin: "0 0 18px", fontSize: 13, color: "#64748b" }}>
              Choose between single manual entry or bulk import via CSV / Excel.
            </p>
            <div className="acti-modal-options">
              <button type="button" className="acti-modal-opt" onClick={() => setEntryMode("manual")}>
                <PenLine size={24} color="#2563eb" />
                <strong>Manual Entry</strong>
                <span>Create one activity and its transfer options step-by-step.</span>
              </button>
              <button type="button" className="acti-modal-opt" onClick={() => setEntryMode("bulk")}>
                <FileSpreadsheet size={24} color="#16a34a" />
                <strong>Bulk Upload (CSV / Excel)</strong>
                <span>Select Country, State &amp; City, preview rows, and stream import.</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {error && <div className="acti-msg-err">{error}</div>}
      {success && <div className="acti-msg-ok">{success}</div>}

      {entryMode === "bulk" && (
        <ActivityBulkUploadPanel
          countries={countries}
          states={states}
          cities={cities}
          countryId={draft.country_id}
          stateId={draft.state_id}
          cityId={draft.city_id}
          onLocationChange={(patch) => setDraft((p) => ({ ...p, ...patch }))}
        />
      )}

      {entryMode === "manual" && (
      <form onSubmit={handleSubmit}>
        <div className="acti-form-card">
          <h3 style={{ margin: "0 0 14px", fontSize: 16 }}>1. Location & Activity Details</h3>
          <div className="acti-form-grid">
            <div className="acti-field">
              <label className="acti-label">Country *</label>
              <select
                className="acti-input"
                value={draft.country_id}
                onChange={(e) => setDraft((p) => ({ ...p, country_id: e.target.value, state_id: "", city_id: "" }))}
                required
              >
                <option value="">Select Country</option>
                {countries.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="acti-field">
              <label className="acti-label">State *</label>
              <select
                className="acti-input"
                value={draft.state_id}
                onChange={(e) => setDraft((p) => ({ ...p, state_id: e.target.value, city_id: "" }))}
                required
              >
                <option value="">Select State</option>
                {states.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div className="acti-field">
              <label className="acti-label">City *</label>
              <select
                className="acti-input"
                value={draft.city_id}
                onChange={(e) => updateField("city_id", e.target.value)}
                required
              >
                <option value="">Select City</option>
                {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="acti-field">
              <label className="acti-label">Activity Name *</label>
              <input
                type="text"
                className="acti-input"
                value={draft.name}
                onChange={(e) => updateField("name", e.target.value)}
                placeholder="e.g. Brahmaputra Sunset Cruise"
                required
              />
            </div>
            <div className="acti-field">
              <label className="acti-label">Category</label>
              <select className="acti-input" value={draft.category} onChange={(e) => updateField("category", e.target.value)}>
                <option value="Sightseeing">Sightseeing</option>
                <option value="Adventure">Adventure</option>
                <option value="Wildlife Safari">Wildlife Safari</option>
                <option value="Cultural">Cultural</option>
                <option value="Cruise">Cruise</option>
              </select>
            </div>
            <div className="acti-field">
              <label className="acti-label">Base Price (₹) *</label>
              <input
                type="number"
                min="0"
                step="0.01"
                className="acti-input"
                value={draft.base_price}
                onChange={(e) => updateField("base_price", e.target.value)}
                placeholder="e.g. 1200"
                required
              />
            </div>
            <div className="acti-field">
              <label className="acti-label">Duration *</label>
              <div style={{ display: "flex", gap: 8 }}>
                <input
                  type="number"
                  min="0.1"
                  step="0.1"
                  className="acti-input"
                  value={draft.duration}
                  onChange={(e) => updateField("duration", e.target.value)}
                  required
                />
                <select
                  className="acti-input"
                  style={{ width: 130 }}
                  value={draft.duration_unit}
                  onChange={(e) => updateField("duration_unit", e.target.value as "minutes" | "hours" | "days")}
                >
                  <option value="minutes">Minutes</option>
                  <option value="hours">Hours</option>
                  <option value="days">Days</option>
                </select>
              </div>
            </div>
            <div className="acti-field">
              <label className="acti-label">Timing (Start – End) *</label>
              <div style={{ display: "flex", gap: 8 }}>
                <input type="time" className="acti-input" value={draft.start_time} onChange={(e) => updateField("start_time", e.target.value)} required />
                <input type="time" className="acti-input" value={draft.end_time} onChange={(e) => updateField("end_time", e.target.value)} />
              </div>
            </div>
            <div className="acti-field acti-field--full">
              <label className="acti-label">Description</label>
              <textarea
                rows={2}
                className="acti-input"
                value={draft.description}
                onChange={(e) => updateField("description", e.target.value)}
                placeholder="Inclusions, highlights, or notes..."
              />
            </div>
          </div>
        </div>

        <div className="acti-form-card">
          <div className="acti-header" style={{ marginBottom: 14 }}>
            <h3 style={{ margin: 0, fontSize: 16 }}>2. Transfer Options ({draft.transfers.length})</h3>
            <button
              type="button"
              className="acti-btn-secondary"
              onClick={() => updateField("transfers", [...draft.transfers, createDefaultTransfer()])}
            >
              <Plus size={14} /> Add Transfer
            </button>
          </div>

          {draft.transfers.map((tr, idx) => (
            <ActivityTransferRow
              key={idx}
              index={idx}
              transfer={tr}
              onChange={handleTransferChange}
              onRemove={(i) =>
                updateField("transfers", draft.transfers.filter((_, k) => k !== i))
              }
            />
          ))}

          <button type="submit" className="acti-btn-primary" disabled={saving}>
            {saving ? "Saving..." : "Save Activity & Transfers"}
          </button>
        </div>
      </form>
      )}
    </div>
  );
};

export default AddActivityWizardPage;
