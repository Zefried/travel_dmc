import { useState, type FormEvent } from "react";
import { X, Save } from "lucide-react";
import api from "../../../api/axios";

export interface VehicleRecord {
  id: number;
  vehicle_admin_id: number;
  type: string | null;
  name: string | null;
  model: string | null;
  registration_no: string | null;
  seating_capacity: number | null;
  color: string | null;
  driver_name: string | null;
  driver_phone: string | null;
  status: string | null;
}

interface VehicleEditModalProps {
  vehicle: VehicleRecord;
  onClose: () => void;
  onSaved: (updated: VehicleRecord) => void;
}

export const VehicleEditModal = ({ vehicle, onClose, onSaved }: VehicleEditModalProps) => {
  const [name, setName] = useState(vehicle.name || "");
  const [type, setType] = useState(vehicle.type || "SUV");
  const [model, setModel] = useState(vehicle.model || "");
  const [registrationNo, setRegistrationNo] = useState(vehicle.registration_no || "");
  const [seatingCapacity, setSeatingCapacity] = useState(String(vehicle.seating_capacity ?? 4));
  const [color, setColor] = useState(vehicle.color || "");
  const [driverName, setDriverName] = useState(vehicle.driver_name || "");
  const [driverPhone, setDriverPhone] = useState(vehicle.driver_phone || "");
  const [status, setStatus] = useState(vehicle.status || "active");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await api.patch(`/vehicle/${vehicle.id}`, {
        name: name.trim() || null,
        type: type.trim() || null,
        model: model.trim() || null,
        registration_no: registrationNo.trim() || null,
        seating_capacity: Number(seatingCapacity) || null,
        color: color.trim() || null,
        driver_name: driverName.trim() || null,
        driver_phone: driverPhone.trim() || null,
        status,
      });
      onSaved(res.data?.data ?? {
        ...vehicle,
        name,
        type,
        model,
        registration_no: registrationNo,
        seating_capacity: Number(seatingCapacity) || null,
        color,
        driver_name: driverName,
        driver_phone: driverPhone,
        status,
      });
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(msg || "Failed to update vehicle.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="veh-overlay" onClick={onClose}>
      <div className="veh-modal-card" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <h2 style={{ margin: 0, fontSize: 18 }}>Edit Vehicle</h2>
          <button type="button" className="veh-btn-secondary" onClick={onClose}>
            <X size={15} /> Close
          </button>
        </div>

        {error && <div className="veh-msg-err">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="veh-form-grid">
            <div className="veh-field">
              <label className="veh-label">Vehicle Name *</label>
              <input className="veh-input" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div className="veh-field">
              <label className="veh-label">Type *</label>
              <select className="veh-input" value={type} onChange={(e) => setType(e.target.value)}>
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
              <input className="veh-input" value={model} onChange={(e) => setModel(e.target.value)} />
            </div>
            <div className="veh-field">
              <label className="veh-label">Registration No *</label>
              <input className="veh-input" value={registrationNo} onChange={(e) => setRegistrationNo(e.target.value)} required />
            </div>
            <div className="veh-field">
              <label className="veh-label">Seating Capacity *</label>
              <input className="veh-input" type="number" min={1} value={seatingCapacity} onChange={(e) => setSeatingCapacity(e.target.value)} required />
            </div>
            <div className="veh-field">
              <label className="veh-label">Color</label>
              <input className="veh-input" value={color} onChange={(e) => setColor(e.target.value)} />
            </div>
            <div className="veh-field">
              <label className="veh-label">Driver Name</label>
              <input className="veh-input" value={driverName} onChange={(e) => setDriverName(e.target.value)} />
            </div>
            <div className="veh-field">
              <label className="veh-label">Driver Phone</label>
              <input className="veh-input" value={driverPhone} onChange={(e) => setDriverPhone(e.target.value)} />
            </div>
            <div className="veh-field">
              <label className="veh-label">Status</label>
              <select className="veh-input" value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 16 }}>
            <button type="button" className="veh-btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="veh-btn-primary" disabled={saving}>
              <Save size={15} /> {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
