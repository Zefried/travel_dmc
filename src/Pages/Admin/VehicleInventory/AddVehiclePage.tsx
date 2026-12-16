import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { RotateCcw, Save, FileSpreadsheet, PenLine, ArrowLeftRight } from "lucide-react";
import api from "../../../api/axios";
import { VehicleBulkUploadPanel } from "./VehicleBulkUploadPanel";
import "./VehicleInventory.css";

const DRAFT_KEY = "vehicle_add_draft_v1";

interface VehicleAdmin {
  id: number;
  name: string;
  phone: string;
}

const INITIAL_DRAFT = {
  vehicle_admin_id: "",
  type: "SUV",
  name: "",
  model: "",
  registration_no: "",
  seating_capacity: "6",
  color: "",
  driver_name: "",
  driver_phone: "",
  status: "active",
};

const AddVehiclePage = () => {
  const navigate = useNavigate();
  const [admins, setAdmins] = useState<VehicleAdmin[]>([]);
  const [draft, setDraft] = useState(() => {
    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      if (saved) return { ...INITIAL_DRAFT, ...JSON.parse(saved) };
    } catch {
      // ignore
    }
    return INITIAL_DRAFT;
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [entryMode, setEntryMode] = useState<"choose" | "manual" | "bulk">("choose");

  useEffect(() => {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  }, [draft]);

  useEffect(() => {
    api.get("/admin/vehicle-admins/list").then((res) => {
      const rows: VehicleAdmin[] = res.data?.data || [];
      setAdmins(rows);
      if (!draft.vehicle_admin_id && rows.length > 0) {
        setDraft((p: typeof INITIAL_DRAFT) => ({ ...p, vehicle_admin_id: String(rows[0].id) }));
      }
    }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      await api.post("/vehicle", {
        ...draft,
        vehicle_admin_id: Number(draft.vehicle_admin_id),
        seating_capacity: Number(draft.seating_capacity) || null,
      });
      localStorage.removeItem(DRAFT_KEY);
      setSuccess("Vehicle registered! Redirecting...");
      setTimeout(() => navigate("/dashboard/vehicles"), 700);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(msg || "Failed to register vehicle.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="veh-container">
      <div className="veh-header">
        <div>
          <h1 className="veh-title">Add Vehicle</h1>
          <p className="veh-subtitle">Register a vehicle under a Vehicle Admin (auto-saved locally).</p>
        </div>
        <div className="veh-header-actions">
          {entryMode !== "choose" && (
            <button type="button" className="veh-btn-secondary" onClick={() => setEntryMode("choose")}>
              <ArrowLeftRight size={14} /> Switch Mode
            </button>
          )}
          {entryMode === "manual" && (
            <button
              type="button"
              className="veh-btn-secondary"
              onClick={() => {
                localStorage.removeItem(DRAFT_KEY);
                setDraft({ ...INITIAL_DRAFT, vehicle_admin_id: admins[0] ? String(admins[0].id) : "" });
              }}
            >
              <RotateCcw size={14} /> Reset Draft
            </button>
          )}
          <Link to="/dashboard/vehicles" className="veh-btn-secondary">← Back to Vehicles</Link>
        </div>
      </div>

      {entryMode === "choose" && (
        <div className="veh-modal-backdrop">
          <div className="veh-choice-card">
            <h2 style={{ margin: "0 0 6px", fontSize: 20 }}>How would you like to add vehicles?</h2>
            <p style={{ margin: "0 0 18px", fontSize: 13, color: "#64748b" }}>
              Choose between single manual registration or bulk import via CSV / Excel.
            </p>
            <div className="veh-modal-options">
              <button type="button" className="veh-modal-opt" onClick={() => setEntryMode("manual")}>
                <PenLine size={24} color="#2563eb" />
                <strong>Manual Entry</strong>
                <span>Register one vehicle with driver details step-by-step.</span>
              </button>
              <button type="button" className="veh-modal-opt" onClick={() => setEntryMode("bulk")}>
                <FileSpreadsheet size={24} color="#16a34a" />
                <strong>Bulk Upload (CSV / Excel)</strong>
                <span>Select Vehicle Admin, preview fleet rows, and stream import.</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {error && <div className="veh-msg-err">{error}</div>}
      {success && <div className="veh-msg-ok">{success}</div>}

      {entryMode === "bulk" && (
        <VehicleBulkUploadPanel
          admins={admins}
          vehicleAdminId={draft.vehicle_admin_id}
          onAdminChange={(id) => setDraft((p: typeof INITIAL_DRAFT) => ({ ...p, vehicle_admin_id: id }))}
        />
      )}

      {entryMode === "manual" && (
      <form className="veh-form-card" onSubmit={handleSubmit}>
        <div className="veh-form-grid">
          <div className="veh-field">
            <label className="veh-label">Vehicle Admin *</label>
            <select
              className="veh-input"
              value={draft.vehicle_admin_id}
              onChange={(e) => setDraft((p: typeof INITIAL_DRAFT) => ({ ...p, vehicle_admin_id: e.target.value }))}
              required
            >
              <option value="">Select Vehicle Admin</option>
              {admins.map((a) => <option key={a.id} value={a.id}>{a.name} ({a.phone})</option>)}
            </select>
          </div>
          <div className="veh-field">
            <label className="veh-label">Vehicle Name *</label>
            <input className="veh-input" placeholder="e.g. Innova Crysta" value={draft.name} onChange={(e) => setDraft((p: typeof INITIAL_DRAFT) => ({ ...p, name: e.target.value }))} required />
          </div>
          <div className="veh-field">
            <label className="veh-label">Type *</label>
            <select className="veh-input" value={draft.type} onChange={(e) => setDraft((p: typeof INITIAL_DRAFT) => ({ ...p, type: e.target.value }))}>
              <option value="Sedan">Sedan</option>
              <option value="SUV">SUV</option>
              <option value="Hatchback">Hatchback</option>
              <option value="Tempo Traveller">Tempo Traveller</option>
              <option value="Bus">Bus</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div className="veh-field">
            <label className="veh-label">Model</label>
            <input className="veh-input" placeholder="e.g. 2024 ZX" value={draft.model} onChange={(e) => setDraft((p: typeof INITIAL_DRAFT) => ({ ...p, model: e.target.value }))} />
          </div>
          <div className="veh-field">
            <label className="veh-label">Registration No *</label>
            <input className="veh-input" placeholder="e.g. AS-01-AB-1234" value={draft.registration_no} onChange={(e) => setDraft((p: typeof INITIAL_DRAFT) => ({ ...p, registration_no: e.target.value }))} required />
          </div>
          <div className="veh-field">
            <label className="veh-label">Seating Capacity *</label>
            <input className="veh-input" type="number" min={1} value={draft.seating_capacity} onChange={(e) => setDraft((p: typeof INITIAL_DRAFT) => ({ ...p, seating_capacity: e.target.value }))} required />
          </div>
          <div className="veh-field">
            <label className="veh-label">Color</label>
            <input className="veh-input" placeholder="e.g. White" value={draft.color} onChange={(e) => setDraft((p: typeof INITIAL_DRAFT) => ({ ...p, color: e.target.value }))} />
          </div>
          <div className="veh-field">
            <label className="veh-label">Driver Name</label>
            <input className="veh-input" value={draft.driver_name} onChange={(e) => setDraft((p: typeof INITIAL_DRAFT) => ({ ...p, driver_name: e.target.value }))} />
          </div>
          <div className="veh-field">
            <label className="veh-label">Driver Phone</label>
            <input className="veh-input" value={draft.driver_phone} onChange={(e) => setDraft((p: typeof INITIAL_DRAFT) => ({ ...p, driver_phone: e.target.value }))} />
          </div>
          <div className="veh-field">
            <label className="veh-label">Status</label>
            <select className="veh-input" value={draft.status} onChange={(e) => setDraft((p: typeof INITIAL_DRAFT) => ({ ...p, status: e.target.value }))}>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>

        <div style={{ marginTop: 18 }}>
          <button type="submit" className="veh-btn-primary" disabled={saving}>
            <Save size={15} /> {saving ? "Saving..." : "Register Vehicle"}
          </button>
        </div>
      </form>
      )}
    </div>
  );
};

export default AddVehiclePage;
