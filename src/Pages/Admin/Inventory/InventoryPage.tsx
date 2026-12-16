import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BarChart3, Building2, MapPin, Plus, Star } from "lucide-react";
import api from "../../../api/axios";
import "./InventoryPage.css";

interface StateOption {
  id: number;
  country_id: number;
  name: string;
}

interface CityOption {
  id: number;
  state_id: number;
  name: string;
}

interface PrimaryImage {
  id: number;
  image_url: string;
  image_name: string;
}

interface InventoryProperty {
  id: number;
  name: string;
  type: string;
  star_rating: number | null;
  state_id: number;
  city_id: number;
  description: string | null;
  address: string | null;
  status: string;
  room_types_count?: number;
  primary_image?: PrimaryImage | null;
}

const resolveImageUrl = (path?: string | null): string | null => {
  if (!path) return null;
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  const apiUrl = import.meta.env.VITE_API_URL?.replace(/\/$/, "") || "";
  const cleanPath = path.replace(/^\/?(storage\/)?/, "");
  return `${apiUrl}/storage/${cleanPath}`;
};

const InventoryPage = () => {
  const [properties, setProperties] = useState<InventoryProperty[]>([]);
  const [states, setStates] = useState<StateOption[]>([]);
  const [cities, setCities] = useState<CityOption[]>([]);

  const [selectedStateId, setSelectedStateId] = useState<number | "">("");
  const [selectedCityId, setSelectedCityId] = useState<number | "">("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadInventory = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await api.get("/admin/properties/options");
        if (res.data?.status) {
          const loadedProps: InventoryProperty[] = res.data.data || [];
          const loadedStates: StateOption[] = res.data.location_data?.states || [];
          const loadedCities: CityOption[] = res.data.location_data?.cities || [];

          setProperties(loadedProps);
          setStates(loadedStates);
          setCities(loadedCities);

          if (loadedStates.length > 0) {
            const firstState = loadedStates[0];
            setSelectedStateId(firstState.id);
            const firstCity = loadedCities.find((c) => c.state_id === firstState.id);
            setSelectedCityId(firstCity ? firstCity.id : "");
          }
        }
      } catch (err: any) {
        setError(err?.response?.data?.message || "Failed to load property inventory.");
      } finally {
        setLoading(false);
      }
    };

    loadInventory();
  }, []);

  const availableCities = useMemo(() => {
    if (!selectedStateId) return cities;
    return cities.filter((c) => c.state_id === selectedStateId);
  }, [cities, selectedStateId]);

  const handleStateChange = (value: string) => {
    const stateId = value ? Number(value) : "";
    setSelectedStateId(stateId);
    if (stateId) {
      const firstCity = cities.find((c) => c.state_id === stateId);
      setSelectedCityId(firstCity ? firstCity.id : "");
    } else {
      setSelectedCityId("");
    }
  };

  const filteredProperties = useMemo(() => {
    return properties.filter((p) => {
      if (selectedStateId && p.state_id !== selectedStateId) return false;
      if (selectedCityId && p.city_id !== selectedCityId) return false;
      return true;
    });
  }, [properties, selectedStateId, selectedCityId]);

  const selectedCityName = cities.find((c) => c.id === selectedCityId)?.name;

  return (
    <div className="inv-container">
      <div className="inv-header">
        <div>
          <h1 className="inv-title">Inventory</h1>
          <p className="inv-subtitle">
            Browse available properties by state and city.
          </p>
        </div>
        <Link to="/dashboard/inventory/add" className="inv-add-btn">
          <Plus size={16} />
          <span>Add Property</span>
        </Link>
      </div>

      {loading && <div className="inv-state-msg">Loading inventory...</div>}

      {error && <div className="inv-state-msg inv-error">{error}</div>}

      {!loading && !error && (
        <>
          <div className="inv-filter-card">
            <div className="inv-filter-group">
              <label htmlFor="inv-state" className="inv-filter-label">
                State
              </label>
              <select
                id="inv-state"
                className="inv-select"
                value={selectedStateId}
                onChange={(e) => handleStateChange(e.target.value)}
              >
                {states.length === 0 ? (
                  <option value="">No states with properties</option>
                ) : (
                  states.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.name}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="inv-filter-group">
              <label htmlFor="inv-city" className="inv-filter-label">
                City
              </label>
              <select
                id="inv-city"
                className="inv-select"
                value={selectedCityId}
                onChange={(e) =>
                  setSelectedCityId(e.target.value ? Number(e.target.value) : "")
                }
              >
                {availableCities.length === 0 ? (
                  <option value="">No cities with properties</option>
                ) : (
                  availableCities.map((ct) => (
                    <option key={ct.id} value={ct.id}>
                      {ct.name}
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          <div className="inv-status-bar">
            <h2 className="inv-results-heading">
              {selectedCityName ? `Properties in ${selectedCityName}` : "All Properties"}
            </h2>
            <span className="inv-count">
              {filteredProperties.length} propert{filteredProperties.length === 1 ? "y" : "ies"}
            </span>
          </div>

          {filteredProperties.length === 0 ? (
            <div className="inv-state-msg">
              No properties available for the selected location.
            </div>
          ) : (
            <div className="inv-grid">
              {filteredProperties.map((property) => {
                const imgUrl = resolveImageUrl(property.primary_image?.image_url);
                const cityName = cities.find((c) => c.id === property.city_id)?.name;
                const shortDesc =
                  property.description ||
                  property.address ||
                  "No description added yet.";

                return (
                  <article key={property.id} className="inv-card">
                    <div className="inv-card-media">
                      {imgUrl ? (
                        <img src={imgUrl} alt={property.name} loading="lazy" />
                      ) : (
                        <div className="inv-card-placeholder">
                          <Building2 size={28} />
                        </div>
                      )}
                      {property.type && (
                        <span className="inv-type-badge">{property.type}</span>
                      )}
                      {property.star_rating && (
                        <span className="inv-star-badge">
                          <Star size={12} fill="#f59e0b" color="#f59e0b" />
                          {property.star_rating}
                        </span>
                      )}
                    </div>

                    <div className="inv-card-body">
                      <h3 className="inv-card-title">{property.name}</h3>
                      <p className="inv-card-location">
                        <MapPin size={14} />
                        <span>{cityName || "—"}</span>
                      </p>
                      <p className="inv-card-desc">{shortDesc}</p>

                      <div className="inv-card-footer">
                        <span className="inv-room-count">
                          {property.room_types_count ?? 0} Room Type
                          {property.room_types_count === 1 ? "" : "s"}
                        </span>
                        <div className="inv-card-actions">
                          <Link
                            to={`/dashboard/inventory/analytics/${property.id}`}
                            className="inv-analytics-link"
                          >
                            <BarChart3 size={14} />
                            <span>Analytics</span>
                          </Link>
                          <Link
                            to={`/dashboard/properties/details/${property.id}`}
                            className="inv-view-link"
                          >
                            <span>View Full Info</span>
                            <ArrowRight size={14} />
                          </Link>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default InventoryPage;
