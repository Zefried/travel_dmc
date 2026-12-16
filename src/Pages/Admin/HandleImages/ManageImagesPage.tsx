import React, { useEffect, useMemo, useState } from "react";
import { Star, Trash2, Upload } from "lucide-react";
import api from "../../../api/axios";
import "./HandleImages.css";

interface LocationOption {
  id: number;
  name: string;
  country_id?: number;
  state_id?: number;
}

interface HotelAdminRef {
  id: number;
  name: string;
  email: string | null;
}

interface PropertyOption {
  id: number;
  name: string;
  country_id: number;
  state_id: number;
  city_id: number;
  hotel_admin_id: number;
  hotel_admin?: HotelAdminRef;
}

interface RoomTypeOption {
  id: number;
  name: string;
  type: string;
}

interface ImageRecord {
  id: number;
  image_url: string;
  image_name: string;
  sort_order: number;
  is_primary: boolean;
}

const PROPERTY_TYPE = "App\\Models\\Property";
const ROOM_TYPE_TYPE = "App\\Models\\RoomType";

const resolveImageUrl = (path: string): string => {
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  const apiUrl = import.meta.env.VITE_API_URL?.replace(/\/$/, "") || "";
  const cleanPath = path.replace(/^\/?(storage\/)?/, "");
  return `${apiUrl}/storage/${cleanPath}`;
};

const ManageImagesPage = () => {
  const [countries, setCountries] = useState<LocationOption[]>([]);
  const [states, setStates] = useState<LocationOption[]>([]);
  const [cities, setCities] = useState<LocationOption[]>([]);
  const [properties, setProperties] = useState<PropertyOption[]>([]);

  const [countryId, setCountryId] = useState<number | "">("");
  const [stateId, setStateId] = useState<number | "">("");
  const [cityId, setCityId] = useState<number | "">("");
  const [hotelAdminId, setHotelAdminId] = useState<number | "">("");
  const [propertyId, setPropertyId] = useState<number | "">("");

  const [targetKind, setTargetKind] = useState<"property" | "room_type">("property");
  const [roomTypes, setRoomTypes] = useState<RoomTypeOption[]>([]);
  const [roomTypeId, setRoomTypeId] = useState<number | "">("");

  const [images, setImages] = useState<ImageRecord[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);

  const [loadingInit, setLoadingInit] = useState(true);
  const [loadingImages, setLoadingImages] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Load Country, State, City, Hotel Admin & Property options once
  useEffect(() => {
    const loadOptions = async () => {
      setLoadingInit(true);
      setError("");
      try {
        const res = await api.get("/admin/properties/options");
        if (res.data?.status) {
          const props: PropertyOption[] = res.data.data || [];
          const cList: LocationOption[] = res.data.location_data?.countries || [];
          const sList: LocationOption[] = res.data.location_data?.states || [];
          const ctList: LocationOption[] = res.data.location_data?.cities || [];

          setProperties(props);
          setCountries(cList);
          setStates(sList);
          setCities(ctList);

          if (cList.length > 0) setCountryId(cList[0].id);
          if (sList.length > 0) {
            setStateId(sList[0].id);
            const firstCity = ctList.find((c) => c.state_id === sList[0].id);
            if (firstCity) setCityId(firstCity.id);
          }
        }
      } catch (err: any) {
        setError(err?.response?.data?.message || "Failed to load properties.");
      } finally {
        setLoadingInit(false);
      }
    };
    loadOptions();
  }, []);

  const filteredStates = useMemo(
    () => (countryId ? states.filter((s) => s.country_id === countryId) : states),
    [states, countryId]
  );

  const filteredCities = useMemo(
    () => (stateId ? cities.filter((c) => c.state_id === stateId) : cities),
    [cities, stateId]
  );

  const locationFilteredProps = useMemo(
    () =>
      properties.filter((p) => {
        if (countryId && p.country_id !== countryId) return false;
        if (stateId && p.state_id !== stateId) return false;
        if (cityId && p.city_id !== cityId) return false;
        return true;
      }),
    [properties, countryId, stateId, cityId]
  );

  const hotelAdminOptions = useMemo(() => {
    const map = new Map<number, HotelAdminRef>();
    for (const p of locationFilteredProps) {
      if (p.hotel_admin && !map.has(p.hotel_admin.id)) {
        map.set(p.hotel_admin.id, p.hotel_admin);
      }
    }
    return Array.from(map.values());
  }, [locationFilteredProps]);

  const filteredProperties = useMemo(
    () =>
      hotelAdminId
        ? locationFilteredProps.filter((p) => p.hotel_admin_id === hotelAdminId)
        : locationFilteredProps,
    [locationFilteredProps, hotelAdminId]
  );

  // Auto-select first property when filteredProperties changes
  useEffect(() => {
    if (filteredProperties.length === 0) {
      setPropertyId("");
      return;
    }
    if (!filteredProperties.some((p) => p.id === propertyId)) {
      setPropertyId(filteredProperties[0].id);
    }
  }, [filteredProperties, propertyId]);

  // Load room types when property changes
  useEffect(() => {
    if (!propertyId) {
      setRoomTypes([]);
      setRoomTypeId("");
      return;
    }
    api
      .get(`/hotel/properties/${propertyId}`)
      .then((res) => {
        const rts: RoomTypeOption[] = res.data?.data?.room_types || [];
        setRoomTypes(rts);
        setRoomTypeId(rts.length > 0 ? rts[0].id : "");
      })
      .catch(() => {
        setRoomTypes([]);
        setRoomTypeId("");
      });
  }, [propertyId]);

  const activeImageableId = targetKind === "property" ? propertyId : roomTypeId;
  const activeImageableType = targetKind === "property" ? PROPERTY_TYPE : ROOM_TYPE_TYPE;

  const fetchImages = async () => {
    if (!activeImageableId) {
      setImages([]);
      return;
    }
    setLoadingImages(true);
    setError("");
    try {
      const res = await api.get("/images", {
        params: {
          imageable_id: activeImageableId,
          imageable_type: activeImageableType,
        },
      });
      setImages(res.data?.data || []);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to load images.");
      setImages([]);
    } finally {
      setLoadingImages(false);
    }
  };

  useEffect(() => {
    fetchImages();
  }, [activeImageableId, activeImageableType]);

  useEffect(() => {
    const urls = selectedFiles.map((f) => URL.createObjectURL(f));
    setPreviews(urls);
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [selectedFiles]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSelectedFiles(e.target.files ? Array.from(e.target.files) : []);
    setMessage("");
    setError("");
  };

  const handleUpload = async () => {
    if (!activeImageableId || selectedFiles.length === 0) return;
    setUploading(true);
    setMessage("");
    setError("");

    try {
      const formData = new FormData();
      formData.append("imageable_id", String(activeImageableId));
      formData.append("imageable_type", activeImageableType);
      selectedFiles.forEach((f) => formData.append("images[]", f));

      const res = await api.post("/images", formData);
      const uploadedCount = res.data?.uploaded?.length ?? 0;
      const dupes: string[] = res.data?.duplicates ?? [];
      const parts = [`Uploaded ${uploadedCount} image(s).`];
      if (dupes.length > 0) parts.push(`Skipped duplicate(s): ${dupes.join(", ")}`);

      setMessage(parts.join(" "));
      setSelectedFiles([]);
      await fetchImages();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to upload images.");
    } finally {
      setUploading(false);
    }
  };

  const handleSetPrimary = async (imageId: number) => {
    setMessage("");
    setError("");
    try {
      await api.patch(`/images/${imageId}/primary`);
      setMessage("Primary image updated.");
      await fetchImages();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to update primary image.");
    }
  };

  const handleDelete = async (imageId: number) => {
    setMessage("");
    setError("");
    try {
      await api.delete(`/images/${imageId}`);
      setMessage("Image deleted.");
      await fetchImages();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to delete image.");
    }
  };

  return (
    <div className="hi-container">
      <div className="hi-header">
        <h2 className="hi-title">Manage Images</h2>
        <p className="hi-subtitle">
          Select location, hotel admin & property to view, upload, set primary, or delete images.
        </p>
      </div>

      {loadingInit && <p className="hi-loading">Loading options...</p>}
      {error && <div className="hi-error">{error}</div>}
      {message && <div className="hi-success">{message}</div>}

      {!loadingInit && (
        <>
          {/* Cascading Filters */}
          <div className="hi-filter-grid">
            <div className="hi-filter-field">
              <label>Country</label>
              <select
                className="hi-input"
                value={countryId}
                onChange={(e) => {
                  const val = e.target.value ? Number(e.target.value) : "";
                  setCountryId(val);
                  setStateId("");
                  setCityId("");
                  setHotelAdminId("");
                }}
              >
                <option value="">All Countries</option>
                {countries.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            <div className="hi-filter-field">
              <label>State</label>
              <select
                className="hi-input"
                value={stateId}
                onChange={(e) => {
                  const val = e.target.value ? Number(e.target.value) : "";
                  setStateId(val);
                  const firstCity = val ? cities.find((c) => c.state_id === val) : undefined;
                  setCityId(firstCity ? firstCity.id : "");
                  setHotelAdminId("");
                }}
              >
                <option value="">All States</option>
                {filteredStates.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>

            <div className="hi-filter-field">
              <label>City</label>
              <select
                className="hi-input"
                value={cityId}
                onChange={(e) => {
                  setCityId(e.target.value ? Number(e.target.value) : "");
                  setHotelAdminId("");
                }}
              >
                <option value="">All Cities</option>
                {filteredCities.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            <div className="hi-filter-field">
              <label>Hotel Admin</label>
              <select
                className="hi-input"
                value={hotelAdminId}
                onChange={(e) => setHotelAdminId(e.target.value ? Number(e.target.value) : "")}
              >
                <option value="">All Hotel Admins</option>
                {hotelAdminOptions.map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </select>
            </div>

            <div className="hi-filter-field">
              <label>Hotel / Property</label>
              <select
                className="hi-input"
                value={propertyId}
                onChange={(e) => setPropertyId(e.target.value ? Number(e.target.value) : "")}
              >
                {filteredProperties.length === 0 ? (
                  <option value="">No properties found</option>
                ) : (
                  filteredProperties.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))
                )}
              </select>
            </div>

            <div className="hi-filter-field">
              <label>Target</label>
              <select
                className="hi-input"
                value={targetKind}
                onChange={(e) => setTargetKind(e.target.value as "property" | "room_type")}
              >
                <option value="property">Property Images</option>
                <option value="room_type">Room Type Images</option>
              </select>
            </div>

            {targetKind === "room_type" && (
              <div className="hi-filter-field">
                <label>Room Type</label>
                <select
                  className="hi-input"
                  value={roomTypeId}
                  onChange={(e) => setRoomTypeId(e.target.value ? Number(e.target.value) : "")}
                >
                  {roomTypes.length === 0 ? (
                    <option value="">No room types</option>
                  ) : (
                    roomTypes.map((rt) => (
                      <option key={rt.id} value={rt.id}>{rt.name}</option>
                    ))
                  )}
                </select>
              </div>
            )}
          </div>

          {/* Gallery & Upload Card */}
          {activeImageableId ? (
            <div className="hi-card">
              <div className="hi-card-header">
                <h3 className="hi-card-title">
                  {targetKind === "property" ? "Property Gallery" : "Room Type Gallery"} ({images.length})
                </h3>
              </div>

              {loadingImages ? (
                <p className="hi-loading">Loading images...</p>
              ) : images.length === 0 ? (
                <p className="hi-empty">No images uploaded yet for this selection.</p>
              ) : (
                <div className="hi-gallery-grid">
                  {images.map((img) => (
                    <figure key={img.id} className="hi-image-card">
                      <img src={resolveImageUrl(img.image_url)} alt={img.image_name} />
                      <figcaption className="hi-image-caption">
                        <span>{img.image_name}</span>
                        {img.is_primary && <span className="hi-primary-badge">Primary</span>}
                      </figcaption>
                      <div className="hi-image-actions">
                        {!img.is_primary && (
                          <button
                            type="button"
                            className="hi-btn-secondary"
                            onClick={() => handleSetPrimary(img.id)}
                          >
                            <Star size={12} /> Set Primary
                          </button>
                        )}
                        <button
                          type="button"
                          className="hi-btn-danger"
                          onClick={() => handleDelete(img.id)}
                        >
                          <Trash2 size={12} /> Delete
                        </button>
                      </div>
                    </figure>
                  ))}
                </div>
              )}

              <div className="hi-upload-box">
                <h4 className="hi-section-title">Add / Upload New Images</h4>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hi-file-input"
                  onChange={handleFileChange}
                />

                {selectedFiles.length > 0 && (
                  <div className="hi-gallery-grid">
                    {selectedFiles.map((file, idx) => (
                      <div key={idx} className="hi-image-card">
                        {previews[idx] && <img src={previews[idx]} alt={file.name} />}
                        <div className="hi-image-caption">{file.name}</div>
                      </div>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  className="hi-btn-primary"
                  onClick={handleUpload}
                  disabled={uploading || selectedFiles.length === 0}
                >
                  <Upload size={14} style={{ display: "inline", marginRight: 6 }} />
                  {uploading ? "Uploading..." : "Upload Images"}
                </button>
              </div>
            </div>
          ) : (
            <p className="hi-empty">Select a property / room type above to manage its images.</p>
          )}
        </>
      )}
    </div>
  );
};

export default ManageImagesPage;
