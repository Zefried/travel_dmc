import { useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { X, GripVertical, Plus, ArrowRight, Lock } from "lucide-react";
import api from "../../../api/axios";
import { AuthContext } from "../../../Context/AuthContext";

interface CustomItineraryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface CityOption {
  id: number;
  name: string;
  state?: {
    id: number;
    name: string;
  };
}

interface DestinationRow {
  key: number;
  cityId: string;
  nights: number;
}

const NIGHT_OPTIONS = Array.from({ length: 14 }, (_, i) => i + 1);

const TRAVELER_OPTIONS = [
  "1 room, 1 adult",
  "1 room, 2 adults",
  "1 room, 2 adults, 1 child",
  "1 room, 2 adults, 2 children",
  "2 rooms, 4 adults",
  "3 rooms, 6 adults",
  "4 rooms, 8 adults",
  "5 rooms, 10 adults",
  "More than 5 rooms (Group)",
];

export const CustomItineraryModal = ({ isOpen, onClose }: CustomItineraryModalProps) => {
  const navigate = useNavigate();
  const auth = useContext(AuthContext);
  const canCreateProposal =
    Boolean(auth?.isAuthenticated) &&
    ["agent", "admin", "subadmin"].includes((auth?.user?.role || "").toLowerCase());
  const [cities, setCities] = useState<CityOption[]>([]);
  const [loadingCities, setLoadingCities] = useState(false);

  const [destinations, setDestinations] = useState<DestinationRow[]>([
    { key: 1, cityId: "", nights: 1 },
  ]);

  const [leavingFrom, setLeavingFrom] = useState("Guwahati");
  const [nationality, setNationality] = useState("India");
  const [leavingOn, setLeavingOn] = useState("");
  const [travelers, setTravelers] = useState("1 room, 2 adults");
  const [starRating, setStarRating] = useState("any");
  const [addTransfers, setAddTransfers] = useState(true);

  useEffect(() => {
    if (!isOpen || cities.length > 0) return;

    const loadCities = async () => {
      setLoadingCities(true);
      try {
        const res = await api.get("/public/cities");
        if (res.data?.status && Array.isArray(res.data.data)) {
          setCities(res.data.data);
        }
      } catch (err) {
        console.error("Failed to load cities", err);
      } finally {
        setLoadingCities(false);
      }
    };

    loadCities();
  }, [isOpen, cities.length]);

  if (!isOpen) return null;

  const handleAddCity = () => {
    setDestinations((prev) => [
      ...prev,
      { key: Date.now(), cityId: "", nights: 1 },
    ]);
  };

  const handleRemoveCity = (key: number) => {
    if (destinations.length <= 1) return;
    setDestinations((prev) => prev.filter((row) => row.key !== key));
  };

  const handleCityChange = (key: number, cityId: string) => {
    setDestinations((prev) =>
      prev.map((row) => (row.key === key ? { ...row, cityId } : row))
    );
  };

  const handleNightsChange = (key: number, nights: number) => {
    setDestinations((prev) =>
      prev.map((row) => (row.key === key ? { ...row, nights } : row))
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canCreateProposal) {
      onClose();
      navigate("/login?mode=register");
      return;
    }

    const adultMatch = travelers.match(/(\d+)\s*adult/i);
    const childMatch = travelers.match(/(\d+)\s*child/i);
    const adults = adultMatch ? Math.max(1, Number(adultMatch[1])) : 2;
    const children = childMatch ? Math.max(0, Number(childMatch[1])) : 0;

    const stops = destinations
      .filter((d) => d.cityId !== "")
      .map((d, idx) => {
        const city = cities.find((c) => String(c.id) === d.cityId);
        return {
          uid: `stop-${Date.now()}-${idx}`,
          cityId: Number(d.cityId),
          cityName: city?.name || "City",
          nights: Math.max(1, d.nights),
          hotelId: null,
          roomTypeId: null,
          mealConfigId: null,
        };
      });

    const draft = {
      title: `Trip to ${stops.map((s) => s.cityName).join(" & ") || "Northeast"}`,
      startDate: leavingOn,
      adults,
      children,
      arrivalTime: "12:00",
      departureTime: "11:00",
      useSeasonRate: false,
      stops,
      dayActivities: {},
      dayOverrides: {},
    };

    localStorage.setItem("proposal_builder_draft_v1", JSON.stringify(draft));
    onClose();
    navigate("/dashboard/proposals/create");
  };

  const hasSelectedCity = destinations.some((d) => d.cityId !== "");

  return (
    <div className="m3-sheet-backdrop" onClick={onClose}>
      <div
        className="m3-sheet"
        style={{ maxWidth: "620px" }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="m3-custom-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="m3-sheet-handle" />
        <div className="m3-sheet-header">
          <h3 id="m3-custom-title">Create Your Trip</h3>
          <button type="button" className="m3-icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {/* DESTINATIONS */}
          <section className="m3-trip-section">
            <h4 className="m3-trip-section-label">Destinations</h4>
            <p className="m3-trip-section-help">
              Enter the cities below in the order in which they will be visited for the itinerary:
            </p>

            <div className="m3-city-rows">
              {destinations.map((row) => (
                <div key={row.key} className="m3-city-row">
                  <span className="m3-city-grip" aria-hidden="true">
                    <GripVertical size={16} />
                  </span>

                  <select
                    className="m3-input"
                    value={row.cityId}
                    onChange={(e) => handleCityChange(row.key, e.target.value)}
                    disabled={loadingCities}
                    required
                  >
                    <option value="">
                      {loadingCities ? "Loading cities..." : "Select City Name"}
                    </option>
                    {cities.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}{c.state?.name ? ` (${c.state.name})` : ""}
                      </option>
                    ))}
                  </select>

                  <select
                    className="m3-input"
                    value={row.nights}
                    onChange={(e) => handleNightsChange(row.key, Number(e.target.value))}
                  >
                    {NIGHT_OPTIONS.map((n) => (
                      <option key={n} value={n}>
                        {n} {n === 1 ? "night" : "nights"}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    className="m3-city-remove"
                    onClick={() => handleRemoveCity(row.key)}
                    disabled={destinations.length <= 1}
                    aria-label="Remove city"
                  >
                    <X size={16} />
                  </button>
                </div>
              ))}
            </div>

            <button
              type="button"
              className="m3-add-city-btn"
              onClick={handleAddCity}
            >
              <Plus size={15} />
              <span>Add Another City</span>
            </button>
          </section>

          {/* TRIP DETAILS */}
          <section className="m3-trip-section">
            <h4 className="m3-trip-section-label" style={{ marginBottom: "12px" }}>
              Trip Details
            </h4>

            <div className="m3-form-row">
              <div className="m3-field">
                <label htmlFor="m3-leaving-from">Leaving From</label>
                <input
                  id="m3-leaving-from"
                  type="text"
                  className="m3-input"
                  value={leavingFrom}
                  onChange={(e) => setLeavingFrom(e.target.value)}
                  placeholder="Guwahati"
                />
              </div>

              <div className="m3-field">
                <label htmlFor="m3-nationality">Nationality *</label>
                <select
                  id="m3-nationality"
                  className="m3-input"
                  value={nationality}
                  onChange={(e) => setNationality(e.target.value)}
                  required
                >
                  <option value="India">India</option>
                  <option value="United Kingdom">United Kingdom</option>
                  <option value="United States">United States</option>
                  <option value="Australia">Australia</option>
                  <option value="Singapore">Singapore</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>

            <div className="m3-form-row">
              <div className="m3-field">
                <label htmlFor="m3-leaving-on">Leaving on *</label>
                <input
                  id="m3-leaving-on"
                  type="date"
                  className="m3-input"
                  value={leavingOn}
                  onChange={(e) => setLeavingOn(e.target.value)}
                  required
                />
              </div>

              <div className="m3-field">
                <label htmlFor="m3-travelers">Number of Travelers *</label>
                <select
                  id="m3-travelers"
                  className="m3-input"
                  value={travelers}
                  onChange={(e) => setTravelers(e.target.value)}
                  required
                >
                  {TRAVELER_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="m3-form-row">
              <div className="m3-field">
                <label htmlFor="m3-star-rating">Star rating</label>
                <select
                  id="m3-star-rating"
                  className="m3-input"
                  value={starRating}
                  onChange={(e) => setStarRating(e.target.value)}
                >
                  <option value="any">Select (Any)</option>
                  <option value="3">3 Star</option>
                  <option value="4">4 Star</option>
                  <option value="5">5 Star</option>
                </select>
              </div>

              <label className="m3-checkbox-row">
                <input
                  type="checkbox"
                  checked={addTransfers}
                  onChange={(e) => setAddTransfers(e.target.checked)}
                />
                <span>Add Transfers</span>
              </label>
            </div>
          </section>

          {!canCreateProposal ? (
            <div style={{ padding: "14px 16px", background: "#fff7ed", border: "1px solid #fdba74", borderRadius: 12, marginTop: 8 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 700, color: "#9a3412", fontSize: 14 }}>
                <Lock size={16} /> Agent Login Required
              </div>
              <p style={{ margin: "6px 0 12px", fontSize: 13, color: "#7c2d12" }}>
                Only registered Agents can create custom itineraries. Please sign in or register as an Agent first.
              </p>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="m3-btn m3-btn-primary"
                  style={{ flex: 1, height: "42px" }}
                  onClick={() => { onClose(); navigate("/login"); }}
                >
                  Login as Agent
                </button>
                <button
                  type="button"
                  className="m3-btn"
                  style={{ flex: 1, height: "42px", border: "1px solid #cbd5e1", background: "#fff" }}
                  onClick={() => { onClose(); navigate("/login?mode=register"); }}
                >
                  Register as Agent
                </button>
              </div>
            </div>
          ) : (
            <button
              type="submit"
              className="m3-btn m3-btn-primary"
              style={{ width: "100%", height: "46px", marginTop: "6px" }}
              disabled={!leavingOn || !hasSelectedCity}
            >
              <span>Create Proposal</span>
              <ArrowRight size={18} />
            </button>
          )}
        </form>
      </div>
    </div>
  );
};
