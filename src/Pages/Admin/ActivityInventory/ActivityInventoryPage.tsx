import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Clock, MapPin, Plus, Eye, Pencil, Trash2 } from "lucide-react";
import api from "../../../api/axios";
import { ActivityEditModal } from "./ActivityEditModal";
import { ActivityTransfersModal, type TransferRecord } from "./ActivityTransfersModal";
import "./ActivityInventory.css";

interface LocationItem {
  id: number;
  name: string;
  state_id?: number;
}

interface ActivityItem {
  id: number;
  state_id: number;
  city_id: number;
  name: string;
  category: string | null;
  description: string | null;
  duration: number;
  duration_unit: string;
  start_time: string;
  end_time: string | null;
  base_price: string | number;
  status: string;
  city?: { id: number; name: string };
  state?: { id: number; name: string };
  activity_transfers?: TransferRecord[];
}

const ActivityInventoryPage = () => {
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [states, setStates] = useState<LocationItem[]>([]);
  const [cities, setCities] = useState<LocationItem[]>([]);
  const [selectedStateId, setSelectedStateId] = useState<number | "">("");
  const [selectedCityId, setSelectedCityId] = useState<number | "">("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [transfersModalActivityId, setTransfersModalActivityId] = useState<number | null>(null);
  const [editingActivity, setEditingActivity] = useState<ActivityItem | null>(null);

  const selectedActivity = useMemo(
    () => activities.find((a) => a.id === transfersModalActivityId) ?? null,
    [activities, transfersModalActivityId]
  );

  const handleDeleteActivity = async (act: ActivityItem) => {
    if (!window.confirm(`Delete "${act.name}" and all its transfers?`)) return;
    try {
      await api.delete(`/activity/${act.id}`);
      setActivities((prev) => prev.filter((a) => a.id !== act.id));
      if (transfersModalActivityId === act.id) setTransfersModalActivityId(null);
    } catch {
      setError("Failed to delete activity.");
    }
  };

  useEffect(() => {
    const loadActivities = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await api.get("/activity/list", { params: { per_page: 100 } });
        if (res.data?.status) {
          const rows: ActivityItem[] = res.data.data?.data || res.data.data || [];
          const stList: LocationItem[] = res.data.location_data?.states || [];
          const ctList: LocationItem[] = res.data.location_data?.cities || [];

          setActivities(rows);
          setStates(stList);
          setCities(ctList);

          if (stList.length > 0) {
            setSelectedStateId(stList[0].id);
            const firstCity = ctList.find((c) => c.state_id === stList[0].id);
            setSelectedCityId(firstCity ? firstCity.id : "");
          }
        }
      } catch (err: any) {
        setError(err?.response?.data?.message || "Failed to load activities.");
      } finally {
        setLoading(false);
      }
    };

    loadActivities();
  }, []);

  const availableCities = useMemo(() => {
    if (!selectedStateId) return cities;
    return cities.filter((c) => c.state_id === selectedStateId);
  }, [cities, selectedStateId]);

  const filteredActivities = useMemo(() => {
    return activities.filter((a) => {
      if (selectedStateId && a.state_id !== selectedStateId) return false;
      if (selectedCityId && a.city_id !== selectedCityId) return false;
      return true;
    });
  }, [activities, selectedStateId, selectedCityId]);

  return (
    <div className="acti-container">
      <div className="acti-header">
        <div>
          <h1 className="acti-title">Activity Inventory</h1>
          <p className="acti-subtitle">
            Browse activities & transfer options by state and city.
          </p>
        </div>
        <Link to="/dashboard/activities/add" className="acti-btn-primary">
          <Plus size={16} />
          <span>Add Activity & Transfers</span>
        </Link>
      </div>

      {loading && <div className="acti-empty">Loading activities...</div>}
      {error && <div className="acti-msg-err">{error}</div>}

      {!loading && !error && (
        <>
          <div className="acti-filter-card">
            <div className="acti-field">
              <label htmlFor="acti-state" className="acti-label">State</label>
              <select
                id="acti-state"
                className="acti-input"
                value={selectedStateId}
                onChange={(e) => {
                  const val = e.target.value ? Number(e.target.value) : "";
                  setSelectedStateId(val);
                  const firstCity = val ? cities.find((c) => c.state_id === val) : undefined;
                  setSelectedCityId(firstCity ? firstCity.id : "");
                }}
              >
                {states.length === 0 ? (
                  <option value="">No states with activities</option>
                ) : (
                  states.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))
                )}
              </select>
            </div>

            <div className="acti-field">
              <label htmlFor="acti-city" className="acti-label">City</label>
              <select
                id="acti-city"
                className="acti-input"
                value={selectedCityId}
                onChange={(e) =>
                  setSelectedCityId(e.target.value ? Number(e.target.value) : "")
                }
              >
                {availableCities.length === 0 ? (
                  <option value="">No cities with activities</option>
                ) : (
                  availableCities.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))
                )}
              </select>
            </div>
          </div>

          {filteredActivities.length === 0 ? (
            <div className="acti-empty">
              No activities added yet. Click "+ Add Activity & Transfers" to create one.
            </div>
          ) : (
            <div className="acti-grid">
              {filteredActivities.map((act) => (
                <article key={act.id} className="acti-card">
                  <div className="acti-card-head">
                    <h3 className="acti-card-title">{act.name}</h3>
                    {act.category && <span className="acti-cat-badge">{act.category}</span>}
                  </div>

                  <div className="acti-meta-row">
                    <span>
                      <MapPin size={13} style={{ display: "inline", marginRight: 4 }} />
                      {act.city?.name || "—"}
                    </span>
                    <span>
                      <Clock size={13} style={{ display: "inline", marginRight: 4 }} />
                      {act.duration} {act.duration_unit} ({act.start_time?.slice(0, 5)}
                      {act.end_time ? `–${act.end_time.slice(0, 5)}` : ""})
                    </span>
                  </div>

                  {act.description && <p className="acti-desc">{act.description}</p>}

                  {act.activity_transfers && act.activity_transfers.length > 0 && (
                    <div className="acti-transfers-box">
                      {act.activity_transfers.map((tr) => (
                        <span key={tr.id} className="acti-transfer-chip">
                          {tr.name} ({tr.transfer_type}) • ₹{Number(tr.transfer_price).toLocaleString()}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="acti-card-footer">
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      <button
                        type="button"
                        className="acti-btn-secondary"
                        style={{ padding: "5px 10px", fontSize: 12 }}
                        onClick={() => setTransfersModalActivityId(act.id)}
                      >
                        <Eye size={13} /> {act.activity_transfers?.length ?? 0} Transfer(s)
                      </button>
                      <button
                        type="button"
                        className="acti-btn-secondary"
                        style={{ padding: "5px 8px", fontSize: 12 }}
                        title="Edit Activity"
                        onClick={() => setEditingActivity(act)}
                      >
                        <Pencil size={13} />
                      </button>
                      <button
                        type="button"
                        className="acti-btn-danger"
                        style={{ padding: "5px 8px", fontSize: 12 }}
                        title="Delete Activity"
                        onClick={() => handleDeleteActivity(act)}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                    <span className="acti-price">
                      ₹{Number(act.base_price).toLocaleString()}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      {selectedActivity && (
        <ActivityTransfersModal
          activityId={selectedActivity.id}
          activityName={selectedActivity.name}
          subtitle={`${selectedActivity.city?.name || "—"} • ${selectedActivity.duration} ${selectedActivity.duration_unit} • Base ₹${Number(selectedActivity.base_price).toLocaleString()}`}
          transfers={selectedActivity.activity_transfers ?? []}
          onClose={() => setTransfersModalActivityId(null)}
          onTransfersChanged={(activityId, nextTransfers) => {
            setActivities((prev) =>
              prev.map((a) =>
                a.id === activityId ? { ...a, activity_transfers: nextTransfers } : a
              )
            );
          }}
        />
      )}

      {editingActivity && (
        <ActivityEditModal
          activity={editingActivity}
          onClose={() => setEditingActivity(null)}
          onSaved={(updated) => {
            setActivities((prev) =>
              prev.map((a) => (a.id === updated.id ? { ...a, ...updated } : a))
            );
            setEditingActivity(null);
          }}
        />
      )}
    </div>
  );
};

export default ActivityInventoryPage;
