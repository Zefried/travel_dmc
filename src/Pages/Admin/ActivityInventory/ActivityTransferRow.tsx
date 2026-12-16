import { Trash2 } from "lucide-react";

export interface TransferDraft {
  name: string;
  transfer_type: "shared" | "private";
  transfer_duration: string;
  transfer_duration_unit: "minutes" | "hours";
  transfer_price: string;
  pickup_type: "hotel_pickup" | "meeting_point" | "airport";
  pickup_description: string;
}

interface ActivityTransferRowProps {
  index: number;
  transfer: TransferDraft;
  onChange: (index: number, patch: Partial<TransferDraft>) => void;
  onRemove: (index: number) => void;
}

export const ActivityTransferRow = ({
  index,
  transfer,
  onChange,
  onRemove,
}: ActivityTransferRowProps) => {
  return (
    <div className="acti-transfer-row">
      <div className="acti-transfer-row-head">
        <strong>Transfer Option #{index + 1}</strong>
        <button type="button" className="acti-btn-danger" onClick={() => onRemove(index)}>
          <Trash2 size={12} style={{ display: "inline", marginRight: 4 }} />
          Remove
        </button>
      </div>

      <div className="acti-form-grid">
        <div className="acti-field">
          <label className="acti-label">Transfer Name *</label>
          <input
            type="text"
            className="acti-input"
            value={transfer.name}
            onChange={(e) => onChange(index, { name: e.target.value })}
            placeholder="e.g. Private Sedan Hotel Pickup"
            required
          />
        </div>

        <div className="acti-field">
          <label className="acti-label">Transfer Type *</label>
          <select
            className="acti-input"
            value={transfer.transfer_type}
            onChange={(e) =>
              onChange(index, { transfer_type: e.target.value as "shared" | "private" })
            }
          >
            <option value="shared">Shared (SIC)</option>
            <option value="private">Private Cab</option>
          </select>
        </div>

        <div className="acti-field">
          <label className="acti-label">Transfer Price (₹) *</label>
          <input
            type="number"
            min="0"
            step="0.01"
            className="acti-input"
            value={transfer.transfer_price}
            onChange={(e) => onChange(index, { transfer_price: e.target.value })}
            placeholder="e.g. 1200"
            required
          />
        </div>

        <div className="acti-field">
          <label className="acti-label">Pickup Type *</label>
          <select
            className="acti-input"
            value={transfer.pickup_type}
            onChange={(e) =>
              onChange(index, {
                pickup_type: e.target.value as "hotel_pickup" | "meeting_point" | "airport",
              })
            }
          >
            <option value="hotel_pickup">Hotel Pickup</option>
            <option value="meeting_point">Common Meeting Point</option>
            <option value="airport">Airport / Station</option>
          </select>
        </div>

        <div className="acti-field">
          <label className="acti-label">Duration</label>
          <div style={{ display: "flex", gap: 8 }}>
            <input
              type="number"
              min="1"
              className="acti-input"
              value={transfer.transfer_duration}
              onChange={(e) => onChange(index, { transfer_duration: e.target.value })}
              placeholder="30"
            />
            <select
              className="acti-input"
              style={{ width: 130 }}
              value={transfer.transfer_duration_unit}
              onChange={(e) =>
                onChange(index, {
                  transfer_duration_unit: e.target.value as "minutes" | "hours",
                })
              }
            >
              <option value="minutes">Minutes</option>
              <option value="hours">Hours</option>
            </select>
          </div>
        </div>

        <div className="acti-field">
          <label className="acti-label">Pickup Note (optional)</label>
          <input
            type="text"
            className="acti-input"
            value={transfer.pickup_description}
            onChange={(e) => onChange(index, { pickup_description: e.target.value })}
            placeholder="e.g. Pickup from hotel lobby"
          />
        </div>
      </div>
    </div>
  );
};
