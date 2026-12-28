import { useContext, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Plus, RotateCcw, Save, Trash2, Building2, Clock, Edit3 } from "lucide-react";
import { toast } from "react-hot-toast";
import api from "../../../api/axios";
import { AuthContext } from "../../../Context/AuthContext";
import type { CityCatalog, ProposalDraft, PublicCityOption, ScheduledActivity } from "./proposalTypes";
import { addDays, calculateProposalPricing, formatAmPm, formatDisplayDate, generateDayPlan } from "./proposalUtils";
import { AddActivityModal, ChangeDayModal, ChangeHotelModal, ChangeRoomModal } from "./ProposalModals";
import { SaveProposalModal, type SaveProposalFormValues } from "./SaveProposalModal";
import "./ProposalBuilder.css";

const DRAFT_KEY = "proposal_builder_draft_v1";

const createInitialDraft = (): ProposalDraft => ({
  title: "Custom Trip Proposal",
  startDate: addDays(new Date().toISOString().slice(0, 10), 7),
  adults: 2,
  children: 0,
  arrivalTime: "12:00",
  departureTime: "11:00",
  useSeasonRate: false,
  stops: [],
  dayActivities: {},
  dayOverrides: {},
});

const CreateProposalPage = () => {
  const navigate = useNavigate();
  const auth = useContext(AuthContext);
  const isAdmin = auth?.user?.role === "admin";
  const [cities, setCities] = useState<PublicCityOption[]>([]);
  const [cityToAdd, setCityToAdd] = useState<string>("");
  const [catalogs, setCatalogs] = useState<Record<number, CityCatalog>>({});
  const [saving, setSaving] = useState(false);

  const [draft, setDraft] = useState<ProposalDraft>(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) return { ...createInitialDraft(), ...JSON.parse(raw) };
    } catch {
      // ignore
    }
    return createInitialDraft();
  });

  // Active modals
  const [hotelModalUid, setHotelModalUid] = useState<string | null>(null);
  const [roomModalUid, setRoomModalUid] = useState<string | null>(null);
  const [activityModalDay, setActivityModalDay] = useState<number | null>(null);
  const [changeDayNum, setChangeDayNum] = useState<number | null>(null);
  const [showSaveModal, setShowSaveModal] = useState(false);

  useEffect(() => {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  }, [draft]);

  const loadCatalogForCity = async (cityId: number, autoAssignUid?: string) => {
    try {
      const res = await api.get(`/proposals/city-catalog?city_id=${cityId}`);
      const cat = res.data?.data as CityCatalog;
      setCatalogs((prev) => ({ ...prev, [cityId]: cat }));
      if (autoAssignUid && cat?.hotels?.length > 0) {
        const defaultHotel = cat.hotels[0];
        const defaultRoom = defaultHotel.room_types?.[0];
        const defaultMeal = (defaultRoom?.room_configurations || []).find((c) => c.type === "meal");
        setDraft((prev) => ({
          ...prev,
          stops: prev.stops.map((s) =>
            s.uid === autoAssignUid && !s.hotelId
              ? {
                  ...s,
                  hotelId: defaultHotel.id,
                  roomTypeId: defaultRoom?.id ?? null,
                  mealConfigId: defaultMeal?.id ?? null,
                }
              : s
          ),
        }));
      }
    } catch {
      toast.error("Failed to load city catalog.");
    }
  };

  useEffect(() => {
    api.get("/public/cities").then((res) => {
      const rows: PublicCityOption[] = res.data?.data || [];
      setCities(rows);
      if (rows.length > 0) {
        const guwahati = rows.find((c) => c.name.toLowerCase().includes("guwahati")) || rows[0];
        setCityToAdd(String(guwahati.id));
        setDraft((prev) => {
          if (prev.stops.length > 0) return prev;
          const uid = `stop-${Date.now()}`;
          loadCatalogForCity(guwahati.id, uid);
          return {
            ...prev,
            title: `Trip to ${guwahati.name}`,
            stops: [{ uid, cityId: guwahati.id, cityName: guwahati.name, nights: 3, hotelId: null, roomTypeId: null, mealConfigId: null }],
          };
        });
      }
    }).catch(() => toast.error("Failed to load cities."));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Ensure catalogs are loaded for any restored stops from localStorage
  useEffect(() => {
    draft.stops.forEach((s) => {
      if (!catalogs[s.cityId]) loadCatalogForCity(s.cityId, s.uid);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft.stops]);

  const handleAddCityStop = () => {
    const c = cities.find((x) => x.id === Number(cityToAdd));
    if (!c) return;
    const uid = `stop-${Date.now()}`;
    setDraft((p) => ({
      ...p,
      stops: [...p.stops, { uid, cityId: c.id, cityName: c.name, nights: 2, hotelId: null, roomTypeId: null, mealConfigId: null }],
    }));
    loadCatalogForCity(c.id, uid);
  };

  const handleUpdateNights = (uid: string, nights: number) => {
    const clean = Math.max(1, Math.min(30, nights || 1));
    setDraft((p) => {
      const nextStops = p.stops.map((s) => (s.uid === uid ? { ...s, nights: clean } : s));
      const newMaxDays = nextStops.reduce((a, s) => a + s.nights, 0) + 1;
      const prunedActs: Record<number, ScheduledActivity[]> = {};
      Object.entries(p.dayActivities).forEach(([k, v]) => {
        if (Number(k) <= newMaxDays) prunedActs[Number(k)] = v;
      });
      return { ...p, stops: nextStops, dayActivities: prunedActs };
    });
  };

  const days = useMemo(() => generateDayPlan(draft, catalogs), [draft, catalogs]);
  const pricing = useMemo(() => calculateProposalPricing(draft, catalogs), [draft, catalogs]);
  const totalNights = draft.stops.reduce((a, s) => a + Math.max(1, s.nights), 0);
  const endDate = addDays(draft.startDate, totalNights);

  const handleSaveProposal = async (values: SaveProposalFormValues) => {
    if (draft.stops.length === 0) {
      toast.error("Add at least one city before saving.");
      return;
    }
    setSaving(true);
    try {
      const enrichedStops = pricing.stopBreakdowns.map(({ stop, hotel, room, meal }) => ({
        ...stop,
        hotelName: hotel?.name || stop.hotelName,
        starRating: hotel?.star_rating ?? stop.starRating,
        hotelAddress: hotel?.address ?? stop.hotelAddress,
        roomName: room?.name || stop.roomName,
        mealName: meal?.name || stop.mealName || "Room Only (EP)",
      }));

      const res = await api.post("/proposals", {
        title: values.title,
        customer_name: values.customer_name,
        customer_type: values.customer_type,
        estimated_booking_date: values.estimated_booking_date,
        flights_booked: values.flights_booked,
        markup_type: values.markup_type,
        markup_value: values.markup_value,
        start_date: draft.startDate,
        end_date: endDate,
        adults: draft.adults,
        children: draft.children,
        total_nights: totalNights,
        total_price: pricing.totalPrice,
        per_adult_price: pricing.perAdultPrice,
        payload: { ...draft, title: values.title, stops: enrichedStops },
        status: "draft",
      });
      toast.success("Proposal saved!");
      localStorage.removeItem(DRAFT_KEY);
      setShowSaveModal(false);
      navigate(`/dashboard/proposals/${res.data?.data?.id ?? ""}`);
    } catch {
      toast.error("Failed to save proposal.");
    } finally {
      setSaving(false);
    }
  };

  const hotelStop = draft.stops.find((s) => s.uid === hotelModalUid);
  const roomStop = draft.stops.find((s) => s.uid === roomModalUid);
  const roomHotel = roomStop ? catalogs[roomStop.cityId]?.hotels.find((h) => h.id === roomStop.hotelId) : undefined;
  const activeDayObj = days.find((d) => d.dayNumber === activityModalDay);
  const changeDayObj = days.find((d) => d.dayNumber === changeDayNum);

  return (
    <div className="prop-container">
      <div className="prop-header">
        <div>
          <h1 className="prop-title">Create Trip Proposal</h1>
          <p className="prop-subtitle">Auto-loaded hotels, dynamic day plans, AM/PM buffered activities &amp; live pricing (auto-saved).</p>
        </div>
        <div className="prop-actions">
          <button
            type="button"
            className="prop-btn-secondary"
            onClick={() => {
              localStorage.removeItem(DRAFT_KEY);
              setDraft(createInitialDraft());
            }}
          >
            <RotateCcw size={14} /> Reset Draft
          </button>
          <Link to="/dashboard/proposals" className="prop-btn-secondary">Saved Proposals</Link>
        </div>
      </div>

      {/* Trip & Multi-City Bar */}
      <div className="prop-config-card">
        <div className="prop-config-grid">
          <div className="prop-field">
            <label className="prop-label">Proposal Title</label>
            <input className="prop-input" value={draft.title} onChange={(e) => setDraft((p) => ({ ...p, title: e.target.value }))} />
          </div>
          <div className="prop-field">
            <label className="prop-label">Start Date</label>
            <input type="date" className="prop-input" value={draft.startDate} onChange={(e) => setDraft((p) => ({ ...p, startDate: e.target.value }))} />
          </div>
          <div className="prop-field">
            <label className="prop-label">Adults</label>
            <input type="number" min={1} className="prop-input" value={draft.adults} onChange={(e) => setDraft((p) => ({ ...p, adults: Math.max(1, Number(e.target.value) || 1) }))} />
          </div>
          <div className="prop-field">
            <label className="prop-label">Children</label>
            <input type="number" min={0} className="prop-input" value={draft.children} onChange={(e) => setDraft((p) => ({ ...p, children: Math.max(0, Number(e.target.value) || 0) }))} />
          </div>
          <div className="prop-field">
            <label className="prop-label">Season Rate</label>
            <select className="prop-input" value={draft.useSeasonRate ? "season" : "base"} onChange={(e) => setDraft((p) => ({ ...p, useSeasonRate: e.target.value === "season" }))}>
              <option value="base">Off-Season / Base</option>
              <option value="season">On-Season Rate</option>
            </select>
          </div>
        </div>

        <div className="prop-stops-bar">
          <span style={{ fontSize: 12, fontWeight: 700, color: "#475569" }}>CITIES:</span>
          {draft.stops.map((s) => (
            <div key={s.uid} className="prop-stop-pill">
              <span>{s.cityName}</span>
              <input type="number" min={1} max={30} className="prop-stop-nights" value={s.nights} onChange={(e) => handleUpdateNights(s.uid, Number(e.target.value))} />
              <span style={{ fontSize: 11, color: "#64748b" }}>N</span>
              {draft.stops.length > 1 && (
                <button type="button" className="prop-btn-danger" style={{ padding: "2px 5px" }} onClick={() => setDraft((p) => ({ ...p, stops: p.stops.filter((x) => x.uid !== s.uid) }))}>
                  <Trash2 size={11} />
                </button>
              )}
            </div>
          ))}
          <select className="prop-input" style={{ width: 170 }} value={cityToAdd} onChange={(e) => setCityToAdd(e.target.value)}>
            {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <button type="button" className="prop-btn-secondary" onClick={handleAddCityStop}><Plus size={13} /> Add City</button>
        </div>
      </div>

      <div className="prop-layout">
        <div>
          {/* Stays per City */}
          {pricing.stopBreakdowns.map(({ stop, hotel, room, meal, roomsNeeded, stayCost }) => {
            const imgUrl = hotel?.images?.[0]?.url || hotel?.images?.[0]?.path || "";
            return (
              <div key={stop.uid} className="prop-card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                  <h3 style={{ margin: 0, fontSize: 16 }}>Stay in {stop.cityName} • {stop.nights} Night(s)</h3>
                  <span style={{ fontWeight: 700, color: "#0f172a" }}>₹{stayCost.toLocaleString()}</span>
                </div>
                {!hotel ? (
                  <div className="prop-empty" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
                    <span>
                      {(catalogs[stop.cityId]?.hotels?.length ?? 0) > 0
                        ? `No hotel selected for ${stop.cityName}.`
                        : `No active hotels found in ${stop.cityName}.`}
                    </span>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
                      {(catalogs[stop.cityId]?.hotels?.length ?? 0) > 0 && (
                        <button type="button" className="prop-btn-primary" onClick={() => setHotelModalUid(stop.uid)}>
                          <Plus size={14} /> Select Hotel
                        </button>
                      )}
                      {isAdmin && (
                        <Link to="/dashboard/inventory/add" className="prop-btn-secondary">
                          <Plus size={14} /> Add Hotel in Inventory
                        </Link>
                      )}
                      <button type="button" className="prop-btn-secondary" onClick={() => loadCatalogForCity(stop.cityId, stop.uid)}>
                        Retry Loading
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="prop-stay-row">
                    {imgUrl ? <img src={imgUrl} alt={hotel.name} className="prop-stay-img" /> : <div className="prop-stay-img" style={{ display: "flex", alignItems: "center", justifyContent: "center" }}><Building2 size={28} color="#94a3b8" /></div>}
                    <div className="prop-stay-body">
                      <div style={{ fontWeight: 700, fontSize: 16 }}>{hotel.name} {hotel.star_rating ? `(${hotel.star_rating}★)` : ""}</div>
                      <div style={{ fontSize: 12, color: "#64748b", marginBottom: 6 }}>{hotel.address || "—"}</div>
                      <div style={{ fontSize: 13, color: "#15803d", fontWeight: 600 }}>
                        {roomsNeeded} × {room?.name || "Standard Room"} {meal ? `• ${meal.name}` : "• Room Only (EP)"}
                      </div>
                      <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                        <button type="button" className="prop-btn-secondary" onClick={() => setRoomModalUid(stop.uid)}>Change Room</button>
                        <button type="button" className="prop-btn-secondary" onClick={() => setHotelModalUid(stop.uid)}>Change Hotel</button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {/* Day-by-Day Itinerary */}
          {days.map((d) => {
            const ov = draft.dayOverrides[d.dayNumber];
            const acts = draft.dayActivities[d.dayNumber] || [];
            return (
              <div key={d.dayNumber} className="prop-card">
                <div className="prop-day-head">
                  <div>
                    <span className="prop-pill prop-pill-blue">Day {d.dayNumber} • {formatDisplayDate(d.date)}</span>
                    <h4 style={{ margin: "8px 0 6px", fontSize: 15.5 }}>{ov?.title || d.defaultTitle}</h4>
                    <span className="prop-pill prop-pill-teal">
                      {d.cityName}{!d.isLastDay ? ` • Overnight at ${d.hotelName}` : ""}
                    </span>
                  </div>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button type="button" className="prop-btn-secondary" onClick={() => setActivityModalDay(d.dayNumber)}><Plus size={13} /> Activities</button>
                    <button type="button" className="prop-btn-secondary" onClick={() => setChangeDayNum(d.dayNumber)}><Edit3 size={13} /> Change Day</button>
                  </div>
                </div>

                {ov?.transferLabel && (
                  <div className="prop-act-row">
                    <span><strong>Transfer:</strong> {ov.transferLabel}</span>
                    <strong>₹{Number(ov.transferPrice || 0).toLocaleString()}</strong>
                  </div>
                )}

                {acts.map((a) => (
                  <div key={a.uid} className="prop-act-row">
                    <div>
                      <strong>{a.name}</strong>
                      <div style={{ fontSize: 12, color: "#64748b" }}>
                        <Clock size={11} style={{ display: "inline", marginRight: 4 }} />
                        {formatAmPm(a.startTime)} – {formatAmPm(a.endTime)}
                        {a.transferName ? ` • ${a.transferName} (+₹${a.transferPrice.toLocaleString()})` : ""}
                      </div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <strong>₹{(a.basePrice * draft.adults + a.transferPrice).toLocaleString()}</strong>
                      <button
                        type="button"
                        className="prop-btn-danger"
                        onClick={() =>
                          setDraft((p) => ({
                            ...p,
                            dayActivities: { ...p.dayActivities, [d.dayNumber]: (p.dayActivities[d.dayNumber] || []).filter((x) => x.uid !== a.uid) },
                          }))
                        }
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            );
          })}
        </div>

        {/* Sticky Price Summary */}
        <aside className="prop-summary">
          <h3 style={{ margin: "0 0 12px", fontSize: 18 }}>Price Summary</h3>
          <div className="prop-price-row"><span>Price per adult</span><strong>₹{pricing.perAdultPrice.toLocaleString()}</strong></div>
          <div className="prop-price-row"><span>Hotels &amp; Meals</span><span>₹{pricing.hotelTotal.toLocaleString()}</span></div>
          <div className="prop-price-row"><span>Activities</span><span>₹{pricing.activityTotal.toLocaleString()}</span></div>
          <div className="prop-price-row"><span>Transfers</span><span>₹{pricing.transferTotal.toLocaleString()}</span></div>
          <hr style={{ border: "none", borderTop: "1px solid #e2e8f0", margin: "12px 0" }} />
          <div className="prop-price-row" style={{ alignItems: "center" }}>
            <strong style={{ color: "#0f172a" }}>Total Price</strong>
            <span className="prop-total">₹{pricing.totalPrice.toLocaleString()}</span>
          </div>
          <button
            type="button"
            className="prop-btn-primary"
            style={{ width: "100%", marginTop: 12, padding: "11px 16px" }}
            disabled={saving || draft.stops.length === 0}
            onClick={() => {
              const missingHotel = draft.stops.find((s) => !s.hotelId || !s.roomTypeId);
              if (missingHotel) {
                toast.error(`Please select a hotel and room for ${missingHotel.cityName} before saving.`);
                return;
              }
              setShowSaveModal(true);
            }}
          >
            <Save size={15} /> Save As Proposal
          </button>

          <hr style={{ border: "none", borderTop: "1px solid #e2e8f0", margin: "16px 0" }} />
          <h4 style={{ margin: "0 0 8px", fontSize: 14 }}>Trip Summary</h4>
          <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12.5, color: "#475569", lineHeight: 1.6 }}>
            {pricing.stopBreakdowns.map(({ stop, hotel, room, meal, roomsNeeded }) => (
              <li key={stop.uid}>
                <strong>{stop.nights}N in {stop.cityName}</strong> — {hotel?.name || "No hotel"} ({roomsNeeded}× {room?.name || "Room"}{meal ? `, ${meal.name}` : ""})
              </li>
            ))}
            <li>{totalNights} Nights / {days.length} Days • {draft.adults} Adult(s){draft.children > 0 ? `, ${draft.children} Child` : ""}</li>
          </ul>
        </aside>
      </div>

      {hotelStop && (
        <ChangeHotelModal
          cityName={hotelStop.cityName}
          hotels={catalogs[hotelStop.cityId]?.hotels || []}
          selectedHotelId={hotelStop.hotelId}
          useSeasonRate={draft.useSeasonRate}
          onClose={() => setHotelModalUid(null)}
          onSelect={(hotel) => {
            const defRoom = hotel.room_types?.[0];
            const defMeal = (defRoom?.room_configurations || []).find((c) => c.type === "meal");
            setDraft((p) => ({
              ...p,
              stops: p.stops.map((s) => (s.uid === hotelStop.uid ? { ...s, hotelId: hotel.id, roomTypeId: defRoom?.id ?? null, mealConfigId: defMeal?.id ?? null } : s)),
            }));
            setHotelModalUid(null);
          }}
        />
      )}

      {roomStop && roomHotel && (
        <ChangeRoomModal
          hotel={roomHotel}
          selectedRoomId={roomStop.roomTypeId}
          selectedMealId={roomStop.mealConfigId}
          useSeasonRate={draft.useSeasonRate}
          onClose={() => setRoomModalUid(null)}
          onSelect={(roomId, mealId) => {
            setDraft((p) => ({
              ...p,
              stops: p.stops.map((s) => (s.uid === roomStop.uid ? { ...s, roomTypeId: roomId, mealConfigId: mealId } : s)),
            }));
            setRoomModalUid(null);
          }}
        />
      )}

      {activeDayObj && (
        <AddActivityModal
          dayNumber={activeDayObj.dayNumber}
          cityName={activeDayObj.cityName}
          activities={catalogs[activeDayObj.cityId]?.activities || []}
          existingOnDay={draft.dayActivities[activeDayObj.dayNumber] || []}
          allDayActivities={draft.dayActivities}
          adults={draft.adults}
          timeCtx={{
            isFirstDay: activeDayObj.isFirstDay,
            isLastDay: activeDayObj.isLastDay,
            arrivalTime: draft.arrivalTime,
            departureTime: draft.departureTime,
          }}
          onClose={() => setActivityModalDay(null)}
          onAdd={(item) => {
            setDraft((p) => ({
              ...p,
              dayActivities: { ...p.dayActivities, [activeDayObj.dayNumber]: [...(p.dayActivities[activeDayObj.dayNumber] || []), item] },
            }));
            setActivityModalDay(null);
          }}
        />
      )}

      {changeDayObj && (
        <ChangeDayModal
          dayNumber={changeDayObj.dayNumber}
          initialTitle={changeDayObj.defaultTitle}
          initialOverride={draft.dayOverrides[changeDayObj.dayNumber]}
          onClose={() => setChangeDayNum(null)}
          onSave={(ov) => {
            setDraft((p) => ({ ...p, dayOverrides: { ...p.dayOverrides, [changeDayObj.dayNumber]: ov } }));
            setChangeDayNum(null);
          }}
        />
      )}

      {showSaveModal && (
        <SaveProposalModal
          initialTitle={draft.title.trim() || `Trip to ${draft.stops.map((s) => s.cityName).join(" & ")}`}
          netPrice={pricing.totalPrice}
          saving={saving}
          onClose={() => setShowSaveModal(false)}
          onSave={handleSaveProposal}
        />
      )}
    </div>
  );
};

export default CreateProposalPage;
