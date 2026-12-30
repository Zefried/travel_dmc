import { useContext, useState, type FormEvent } from "react";
import { X, Save } from "lucide-react";
import { AuthContext } from "../../../Context/AuthContext";

const CUSTOMER_TYPES = [
  "Repeat",
  "Referred",
  "Walk-in",
  "Family/Friend",
  "Online",
  "Corporates",
  "Community Group",
];

export interface SaveProposalFormValues {
  customer_name: string;
  customer_type: string;
  title: string;
  estimated_booking_date: string;
  flights_booked: boolean;
  markup_type: "percentage" | "flat";
  markup_value: number;
}

export const SaveProposalModal = ({
  initialTitle,
  netPrice,
  saving,
  onSave,
  onClose,
}: {
  initialTitle: string;
  netPrice: number;
  saving: boolean;
  onSave: (values: SaveProposalFormValues) => void;
  onClose: () => void;
}) => {
  const auth = useContext(AuthContext);
  const isCustomer = auth?.user?.role === "user";
  const [customerName, setCustomerName] = useState(isCustomer ? auth?.user?.name || "" : "");
  const [customerType, setCustomerType] = useState("Referred");
  const [title, setTitle] = useState(initialTitle);
  const [estimatedDate, setEstimatedDate] = useState(new Date().toISOString().slice(0, 10));
  const [flightsBooked, setFlightsBooked] = useState(false);
  const [markupType, setMarkupType] = useState<"percentage" | "flat">("percentage");
  const [markupValue, setMarkupValue] = useState("5");

  const numMarkup = isCustomer ? 0 : Math.max(0, Number(markupValue) || 0);
  const grossPrice = isCustomer
    ? netPrice
    : markupType === "flat"
      ? Math.round(netPrice + numMarkup)
      : Math.round(netPrice + (netPrice * numMarkup) / 100);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSave({
      customer_name: customerName.trim(),
      customer_type: customerType,
      title: title.trim() || initialTitle,
      estimated_booking_date: estimatedDate,
      flights_booked: flightsBooked,
      markup_type: isCustomer ? "flat" : markupType,
      markup_value: isCustomer ? 0 : numMarkup,
    });
  };

  return (
    <div className="prop-overlay" onClick={onClose}>
      <div className="prop-modal" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <h2 style={{ margin: 0, fontSize: 18 }}>Save Proposal Details</h2>
          <button type="button" className="prop-btn-secondary" onClick={onClose}><X size={14} /></button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div className="prop-config-grid">
            <div className="prop-field">
              <label className="prop-label">Customer Name *</label>
              <input className="prop-input" placeholder="e.g. Rahul Sharma" value={customerName} onChange={(e) => setCustomerName(e.target.value)} required />
            </div>
            <div className="prop-field">
              <label className="prop-label">Trip Name *</label>
              <input className="prop-input" value={title} onChange={(e) => setTitle(e.target.value)} required />
            </div>
          </div>

          <div className="prop-field">
            <label className="prop-label">Customer Type</label>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
              {CUSTOMER_TYPES.map((t) => (
                <label key={t} style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 13, cursor: "pointer" }}>
                  <input type="radio" name="customer_type" checked={customerType === t} onChange={() => setCustomerType(t)} />
                  {t}
                </label>
              ))}
            </div>
          </div>

          <div className="prop-config-grid">
            <div className="prop-field">
              <label className="prop-label">Estimated Booking Date</label>
              <input type="date" className="prop-input" value={estimatedDate} onChange={(e) => setEstimatedDate(e.target.value)} />
            </div>
            <div className="prop-field">
              <label className="prop-label">Are Flights Booked?</label>
              <div style={{ display: "flex", gap: 14, paddingTop: 6 }}>
                <label style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 13 }}>
                  <input type="radio" checked={flightsBooked} onChange={() => setFlightsBooked(true)} /> Yes
                </label>
                <label style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 13 }}>
                  <input type="radio" checked={!flightsBooked} onChange={() => setFlightsBooked(false)} /> No
                </label>
              </div>
            </div>
          </div>

          {!isCustomer && (
            <div className="prop-config-grid">
              <div className="prop-field">
                <label className="prop-label">Add Agent Markup</label>
                <input type="number" min={0} className="prop-input" value={markupValue} onChange={(e) => setMarkupValue(e.target.value)} />
              </div>
              <div className="prop-field">
                <label className="prop-label">Markup Type</label>
                <select className="prop-input" value={markupType} onChange={(e) => setMarkupType(e.target.value as "percentage" | "flat")}>
                  <option value="percentage">Percentage (%)</option>
                  <option value="flat">Flat (₹)</option>
                </select>
              </div>
            </div>
          )}

          <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 10, padding: 12, fontSize: 13 }}>
            {isCustomer ? (
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>Total Price:</span><strong style={{ color: "#0f172a" }}>₹{netPrice.toLocaleString()}</strong>
              </div>
            ) : (
              <>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>Net Price:</span><strong>₹{netPrice.toLocaleString()}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}>
                  <span>Gross Price (incl. Markup):</span><strong style={{ color: "#15803d" }}>₹{grossPrice.toLocaleString()}</strong>
                </div>
              </>
            )}
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
            <button type="button" className="prop-btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="prop-btn-primary" disabled={saving}>
              <Save size={14} /> {saving ? "Saving..." : "Save Proposal"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
