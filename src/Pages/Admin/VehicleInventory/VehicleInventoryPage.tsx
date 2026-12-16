import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Pencil, Trash2 } from "lucide-react";
import api from "../../../api/axios";
import { VehicleEditModal, type VehicleRecord } from "./VehicleEditModal";
import "./VehicleInventory.css";

interface VehicleAdmin {
  id: number;
  name: string;
  phone: string;
  email: string;
}

const VehicleInventoryPage = () => {
  const [admins, setAdmins] = useState<VehicleAdmin[]>([]);
  const [selectedAdminId, setSelectedAdminId] = useState<string>("");
  const [vehicles, setVehicles] = useState<VehicleRecord[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editingVehicle, setEditingVehicle] = useState<VehicleRecord | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const [adminsRes, vehRes] = await Promise.all([
          api.get("/admin/vehicle-admins/list"),
          api.get("/vehicle/list?per_page=100"),
        ]);
        const adminRows: VehicleAdmin[] = adminsRes.data?.data || [];
        const vehRows: VehicleRecord[] = vehRes.data?.data?.data || [];
        setAdmins(adminRows);
        setVehicles(vehRows);
      } catch {
        setError("Failed to load vehicle inventory.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const adminMap = useMemo(() => {
    const m = new Map<number, string>();
    admins.forEach((a) => m.set(a.id, a.name));
    return m;
  }, [admins]);

  const filteredVehicles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vehicles.filter((v) => {
      if (selectedAdminId && Number(v.vehicle_admin_id) !== Number(selectedAdminId)) {
        return false;
      }
      if (!q) return true;
      return (
        (v.name || "").toLowerCase().includes(q) ||
        (v.model || "").toLowerCase().includes(q) ||
        (v.registration_no || "").toLowerCase().includes(q) ||
        (v.driver_name || "").toLowerCase().includes(q) ||
        (v.type || "").toLowerCase().includes(q)
      );
    });
  }, [vehicles, selectedAdminId, search]);

  const handleDelete = async (v: VehicleRecord) => {
    if (!window.confirm(`Delete vehicle "${v.name || v.registration_no || v.id}"?`)) return;
    setError("");
    try {
      await api.delete(`/vehicle/${v.id}`);
      setVehicles((prev) => prev.filter((item) => item.id !== v.id));
    } catch {
      setError("Failed to delete vehicle.");
    }
  };

  return (
    <div className="veh-container">
      <div className="veh-header">
        <div>
          <h1 className="veh-title">Vehicle Inventory</h1>
          <p className="veh-subtitle">Filter by Vehicle Admin, inspect fleet details, edit, or delete.</p>
        </div>
        <div className="veh-header-actions">
          <Link to="/dashboard/vehicles/add" className="veh-btn-primary">
            <Plus size={16} /> Add Vehicle
          </Link>
        </div>
      </div>

      {error && <div className="veh-msg-err">{error}</div>}

      <div className="veh-filter-bar">
        <div className="veh-field">
          <label className="veh-label">Vehicle Admin</label>
          <select className="veh-input" value={selectedAdminId} onChange={(e) => setSelectedAdminId(e.target.value)}>
            <option value="">All Vehicle Admins ({vehicles.length})</option>
            {admins.map((a) => (
              <option key={a.id} value={a.id}>{a.name} ({a.phone})</option>
            ))}
          </select>
        </div>
        <div className="veh-field">
          <label className="veh-label">Search Fleet</label>
          <input
            className="veh-input"
            placeholder="Search name, model, reg no, driver..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <div className="veh-empty">Loading vehicles...</div>
      ) : filteredVehicles.length === 0 ? (
        <div className="veh-empty">No vehicles found. Click "+ Add Vehicle" to register one.</div>
      ) : (
        <div className="veh-grid">
          {filteredVehicles.map((v) => (
            <article key={v.id} className="veh-card">
              <div className="veh-card-head">
                <div>
                  <h3 className="veh-card-title">{v.name || v.model || `Vehicle #${v.id}`}</h3>
                  <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>
                    Admin: {adminMap.get(v.vehicle_admin_id) || `#${v.vehicle_admin_id}`}
                  </div>
                </div>
                {v.type && <span className="veh-type-badge">{v.type}</span>}
              </div>

              <div className="veh-meta-grid">
                <span><strong>Model:</strong> {v.model || "—"}</span>
                <span><strong>Reg No:</strong> {v.registration_no || "—"}</span>
                <span><strong>Seats:</strong> {v.seating_capacity ?? "—"}</span>
                <span><strong>Color:</strong> {v.color || "—"}</span>
                <span><strong>Driver:</strong> {v.driver_name || "—"}</span>
                <span><strong>Phone:</strong> {v.driver_phone || "—"}</span>
              </div>

              <div className="veh-card-footer">
                <span className={v.status === "active" ? "veh-badge-active" : "veh-badge-inactive"}>
                  {v.status || "active"}
                </span>
                <div style={{ display: "flex", gap: 6 }}>
                  <button type="button" className="veh-btn-secondary" onClick={() => setEditingVehicle(v)}>
                    <Pencil size={13} /> Edit
                  </button>
                  <button type="button" className="veh-btn-danger" title="Delete Vehicle" onClick={() => handleDelete(v)}>
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {editingVehicle && (
        <VehicleEditModal
          vehicle={editingVehicle}
          onClose={() => setEditingVehicle(null)}
          onSaved={(updated) => {
            setVehicles((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
            setEditingVehicle(null);
          }}
        />
      )}
    </div>
  );
};

export default VehicleInventoryPage;
