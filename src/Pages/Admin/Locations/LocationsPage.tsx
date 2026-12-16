import { useEffect, useState, type FormEvent } from "react";
import { Globe, MapPin, Building2, Plus, Pencil, Trash2, Check, X } from "lucide-react";
import api from "../../../api/axios";
import "./Locations.css";

interface CountryItem {
  id: number;
  name: string;
  code: string;
  status: string;
}

interface StateItem {
  id: number;
  country_id: number;
  name: string;
  code?: string | null;
  status: string;
}

interface CityItem {
  id: number;
  state_id: number;
  name: string;
  status: string;
}

const LocationsPage = () => {
  const [countries, setCountries] = useState<CountryItem[]>([]);
  const [states, setStates] = useState<StateItem[]>([]);
  const [cities, setCities] = useState<CityItem[]>([]);
  const [selectedCountryId, setSelectedCountryId] = useState<number | null>(null);
  const [selectedStateId, setSelectedStateId] = useState<number | null>(null);
  const [searchCountry, setSearchCountry] = useState("");
  const [searchState, setSearchState] = useState("");
  const [searchCity, setSearchCity] = useState("");
  const [error, setError] = useState("");

  // Form states: mode = null | "new" | number (id being edited)
  const [countryMode, setCountryMode] = useState<null | "new" | number>(null);
  const [countryForm, setCountryForm] = useState({ name: "", code: "", status: "active" });

  const [stateMode, setStateMode] = useState<null | "new" | number>(null);
  const [stateForm, setStateForm] = useState({ name: "", code: "", status: "active" });

  const [cityMode, setCityMode] = useState<null | "new" | number>(null);
  const [cityForm, setCityForm] = useState({ name: "", status: "active" });

  const loadCountries = async (autoSelect = false) => {
    try {
      const res = await api.get("/admin/countries");
      const rows: CountryItem[] = res.data?.data?.data || res.data?.data || [];
      setCountries(rows);
      if (autoSelect && rows.length > 0 && selectedCountryId === null) {
        setSelectedCountryId(rows[0].id);
      }
    } catch {
      setError("Failed to load countries.");
    }
  };

  const loadStates = async (countryId: number, autoSelect = false) => {
    try {
      const res = await api.get(`/admin/states/options?country_id=${countryId}`);
      const rows: StateItem[] = res.data?.data || [];
      setStates(rows);
      if (autoSelect) {
        setSelectedStateId(rows.length > 0 ? rows[0].id : null);
      }
    } catch {
      setError("Failed to load states.");
    }
  };

  const loadCities = async (stateId: number) => {
    try {
      const res = await api.get(`/admin/cities/options?state_id=${stateId}`);
      setCities(res.data?.data || []);
    } catch {
      setError("Failed to load cities.");
    }
  };

  useEffect(() => {
    loadCountries(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (selectedCountryId) {
      loadStates(selectedCountryId, true);
    } else {
      setStates([]);
      setSelectedStateId(null);
    }
  }, [selectedCountryId]);

  useEffect(() => {
    if (selectedStateId) {
      loadCities(selectedStateId);
    } else {
      setCities([]);
    }
  }, [selectedStateId]);

  const getErrMsg = (err: unknown, fallback: string) =>
    (err as { response?: { data?: { message?: string } } })?.response?.data?.message || fallback;

  // Country CRUD
  const saveCountry = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      if (countryMode === "new") {
        const res = await api.post("/admin/countries", countryForm);
        const created = res.data?.data as CountryItem;
        await loadCountries();
        if (created?.id) setSelectedCountryId(created.id);
      } else if (typeof countryMode === "number") {
        await api.patch(`/admin/countries/${countryMode}`, countryForm);
        await loadCountries();
      }
      setCountryMode(null);
    } catch (err) {
      setError(getErrMsg(err, "Failed to save country."));
    }
  };

  const deleteCountry = async (c: CountryItem) => {
    if (!window.confirm(`Delete country "${c.name}"?`)) return;
    setError("");
    try {
      await api.delete(`/admin/countries/${c.id}`);
      if (selectedCountryId === c.id) setSelectedCountryId(null);
      await loadCountries(true);
    } catch (err) {
      setError(getErrMsg(err, "Failed to delete country."));
    }
  };

  // State CRUD
  const saveState = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedCountryId) return;
    setError("");
    try {
      if (stateMode === "new") {
        const res = await api.post("/admin/states", { ...stateForm, country_id: selectedCountryId });
        const created = res.data?.data as StateItem;
        await loadStates(selectedCountryId);
        if (created?.id) setSelectedStateId(created.id);
      } else if (typeof stateMode === "number") {
        await api.patch(`/admin/states/${stateMode}`, stateForm);
        await loadStates(selectedCountryId);
      }
      setStateMode(null);
    } catch (err) {
      setError(getErrMsg(err, "Failed to save state."));
    }
  };

  const deleteState = async (s: StateItem) => {
    if (!window.confirm(`Delete state "${s.name}"?`)) return;
    setError("");
    try {
      await api.delete(`/admin/states/${s.id}`);
      if (selectedStateId === s.id) setSelectedStateId(null);
      if (selectedCountryId) await loadStates(selectedCountryId, true);
    } catch (err) {
      setError(getErrMsg(err, "Failed to delete state."));
    }
  };

  // City CRUD
  const saveCity = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedStateId) return;
    setError("");
    try {
      if (cityMode === "new") {
        await api.post("/admin/cities", { ...cityForm, state_id: selectedStateId });
      } else if (typeof cityMode === "number") {
        await api.patch(`/admin/cities/${cityMode}`, cityForm);
      }
      await loadCities(selectedStateId);
      setCityMode(null);
    } catch (err) {
      setError(getErrMsg(err, "Failed to save city."));
    }
  };

  const deleteCity = async (c: CityItem) => {
    if (!window.confirm(`Delete city "${c.name}"?`)) return;
    setError("");
    try {
      await api.delete(`/admin/cities/${c.id}`);
      if (selectedStateId) await loadCities(selectedStateId);
    } catch (err) {
      setError(getErrMsg(err, "Failed to delete city."));
    }
  };

  const filteredCountries = countries.filter((c) => c.name.toLowerCase().includes(searchCountry.toLowerCase()));
  const filteredStates = states.filter((s) => s.name.toLowerCase().includes(searchState.toLowerCase()));
  const filteredCities = cities.filter((c) => c.name.toLowerCase().includes(searchCity.toLowerCase()));

  return (
    <div className="loc-container">
      <div className="loc-header">
        <div>
          <h1 className="loc-title">Locations</h1>
          <p className="loc-subtitle">Manage Countries, States, and Cities in one place.</p>
        </div>
      </div>

      {error && <div className="loc-msg-err">{error}</div>}

      <div className="loc-columns">
        {/* COUNTRIES */}
        <section className="loc-panel">
          <div className="loc-panel-head">
            <h2 className="loc-panel-title"><Globe size={16} /> Countries ({countries.length})</h2>
            <button type="button" className="loc-btn-primary" onClick={() => { setCountryMode("new"); setCountryForm({ name: "", code: "", status: "active" }); }}>
              <Plus size={13} /> Add
            </button>
          </div>
          <input className="loc-search" placeholder="Search countries..." value={searchCountry} onChange={(e) => setSearchCountry(e.target.value)} />

          {countryMode !== null && (
            <form className="loc-inline-form" onSubmit={saveCountry}>
              <input className="loc-input" placeholder="Country Name *" value={countryForm.name} onChange={(e) => setCountryForm((p) => ({ ...p, name: e.target.value }))} required />
              <div style={{ display: "flex", gap: 8 }}>
                <input className="loc-input" placeholder="Code (e.g. IN) *" value={countryForm.code} onChange={(e) => setCountryForm((p) => ({ ...p, code: e.target.value.toUpperCase() }))} required />
                <select className="loc-input" value={countryForm.status} onChange={(e) => setCountryForm((p) => ({ ...p, status: e.target.value }))}>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 6 }}>
                <button type="button" className="loc-btn-secondary" onClick={() => setCountryMode(null)}><X size={13} /> Cancel</button>
                <button type="submit" className="loc-btn-primary"><Check size={13} /> Save</button>
              </div>
            </form>
          )}

          <div className="loc-list">
            {filteredCountries.length === 0 ? <div className="loc-empty">No countries found.</div> : filteredCountries.map((c) => (
              <div key={c.id} className={`loc-item ${selectedCountryId === c.id ? "loc-item-active" : ""}`} onClick={() => setSelectedCountryId(c.id)}>
                <div>
                  <div className="loc-item-name">{c.name}</div>
                  <div className="loc-item-meta">Code: {c.code} • <span className={c.status === "active" ? "loc-badge-active" : "loc-badge-inactive"}>{c.status}</span></div>
                </div>
                <div style={{ display: "flex", gap: 5 }} onClick={(e) => e.stopPropagation()}>
                  <button type="button" className="loc-btn-secondary" onClick={() => { setCountryMode(c.id); setCountryForm({ name: c.name, code: c.code, status: c.status }); }}><Pencil size={12} /></button>
                  <button type="button" className="loc-btn-danger" onClick={() => deleteCountry(c)}><Trash2 size={12} /></button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* STATES */}
        <section className="loc-panel">
          <div className="loc-panel-head">
            <h2 className="loc-panel-title"><MapPin size={16} /> States ({states.length})</h2>
            <button type="button" className="loc-btn-primary" disabled={!selectedCountryId} onClick={() => { setStateMode("new"); setStateForm({ name: "", code: "", status: "active" }); }}>
              <Plus size={13} /> Add
            </button>
          </div>
          <input className="loc-search" placeholder="Search states..." value={searchState} onChange={(e) => setSearchState(e.target.value)} />

          {stateMode !== null && (
            <form className="loc-inline-form" onSubmit={saveState}>
              <input className="loc-input" placeholder="State Name *" value={stateForm.name} onChange={(e) => setStateForm((p) => ({ ...p, name: e.target.value }))} required />
              <div style={{ display: "flex", gap: 8 }}>
                <input className="loc-input" placeholder="Code (e.g. AS)" value={stateForm.code} onChange={(e) => setStateForm((p) => ({ ...p, code: e.target.value.toUpperCase() }))} />
                <select className="loc-input" value={stateForm.status} onChange={(e) => setStateForm((p) => ({ ...p, status: e.target.value }))}>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 6 }}>
                <button type="button" className="loc-btn-secondary" onClick={() => setStateMode(null)}><X size={13} /> Cancel</button>
                <button type="submit" className="loc-btn-primary"><Check size={13} /> Save</button>
              </div>
            </form>
          )}

          <div className="loc-list">
            {!selectedCountryId ? <div className="loc-empty">Select a country first.</div> : filteredStates.length === 0 ? <div className="loc-empty">No states in this country.</div> : filteredStates.map((s) => (
              <div key={s.id} className={`loc-item ${selectedStateId === s.id ? "loc-item-active" : ""}`} onClick={() => setSelectedStateId(s.id)}>
                <div>
                  <div className="loc-item-name">{s.name}</div>
                  <div className="loc-item-meta">{s.code ? `Code: ${s.code} • ` : ""}<span className={s.status === "active" ? "loc-badge-active" : "loc-badge-inactive"}>{s.status}</span></div>
                </div>
                <div style={{ display: "flex", gap: 5 }} onClick={(e) => e.stopPropagation()}>
                  <button type="button" className="loc-btn-secondary" onClick={() => { setStateMode(s.id); setStateForm({ name: s.name, code: s.code || "", status: s.status }); }}><Pencil size={12} /></button>
                  <button type="button" className="loc-btn-danger" onClick={() => deleteState(s)}><Trash2 size={12} /></button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* CITIES */}
        <section className="loc-panel">
          <div className="loc-panel-head">
            <h2 className="loc-panel-title"><Building2 size={16} /> Cities ({cities.length})</h2>
            <button type="button" className="loc-btn-primary" disabled={!selectedStateId} onClick={() => { setCityMode("new"); setCityForm({ name: "", status: "active" }); }}>
              <Plus size={13} /> Add
            </button>
          </div>
          <input className="loc-search" placeholder="Search cities..." value={searchCity} onChange={(e) => setSearchCity(e.target.value)} />

          {cityMode !== null && (
            <form className="loc-inline-form" onSubmit={saveCity}>
              <input className="loc-input" placeholder="City Name *" value={cityForm.name} onChange={(e) => setCityForm((p) => ({ ...p, name: e.target.value }))} required />
              <select className="loc-input" value={cityForm.status} onChange={(e) => setCityForm((p) => ({ ...p, status: e.target.value }))}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 6 }}>
                <button type="button" className="loc-btn-secondary" onClick={() => setCityMode(null)}><X size={13} /> Cancel</button>
                <button type="submit" className="loc-btn-primary"><Check size={13} /> Save</button>
              </div>
            </form>
          )}

          <div className="loc-list">
            {!selectedStateId ? <div className="loc-empty">Select a state first.</div> : filteredCities.length === 0 ? <div className="loc-empty">No cities in this state.</div> : filteredCities.map((c) => (
              <div key={c.id} className="loc-item" style={{ cursor: "default" }}>
                <div>
                  <div className="loc-item-name">{c.name}</div>
                  <div className="loc-item-meta"><span className={c.status === "active" ? "loc-badge-active" : "loc-badge-inactive"}>{c.status}</span></div>
                </div>
                <div style={{ display: "flex", gap: 5 }}>
                  <button type="button" className="loc-btn-secondary" onClick={() => { setCityMode(c.id); setCityForm({ name: c.name, status: c.status }); }}><Pencil size={12} /></button>
                  <button type="button" className="loc-btn-danger" onClick={() => deleteCity(c)}><Trash2 size={12} /></button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};

export default LocationsPage;
