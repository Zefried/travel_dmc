import { useState, type FormEvent } from "react";
import { X, Check, Clock, AlertTriangle } from "lucide-react";
import type { ActivityItem, DayPlanCustom, HotelItem, ScheduledActivity } from "./proposalTypes";
import { checkActivityTimeConflict, deriveActivityWindow, formatAmPm, getMealExtra, getRoomRate } from "./proposalUtils";

export const ChangeHotelModal = ({
  cityName,
  hotels,
  selectedHotelId,
  useSeasonRate,
  onSelect,
  onClose,
}: {
  cityName: string;
  hotels: HotelItem[];
  selectedHotelId: number | null;
  useSeasonRate: boolean;
  onSelect: (hotel: HotelItem) => void;
  onClose: () => void;
}) => (
  <div className="prop-overlay" onClick={onClose}>
    <div className="prop-modal" onClick={(e) => e.stopPropagation()}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h2 style={{ margin: 0, fontSize: 18 }}>Change Hotel in {cityName}</h2>
        <button type="button" className="prop-btn-secondary" onClick={onClose}><X size={14} /></button>
      </div>
      {hotels.length === 0 ? (
        <div className="prop-empty" style={{ marginTop: 14 }}>No active hotels found in {cityName}.</div>
      ) : (
        hotels.map((h) => {
          const minRoom = h.room_types?.[0];
          const rate = getRoomRate(minRoom, useSeasonRate);
          return (
            <div key={h.id} className="prop-opt-card">
              <div>
                <strong>{h.name}</strong> {h.star_rating ? `(${h.star_rating}★)` : ""}
                <div style={{ fontSize: 12, color: "#64748b" }}>{h.address || "—"}</div>
                {minRoom && <div style={{ fontSize: 12, color: "#15803d", marginTop: 3 }}>From ₹{rate.toLocaleString()} / night ({minRoom.name})</div>}
              </div>
              <button
                type="button"
                className={h.id === selectedHotelId ? "prop-btn-secondary" : "prop-btn-primary"}
                onClick={() => onSelect(h)}
              >
                {h.id === selectedHotelId ? <><Check size={14} /> Selected</> : "Select Hotel"}
              </button>
            </div>
          );
        })
      )}
    </div>
  </div>
);

export const ChangeRoomModal = ({
  hotel,
  selectedRoomId,
  selectedMealId,
  useSeasonRate,
  onSelect,
  onClose,
}: {
  hotel: HotelItem;
  selectedRoomId: number | null;
  selectedMealId: number | null;
  useSeasonRate: boolean;
  onSelect: (roomId: number, mealId: number | null) => void;
  onClose: () => void;
}) => {
  const rooms = hotel.room_types || [];
  const [mealChoice, setMealChoice] = useState<Record<number, number | null>>(() => {
    const init: Record<number, number | null> = {};
    rooms.forEach((r) => {
      const meals = (r.room_configurations || []).filter((c) => c.type === "meal");
      init[r.id] = r.id === selectedRoomId ? selectedMealId : meals[0]?.id ?? null;
    });
    return init;
  });

  return (
    <div className="prop-overlay" onClick={onClose}>
      <div className="prop-modal" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h2 style={{ margin: 0, fontSize: 18 }}>Change Room — {hotel.name}</h2>
          <button type="button" className="prop-btn-secondary" onClick={onClose}><X size={14} /></button>
        </div>
        {rooms.length === 0 ? (
          <div className="prop-empty" style={{ marginTop: 14 }}>No active room types configured for this hotel.</div>
        ) : (
          rooms.map((r) => {
            const meals = (r.room_configurations || []).filter((c) => c.type === "meal");
            const chosenMeal = meals.find((m) => m.id === mealChoice[r.id]);
            const nightly = getRoomRate(r, useSeasonRate) + getMealExtra(chosenMeal, useSeasonRate);
            return (
              <div key={r.id} className="prop-opt-card" style={{ flexWrap: "wrap" }}>
                <div style={{ flex: 1, minWidth: 220 }}>
                  <strong>{r.name}</strong> ({r.type})
                  <div style={{ fontSize: 12, color: "#64748b" }}>
                    Max Occupancy: {r.max_occupancy || r.max_adults} • ₹{nightly.toLocaleString()} / night
                  </div>
                  {meals.length > 0 && (
                    <select
                      className="prop-input"
                      style={{ marginTop: 8, maxWidth: 260 }}
                      value={mealChoice[r.id] ?? ""}
                      onChange={(e) => setMealChoice((p) => ({ ...p, [r.id]: e.target.value ? Number(e.target.value) : null }))}
                    >
                      <option value="">Room Only (EP)</option>
                      {meals.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} (+₹{getMealExtra(m, useSeasonRate).toLocaleString()})
                        </option>
                      ))}
                    </select>
                  )}
                </div>
                <button type="button" className="prop-btn-primary" onClick={() => onSelect(r.id, mealChoice[r.id] ?? null)}>
                  Select Room
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export const AddActivityModal = ({
  dayNumber,
  cityName,
  activities,
  existingOnDay,
  allDayActivities,
  adults,
  timeCtx,
  onAdd,
  onClose,
}: {
  dayNumber: number;
  cityName: string;
  activities: ActivityItem[];
  existingOnDay: ScheduledActivity[];
  allDayActivities: Record<number, ScheduledActivity[]>;
  adults: number;
  timeCtx: { isFirstDay: boolean; isLastDay: boolean; arrivalTime: string; departureTime: string };
  onAdd: (item: ScheduledActivity) => void;
  onClose: () => void;
}) => {
  const [selectedTransfer, setSelectedTransfer] = useState<Record<number, number | "none">>({});

  return (
    <div className="prop-overlay" onClick={onClose}>
      <div className="prop-modal" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 18 }}>Add Activity — Day {dayNumber} ({cityName})</h2>
            <p style={{ margin: "3px 0 0", fontSize: 12, color: "#64748b" }}>
              30-min AM/PM buffer enforced against scheduled activities{timeCtx.isFirstDay ? ` & arrival (${formatAmPm(timeCtx.arrivalTime)})` : ""}{timeCtx.isLastDay ? ` & departure (${formatAmPm(timeCtx.departureTime)})` : ""}.
            </p>
          </div>
          <button type="button" className="prop-btn-secondary" onClick={onClose}><X size={14} /></button>
        </div>

        {activities.length === 0 ? (
          <div className="prop-empty" style={{ marginTop: 14 }}>No activities added for {cityName} yet.</div>
        ) : (
          activities.map((act) => {
            const { startTime, endTime } = deriveActivityWindow(act);
            const conflict = checkActivityTimeConflict(act, existingOnDay, {
              ...timeCtx,
              currentDayNumber: dayNumber,
              allDayActivities,
            });
            const transfers = act.activity_transfers || [];
            const chosenId = selectedTransfer[act.id] ?? (transfers[0]?.id ?? "none");
            const chosenTransfer = chosenId === "none" ? undefined : transfers.find((t) => t.id === chosenId);
            const actCost = Number(act.base_price || 0) * Math.max(1, adults) + Number(chosenTransfer?.transfer_price || 0);

            return (
              <div key={act.id} className="prop-opt-card" style={{ flexWrap: "wrap", opacity: conflict.conflict ? 0.68 : 1 }}>
                <div style={{ flex: 1, minWidth: 240 }}>
                  <strong>{act.name}</strong> {act.category ? `• ${act.category}` : ""}
                  <div style={{ fontSize: 12, color: "#475569", marginTop: 3 }}>
                    <Clock size={12} style={{ display: "inline", marginRight: 4 }} />
                    {formatAmPm(startTime)} – {formatAmPm(endTime)} • Total ₹{actCost.toLocaleString()}
                  </div>
                  {transfers.length > 0 && (
                    <select
                      className="prop-input"
                      style={{ marginTop: 7, maxWidth: 280 }}
                      value={chosenId}
                      onChange={(e) => setSelectedTransfer((p) => ({ ...p, [act.id]: e.target.value === "none" ? "none" : Number(e.target.value) }))}
                    >
                      <option value="none">No Transfer (₹0)</option>
                      {transfers.map((tr) => (
                        <option key={tr.id} value={tr.id}>
                          {tr.name} ({tr.transfer_type}) • +₹{Number(tr.transfer_price).toLocaleString()}
                        </option>
                      ))}
                    </select>
                  )}
                  {conflict.conflict && (
                    <div className="prop-conflict">
                      <AlertTriangle size={11} style={{ display: "inline", marginRight: 4 }} />
                      {conflict.reason}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  className="prop-btn-primary"
                  disabled={conflict.conflict}
                  onClick={() =>
                    onAdd({
                      uid: `${act.id}-${Date.now()}`,
                      activityId: act.id,
                      name: act.name,
                      startTime,
                      endTime,
                      basePrice: Number(act.base_price || 0),
                      transferId: chosenTransfer?.id ?? null,
                      transferName: chosenTransfer?.name ?? null,
                      transferPrice: Number(chosenTransfer?.transfer_price || 0),
                    })
                  }
                >
                  Add
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export const ChangeDayModal = ({
  dayNumber,
  initialTitle,
  initialOverride,
  onSave,
  onClose,
}: {
  dayNumber: number;
  initialTitle: string;
  initialOverride?: DayPlanCustom;
  onSave: (data: DayPlanCustom) => void;
  onClose: () => void;
}) => {
  const [title, setTitle] = useState(initialOverride?.title || initialTitle);
  const [notes, setNotes] = useState(initialOverride?.notes || "");
  const [transferLabel, setTransferLabel] = useState(initialOverride?.transferLabel || "");
  const [transferPrice, setTransferPrice] = useState(String(initialOverride?.transferPrice ?? 0));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSave({
      title: title.trim() || initialTitle,
      notes: notes.trim(),
      transferLabel: transferLabel.trim(),
      transferPrice: Math.max(0, Number(transferPrice) || 0),
    });
  };

  return (
    <div className="prop-overlay" onClick={onClose}>
      <div className="prop-modal" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <h2 style={{ margin: 0, fontSize: 18 }}>Customize Day {dayNumber}</h2>
          <button type="button" className="prop-btn-secondary" onClick={onClose}><X size={14} /></button>
        </div>
        <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div className="prop-field">
            <label className="prop-label">Day Title</label>
            <input className="prop-input" value={title} onChange={(e) => setTitle(e.target.value)} required />
          </div>
          <div className="prop-field">
            <label className="prop-label">Day Transfer / Cab Label (Optional)</label>
            <input className="prop-input" placeholder="e.g. Airport Pickup Sedan" value={transferLabel} onChange={(e) => setTransferLabel(e.target.value)} />
          </div>
          <div className="prop-field">
            <label className="prop-label">Transfer Cost (₹)</label>
            <input className="prop-input" type="number" min={0} value={transferPrice} onChange={(e) => setTransferPrice(e.target.value)} />
          </div>
          <div className="prop-field">
            <label className="prop-label">Notes / Highlights</label>
            <textarea className="prop-input" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
            <button type="button" className="prop-btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="prop-btn-primary">Save Day</button>
          </div>
        </form>
      </div>
    </div>
  );
};
