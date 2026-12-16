import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Plus,
  Trash2,
  Upload,
  UserCheck,
  XCircle,
} from "lucide-react";
import api from "../../../api/axios";
import { parseRateCardExcel, type ParsedHotel } from "./excelRateCardParser";
import "./AddInventoryPage.css";

const DRAFT_KEY = "inventory_add_draft_v1";

interface HotelAdminOption {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
}

interface LocationOption {
  id: number;
  name: string;
}

interface ConfigDraft {
  type: "meal" | "bed";
  name: string;
  meal_code: string;
  extra_price: string;
  on_season_price: string;
}

interface RoomTypeDraft {
  name: string;
  type: string;
  max_adults: number;
  max_children: number;
  base_price: string;
  on_season_rate: string;
  agent_discount_type: "" | "percentage" | "flat";
  agent_discount_value: string;
  description: string;
  rooms_csv: string;
  configurations: ConfigDraft[];
}

interface WizardDraft {
  modeChosen: false | "manual" | "bulk";
  step: number;
  hotel_admin_id: string;
  country_id: string;
  state_id: string;
  city_id: string;
  name: string;
  type: string;
  star_rating: string;
  phone: string;
  email: string;
  address: string;
  description: string;
  room_types: RoomTypeDraft[];
}

interface SseEvent {
  step: string;
  status: "running" | "done" | "error";
  message: string;
  property_id?: number;
}

const ROOM_CATEGORY_PRESETS = [
  "Standard",
  "Deluxe",
  "Semi Deluxe",
  "Super Deluxe",
  "Executive",
  "Luxury",
  "Premium",
  "Business",
  "Suite",
];

const createDefaultRoomType = (): RoomTypeDraft => ({
  name: "Deluxe (1P,2P)",
  type: "Deluxe",
  max_adults: 2,
  max_children: 2,
  base_price: "",
  on_season_rate: "",
  agent_discount_type: "",
  agent_discount_value: "",
  description: "",
  rooms_csv: "101, 102",
  configurations: [
    { type: "meal", name: "Continental Plan (CP)", meal_code: "CP", extra_price: "0", on_season_price: "0" },
    { type: "meal", name: "Modified American Plan (MAP)", meal_code: "MAP", extra_price: "1000", on_season_price: "1000" },
    { type: "bed", name: "Extra Bed (Adult)", meal_code: "", extra_price: "600", on_season_price: "600" },
    { type: "bed", name: "Child Without Bed (CNB)", meal_code: "", extra_price: "200", on_season_price: "200" },
  ],
});

const INITIAL_DRAFT: WizardDraft = {
  modeChosen: false,
  step: 1,
  hotel_admin_id: "",
  country_id: "",
  state_id: "",
  city_id: "",
  name: "",
  type: "hotel",
  star_rating: "3",
  phone: "",
  email: "",
  address: "",
  description: "",
  room_types: [createDefaultRoomType()],
};

const AddInventoryPage = () => {
  const [draft, setDraft] = useState<WizardDraft>(() => {
    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      if (saved) {
        return { ...INITIAL_DRAFT, ...JSON.parse(saved) };
      }
    } catch {
      // ignore corrupted draft
    }
    return INITIAL_DRAFT;
  });

  const [hotelAdmins, setHotelAdmins] = useState<HotelAdminOption[]>([]);
  const [countries, setCountries] = useState<LocationOption[]>([]);
  const [states, setStates] = useState<LocationOption[]>([]);
  const [cities, setCities] = useState<LocationOption[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [sseEvents, setSseEvents] = useState<SseEvent[]>([]);
  const [createdPropertyId, setCreatedPropertyId] = useState<number | null>(null);
  const [submitError, setSubmitError] = useState("");

  // Bulk Upload state
  const [bulkHotels, setBulkHotels] = useState<ParsedHotel[]>([]);
  const [bulkFileName, setBulkFileName] = useState("");
  const [bulkDone, setBulkDone] = useState(false);

  // Persist draft to localStorage automatically
  useEffect(() => {
    if (!createdPropertyId) {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    }
  }, [draft, createdPropertyId]);

  // Load hotel admins & countries
  useEffect(() => {
    const loadInitial = async () => {
      try {
        const [adminsRes, countriesRes] = await Promise.all([
          api.get("/admin/hotel-admins/list"),
          api.get("/admin/countries"),
        ]);
        if (adminsRes.data?.status) setHotelAdmins(adminsRes.data.data || []);
        const countryRows = countriesRes.data?.data?.data || countriesRes.data?.data || [];
        setCountries(countryRows);
        if (!draft.country_id && countryRows.length > 0) {
          setDraft((prev) => ({ ...prev, country_id: String(countryRows[0].id) }));
        }
      } catch (err) {
        console.error("Failed to load wizard options", err);
      }
    };
    loadInitial();
  }, []);

  // Load states when country changes
  useEffect(() => {
    if (!draft.country_id) {
      setStates([]);
      return;
    }
    api
      .get("/admin/states/options", { params: { country_id: draft.country_id } })
      .then((res) => setStates(res.data?.data || []))
      .catch(() => setStates([]));
  }, [draft.country_id]);

  // Load cities when state changes
  useEffect(() => {
    if (!draft.state_id) {
      setCities([]);
      return;
    }
    api
      .get("/admin/cities/options", { params: { state_id: draft.state_id } })
      .then((res) => setCities(res.data?.data || []))
      .catch(() => setCities([]));
  }, [draft.state_id]);

  const updateField = <K extends keyof WizardDraft>(key: K, val: WizardDraft[K]) => {
    setDraft((prev) => ({ ...prev, [key]: val }));
  };

  const handleClearDraft = () => {
    localStorage.removeItem(DRAFT_KEY);
    setDraft({ ...INITIAL_DRAFT, modeChosen: "manual" });
    setSseEvents([]);
    setCreatedPropertyId(null);
    setSubmitError("");
  };

  const readSseStream = async (url: string, bodyPayload: unknown, onComplete?: (evt: SseEvent) => void) => {
    setSubmitting(true);
    setSseEvents([]);
    setSubmitError("");
    setCreatedPropertyId(null);
    setBulkDone(false);

    try {
      const token = localStorage.getItem("token");
      const baseUrl = import.meta.env.VITE_API_URL?.replace(/\/$/, "") || "";
      const response = await fetch(`${baseUrl}${url}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "text/event-stream",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(bodyPayload),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData?.message || `Request failed with status ${response.status}`);
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error("Streaming not supported by browser.");

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const chunks = buffer.split("\n\n");
        buffer = chunks.pop() || "";

        for (const chunk of chunks) {
          const line = chunk.trim();
          if (!line.startsWith("data:")) continue;
          const evt: SseEvent = JSON.parse(line.replace(/^data:\s*/, ""));

          setSseEvents((prev) => {
            const idx = prev.findIndex((p) => p.step === evt.step);
            if (idx >= 0) {
              const copy = [...prev];
              copy[idx] = evt;
              return copy;
            }
            return [...prev, evt];
          });

          if (evt.step === "complete") {
            onComplete?.(evt);
          } else if (evt.status === "error") {
            setSubmitError(evt.message);
          }
        }
      }
    } catch (err: any) {
      setSubmitError(err?.message || "Streaming request failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleBulkFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSubmitError("");
    setBulkDone(false);
    setSseEvents([]);
    try {
      const parsed = await parseRateCardExcel(file);
      setBulkHotels(parsed);
      setBulkFileName(file.name);
      if (parsed.length === 0) {
        setSubmitError("No valid hotel rows found in the uploaded Excel.");
      }
    } catch (err: any) {
      setSubmitError(err?.message || "Failed to parse Excel file.");
      setBulkHotels([]);
    }
  };

  const handleBulkImportSSE = async () => {
    if (!draft.country_id || !draft.state_id || !draft.city_id || bulkHotels.length === 0) return;
    await readSseStream(
      "/api/hotel/properties/bulk-stream",
      {
        country_id: Number(draft.country_id),
        state_id: Number(draft.state_id),
        city_id: Number(draft.city_id),
        hotels: bulkHotels,
      },
      () => setBulkDone(true)
    );
  };

  const updateRoomType = (idx: number, patch: Partial<RoomTypeDraft>) => {
    setDraft((prev) => {
      const next = [...prev.room_types];
      next[idx] = { ...next[idx], ...patch };
      return { ...prev, room_types: next };
    });
  };

  const updateConfig = (rtIdx: number, cfgIdx: number, patch: Partial<ConfigDraft>) => {
    setDraft((prev) => {
      const next = [...prev.room_types];
      const cfgs = [...next[rtIdx].configurations];
      cfgs[cfgIdx] = { ...cfgs[cfgIdx], ...patch };
      next[rtIdx] = { ...next[rtIdx], configurations: cfgs };
      return { ...prev, room_types: next };
    });
  };

  const handleCreateWithSSE = async () => {
    const payload = {
      hotel_admin_id: Number(draft.hotel_admin_id),
      country_id: Number(draft.country_id),
      state_id: Number(draft.state_id),
      city_id: Number(draft.city_id),
      name: draft.name.trim(),
      type: draft.type,
      star_rating: draft.star_rating ? Number(draft.star_rating) : null,
      phone: draft.phone.trim(),
      email: draft.email.trim() || null,
      address: draft.address.trim() || null,
      description: draft.description.trim() || null,
      status: "active",
      room_types: draft.room_types.map((rt) => ({
        name: rt.name.trim(),
        type: rt.type.trim() || rt.name.trim(),
        max_adults: Number(rt.max_adults),
        max_children: Number(rt.max_children),
        base_price: rt.base_price ? Number(rt.base_price) : null,
        on_season_rate: rt.on_season_rate ? Number(rt.on_season_rate) : null,
        agent_discount_type: rt.agent_discount_type || null,
        agent_discount_value: rt.agent_discount_type && rt.agent_discount_value
          ? Number(rt.agent_discount_value)
          : null,
        description: rt.description.trim() || null,
        configurations: rt.configurations.map((c) => ({
          type: c.type,
          name: c.name,
          meal_code: c.meal_code || null,
          extra_price: c.extra_price ? Number(c.extra_price) : 0,
          on_season_price: c.on_season_price ? Number(c.on_season_price) : null,
        })),
        rooms: rt.rooms_csv
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      })),
    };

    await readSseStream("/api/hotel/properties/wizard-stream", payload, (evt) => {
      if (evt.property_id) {
        setCreatedPropertyId(evt.property_id);
        localStorage.removeItem(DRAFT_KEY);
      }
    });
  };

  const selectedAdmin = hotelAdmins.find((a) => String(a.id) === draft.hotel_admin_id);
  const step1Valid = Boolean(draft.hotel_admin_id);
  const step2Valid = Boolean(draft.country_id && draft.state_id && draft.city_id && draft.name.trim() && draft.phone.trim());

  return (
    <div className="addinv-container">
      {/* Method Selection Modal */}
      {!draft.modeChosen && (
        <div className="addinv-modal-backdrop">
          <div className="addinv-modal" role="dialog" aria-modal="true">
            <h2 className="addinv-modal-title">Add Inventory</h2>
            <p className="addinv-modal-sub">
              Choose how you want to add property inventory to the system.
            </p>

            <div className="addinv-mode-grid">
              <button
                type="button"
                className="addinv-mode-card"
                onClick={() => updateField("modeChosen", "manual")}
              >
                <span className="addinv-mode-badge">Guided</span>
                <h3>Manual Entry</h3>
                <p>
                  Step-by-step guided wizard with auto-save draft: select Hotel Admin, Property, Room Types & Configs.
                </p>
              </button>

              <button
                type="button"
                className="addinv-mode-card"
                onClick={() => updateField("modeChosen", "bulk")}
              >
                <span className="addinv-mode-badge">Fast Import</span>
                <h3>
                  <Upload size={15} style={{ display: "inline", marginRight: 6 }} />
                  Bulk Upload (Excel)
                </h3>
                <p>
                  Upload rate-card Excel sheets to auto-create hotel admins (password: secret123), properties & rates.
                </p>
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="addinv-header">
        <div>
          <h1 className="addinv-title">Add Property Wizard</h1>
          <p className="addinv-subtitle">
            Your progress auto-saves locally — refreshing won't lose your data.
          </p>
        </div>

        <div className="addinv-header-actions">
          <button
            type="button"
            className="addinv-btn addinv-btn--secondary"
            style={{ padding: "6px 12px", fontSize: 12 }}
            onClick={() => updateField("modeChosen", false)}
          >
            Switch Mode
          </button>
          {draft.modeChosen === "manual" && (
            <button type="button" className="addinv-draft-btn" onClick={handleClearDraft}>
              Reset Draft
            </button>
          )}
          <Link to="/dashboard/inventory" className="addinv-link">
            ← Back to Inventory
          </Link>
        </div>
      </div>

      {/* BULK UPLOAD MODE */}
      {draft.modeChosen === "bulk" && (
        <section className="addinv-card">
          <h2 className="addinv-card-title">Bulk Upload Properties (Excel Rate Card)</h2>
          <p className="addinv-card-desc">
            Select target State & City, upload your rate-card Excel, preview parsed hotels, and import via SSE. Every new hotel admin gets password <strong>secret123</strong>.
          </p>

          <div className="addinv-grid" style={{ marginBottom: 16 }}>
            <div className="addinv-field">
              <label className="addinv-label">Country *</label>
              <select
                className="addinv-input"
                value={draft.country_id}
                onChange={(e) => setDraft((p) => ({ ...p, country_id: e.target.value, state_id: "", city_id: "" }))}
              >
                <option value="">Select Country</option>
                {countries.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="addinv-field">
              <label className="addinv-label">State *</label>
              <select
                className="addinv-input"
                value={draft.state_id}
                onChange={(e) => setDraft((p) => ({ ...p, state_id: e.target.value, city_id: "" }))}
              >
                <option value="">Select State</option>
                {states.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <div className="addinv-field">
              <label className="addinv-label">City *</label>
              <select
                className="addinv-input"
                value={draft.city_id}
                onChange={(e) => updateField("city_id", e.target.value)}
              >
                <option value="">Select City</option>
                {cities.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="addinv-field">
              <label className="addinv-label">Excel Rate Card (.xlsx, .xls, .csv) *</label>
              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                className="addinv-input"
                onChange={handleBulkFileChange}
              />
            </div>
          </div>

          {bulkHotels.length > 0 && (
            <div style={{ marginBottom: 16 }}>
              <p style={{ fontSize: 13, fontWeight: 600, color: "#0f5132", marginBottom: 8 }}>
                Preview ({bulkFileName}): {bulkHotels.length} hotel(s) &{" "}
                {bulkHotels.reduce((s, h) => s + h.room_types.length, 0)} room type(s) ready
              </p>
              <div style={{ maxHeight: 240, overflowY: "auto", border: "1px solid #e2e8f0", borderRadius: 10 }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                  <thead>
                    <tr style={{ background: "#f8fafc", textAlign: "left" }}>
                      <th style={{ padding: "8px 12px" }}>#</th>
                      <th style={{ padding: "8px 12px" }}>Hotel Name</th>
                      <th style={{ padding: "8px 12px" }}>Admin Email</th>
                      <th style={{ padding: "8px 12px" }}>Phone</th>
                      <th style={{ padding: "8px 12px" }}>Room Types</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bulkHotels.map((h, i) => (
                      <tr key={i} style={{ borderTop: "1px solid #f1f5f9" }}>
                        <td style={{ padding: "8px 12px" }}>{i + 1}</td>
                        <td style={{ padding: "8px 12px", fontWeight: 600 }}>{h.name}</td>
                        <td style={{ padding: "8px 12px" }}>{h.email || "Auto (.hotel.local)"}</td>
                        <td style={{ padding: "8px 12px" }}>{h.phone || "—"}</td>
                        <td style={{ padding: "8px 12px" }}>{h.room_types.length}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {sseEvents.length > 0 && (
            <div className="addinv-sse-list">
              {sseEvents.map((ev) => (
                <div
                  key={ev.step}
                  className={`addinv-sse-item ${
                    ev.status === "done"
                      ? "addinv-sse-item--done"
                      : ev.status === "error"
                      ? "addinv-sse-item--error"
                      : ""
                  }`}
                >
                  {ev.status === "running" && <Loader2 size={16} className="animate-spin" />}
                  {ev.status === "done" && <CheckCircle2 size={16} />}
                  {ev.status === "error" && <XCircle size={16} />}
                  <span>{ev.message}</span>
                </div>
              ))}
            </div>
          )}

          {submitError && (
            <div className="addinv-sse-item addinv-sse-item--error" style={{ marginTop: 12 }}>
              <XCircle size={16} />
              <span>{submitError}</span>
            </div>
          )}

          <div className="addinv-actions">
            <span />
            {bulkDone ? (
              <Link to="/dashboard/inventory" className="addinv-btn addinv-btn--primary">
                <span>View All in Inventory</span>
                <ArrowRight size={16} />
              </Link>
            ) : (
              <button
                type="button"
                className="addinv-btn addinv-btn--primary"
                disabled={submitting || bulkHotels.length === 0 || !draft.country_id || !draft.state_id || !draft.city_id}
                onClick={handleBulkImportSSE}
              >
                {submitting ? "Importing..." : `Start Bulk Import (${bulkHotels.length} Hotels)`}
              </button>
            )}
          </div>
        </section>
      )}

      {/* MANUAL STEPPER */}
      {draft.modeChosen === "manual" && (
      <>
      <div className="addinv-stepper">
        {[
          { num: 1, label: "1. Property Admin" },
          { num: 2, label: "2. Property & Location" },
          { num: 3, label: "3. Rooms & Configs" },
          { num: 4, label: "4. Review & Create" },
        ].map((s) => (
          <button
            key={s.num}
            type="button"
            className={`addinv-step-pill ${draft.step === s.num ? "active" : draft.step > s.num ? "done" : ""}`}
            onClick={() => updateField("step", s.num)}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* STEP 1 */}
      {draft.step === 1 && (
        <section className="addinv-card">
          <h2 className="addinv-card-title">Step 1: Select Property Admin</h2>
          <p className="addinv-card-desc">
            Every property must belong to a Hotel Admin from your team.{" "}
            <Link to="/dashboard/add-team" className="addinv-link">
              + Add New Team Member
            </Link>
          </p>

          <div className="addinv-field">
            <label htmlFor="addinv-admin" className="addinv-label">
              Hotel Admin *
            </label>
            <select
              id="addinv-admin"
              className="addinv-input"
              value={draft.hotel_admin_id}
              onChange={(e) => updateField("hotel_admin_id", e.target.value)}
            >
              <option value="">-- Select Hotel Admin --</option>
              {hotelAdmins.map((admin) => (
                <option key={admin.id} value={admin.id}>
                  {admin.name} {admin.email ? `(${admin.email})` : ""} {admin.phone ? `- ${admin.phone}` : ""}
                </option>
              ))}
            </select>
          </div>

          {selectedAdmin && (
            <div style={{ marginTop: 14, padding: 12, borderRadius: 10, background: "#ecfdf5", color: "#065f46", fontSize: 13 }}>
              <UserCheck size={15} style={{ display: "inline", marginRight: 6 }} />
              Selected: <strong>{selectedAdmin.name}</strong> ({selectedAdmin.email || selectedAdmin.phone})
            </div>
          )}

          <div className="addinv-actions">
            <span />
            <button
              type="button"
              className="addinv-btn addinv-btn--primary"
              disabled={!step1Valid}
              onClick={() => updateField("step", 2)}
            >
              <span>Next: Property Details</span>
              <ArrowRight size={16} />
            </button>
          </div>
        </section>
      )}

      {/* STEP 2 */}
      {draft.step === 2 && (
        <section className="addinv-card">
          <h2 className="addinv-card-title">Step 2: Location & Property Details</h2>
          <p className="addinv-card-desc">Choose where this property is located and enter its basic details.</p>

          <div className="addinv-grid">
            <div className="addinv-field">
              <label className="addinv-label">Country *</label>
              <select
                className="addinv-input"
                value={draft.country_id}
                onChange={(e) => setDraft((p) => ({ ...p, country_id: e.target.value, state_id: "", city_id: "" }))}
              >
                <option value="">Select Country</option>
                {countries.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            <div className="addinv-field">
              <label className="addinv-label">State *</label>
              <select
                className="addinv-input"
                value={draft.state_id}
                onChange={(e) => setDraft((p) => ({ ...p, state_id: e.target.value, city_id: "" }))}
              >
                <option value="">Select State</option>
                {states.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>

            <div className="addinv-field">
              <label className="addinv-label">City *</label>
              <select
                className="addinv-input"
                value={draft.city_id}
                onChange={(e) => updateField("city_id", e.target.value)}
              >
                <option value="">Select City</option>
                {cities.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            <div className="addinv-field">
              <label className="addinv-label">Property Name *</label>
              <input
                type="text"
                className="addinv-input"
                value={draft.name}
                onChange={(e) => updateField("name", e.target.value)}
                placeholder="e.g. Royal Palace"
              />
            </div>

            <div className="addinv-field">
              <label className="addinv-label">Type *</label>
              <select className="addinv-input" value={draft.type} onChange={(e) => updateField("type", e.target.value)}>
                <option value="hotel">Hotel</option>
                <option value="resort">Resort</option>
                <option value="homestay">Homestay</option>
                <option value="villa">Villa</option>
              </select>
            </div>

            <div className="addinv-field">
              <label className="addinv-label">Star Rating</label>
              <select className="addinv-input" value={draft.star_rating} onChange={(e) => updateField("star_rating", e.target.value)}>
                <option value="2">2 Star</option>
                <option value="3">3 Star</option>
                <option value="4">4 Star</option>
                <option value="5">5 Star</option>
              </select>
            </div>

            <div className="addinv-field">
              <label className="addinv-label">Phone *</label>
              <input
                type="text"
                className="addinv-input"
                value={draft.phone}
                onChange={(e) => updateField("phone", e.target.value)}
                placeholder="e.g. 92126 83498"
              />
            </div>

            <div className="addinv-field">
              <label className="addinv-label">Email</label>
              <input
                type="email"
                className="addinv-input"
                value={draft.email}
                onChange={(e) => updateField("email", e.target.value)}
                placeholder="hotel@example.com"
              />
            </div>

            <div className="addinv-field addinv-field--full">
              <label className="addinv-label">Full Address</label>
              <input
                type="text"
                className="addinv-input"
                value={draft.address}
                onChange={(e) => updateField("address", e.target.value)}
                placeholder="Street, Area, City, PIN"
              />
            </div>

            <div className="addinv-field addinv-field--full">
              <label className="addinv-label">Short Description</label>
              <textarea
                rows={2}
                className="addinv-input"
                value={draft.description}
                onChange={(e) => updateField("description", e.target.value)}
                placeholder="Highlight key property amenities..."
              />
            </div>
          </div>

          <div className="addinv-actions">
            <button type="button" className="addinv-btn addinv-btn--secondary" onClick={() => updateField("step", 1)}>
              <ArrowLeft size={16} /> Back
            </button>
            <button
              type="button"
              className="addinv-btn addinv-btn--primary"
              disabled={!step2Valid}
              onClick={() => updateField("step", 3)}
            >
              <span>Next: Rooms & Configs</span>
              <ArrowRight size={16} />
            </button>
          </div>
        </section>
      )}

      {/* STEP 3 */}
      {draft.step === 3 && (
        <section className="addinv-card">
          <h2 className="addinv-card-title">Step 3: Room Types, Meal/Bed Configs & Rooms</h2>
          <p className="addinv-card-desc">Configure room rates (Off-Season, On-Season, B2B Discount) and room numbers.</p>

          {draft.room_types.map((rt, rtIdx) => (
            <div key={rtIdx} className="addinv-rt-box">
              <div className="addinv-rt-head">
                <h4>Room Type #{rtIdx + 1}</h4>
                {draft.room_types.length > 1 && (
                  <button
                    type="button"
                    className="addinv-draft-btn"
                    onClick={() =>
                      updateField(
                        "room_types",
                        draft.room_types.filter((_, i) => i !== rtIdx)
                      )
                    }
                  >
                    <Trash2 size={13} /> Remove
                  </button>
                )}
              </div>

              <div className="addinv-grid">
                <div className="addinv-field">
                  <label className="addinv-label">Room Type Name *</label>
                  <input
                    className="addinv-input"
                    value={rt.name}
                    onChange={(e) => updateRoomType(rtIdx, { name: e.target.value })}
                  />
                </div>
                <div className="addinv-field">
                  <label className="addinv-label">Category *</label>
                  <select
                    className="addinv-input"
                    value={ROOM_CATEGORY_PRESETS.includes(rt.type) ? rt.type : "Other"}
                    onChange={(e) => {
                      const val = e.target.value;
                      updateRoomType(rtIdx, { type: val === "Other" ? "" : val });
                    }}
                  >
                    {ROOM_CATEGORY_PRESETS.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                    <option value="Other">Other (Custom)</option>
                  </select>
                  {!ROOM_CATEGORY_PRESETS.includes(rt.type) && (
                    <input
                      className="addinv-input"
                      style={{ marginTop: 6 }}
                      value={rt.type}
                      onChange={(e) => updateRoomType(rtIdx, { type: e.target.value })}
                      placeholder="Enter custom category"
                    />
                  )}
                </div>
                <div className="addinv-field">
                  <label className="addinv-label">Off-Season Rate (₹)</label>
                  <input
                    type="number"
                    className="addinv-input"
                    value={rt.base_price}
                    onChange={(e) => updateRoomType(rtIdx, { base_price: e.target.value })}
                    placeholder="e.g. 2400"
                  />
                </div>
                <div className="addinv-field">
                  <label className="addinv-label">On-Season Rate (₹)</label>
                  <input
                    type="number"
                    className="addinv-input"
                    value={rt.on_season_rate}
                    onChange={(e) => updateRoomType(rtIdx, { on_season_rate: e.target.value })}
                    placeholder="e.g. 3000"
                  />
                </div>
                <div className="addinv-field">
                  <label className="addinv-label">B2B Agent Discount Type</label>
                  <select
                    className="addinv-input"
                    value={rt.agent_discount_type}
                    onChange={(e) => updateRoomType(rtIdx, { agent_discount_type: e.target.value as "" | "percentage" | "flat" })}
                  >
                    <option value="">None</option>
                    <option value="percentage">Percentage (%)</option>
                    <option value="flat">Flat (₹)</option>
                  </select>
                </div>
                <div className="addinv-field">
                  <label className="addinv-label">Agent Discount Value</label>
                  <input
                    type="number"
                    className="addinv-input"
                    disabled={!rt.agent_discount_type}
                    value={rt.agent_discount_value}
                    onChange={(e) => updateRoomType(rtIdx, { agent_discount_value: e.target.value })}
                    placeholder="e.g. 10"
                  />
                </div>
                <div className="addinv-field addinv-field--full">
                  <label className="addinv-label">Room Numbers (comma-separated)</label>
                  <input
                    className="addinv-input"
                    value={rt.rooms_csv}
                    onChange={(e) => updateRoomType(rtIdx, { rooms_csv: e.target.value })}
                    placeholder="101, 102, 103"
                  />
                </div>
              </div>

              <div style={{ marginTop: 14 }}>
                <label className="addinv-label" style={{ display: "block", marginBottom: 8 }}>
                  Meal & Bed Configurations (Name | Off-Season ₹ | On-Season ₹)
                </label>
                {rt.configurations.map((cfg, cfgIdx) => (
                  <div key={cfgIdx} className="addinv-config-mini">
                    <input
                      className="addinv-input"
                      value={cfg.name}
                      onChange={(e) => updateConfig(rtIdx, cfgIdx, { name: e.target.value })}
                    />
                    <input
                      type="number"
                      className="addinv-input"
                      value={cfg.extra_price}
                      onChange={(e) => updateConfig(rtIdx, cfgIdx, { extra_price: e.target.value })}
                      placeholder="Off ₹"
                    />
                    <input
                      type="number"
                      className="addinv-input"
                      value={cfg.on_season_price}
                      onChange={(e) => updateConfig(rtIdx, cfgIdx, { on_season_price: e.target.value })}
                      placeholder="On ₹"
                    />
                    <button
                      type="button"
                      className="addinv-draft-btn"
                      onClick={() =>
                        updateRoomType(rtIdx, {
                          configurations: rt.configurations.filter((_, i) => i !== cfgIdx),
                        })
                      }
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}

          <button
            type="button"
            className="addinv-btn addinv-btn--secondary"
            onClick={() => updateField("room_types", [...draft.room_types, createDefaultRoomType()])}
          >
            <Plus size={15} /> Add Another Room Type
          </button>

          <div className="addinv-actions">
            <button type="button" className="addinv-btn addinv-btn--secondary" onClick={() => updateField("step", 2)}>
              <ArrowLeft size={16} /> Back
            </button>
            <button type="button" className="addinv-btn addinv-btn--primary" onClick={() => updateField("step", 4)}>
              <span>Next: Review & Create</span>
              <ArrowRight size={16} />
            </button>
          </div>
        </section>
      )}

      {/* STEP 4 */}
      {draft.step === 4 && (
        <section className="addinv-card">
          <h2 className="addinv-card-title">Step 4: Review & One-Click Create</h2>
          <p className="addinv-card-desc">
            Ready to create <strong>{draft.name || "Property"}</strong> with{" "}
            <strong>{draft.room_types.length}</strong> room type(s) under{" "}
            <strong>{selectedAdmin?.name || "Hotel Admin"}</strong>.
          </p>

          {sseEvents.length > 0 && (
            <div className="addinv-sse-list">
              {sseEvents.map((ev) => (
                <div
                  key={ev.step}
                  className={`addinv-sse-item ${
                    ev.status === "done"
                      ? "addinv-sse-item--done"
                      : ev.status === "error"
                      ? "addinv-sse-item--error"
                      : ""
                  }`}
                >
                  {ev.status === "running" && <Loader2 size={16} className="animate-spin" />}
                  {ev.status === "done" && <CheckCircle2 size={16} />}
                  {ev.status === "error" && <XCircle size={16} />}
                  <span>{ev.message}</span>
                </div>
              ))}
            </div>
          )}

          {submitError && (
            <div className="addinv-sse-item addinv-sse-item--error" style={{ marginTop: 12 }}>
              <XCircle size={16} />
              <span>{submitError}</span>
            </div>
          )}

          <div className="addinv-actions">
            <button
              type="button"
              className="addinv-btn addinv-btn--secondary"
              disabled={submitting || Boolean(createdPropertyId)}
              onClick={() => updateField("step", 3)}
            >
              <ArrowLeft size={16} /> Back
            </button>

            {createdPropertyId ? (
              <Link to={`/dashboard/properties/details/${createdPropertyId}`} className="addinv-btn addinv-btn--primary">
                <span>View Created Property</span>
                <ArrowRight size={16} />
              </Link>
            ) : (
              <button
                type="button"
                className="addinv-btn addinv-btn--primary"
                disabled={submitting || !step1Valid || !step2Valid}
                onClick={handleCreateWithSSE}
              >
                {submitting ? "Creating..." : "Create Property Now"}
              </button>
            )}
          </div>
        </section>
      )}
      </>
      )}
    </div>
  );
};

export default AddInventoryPage;
