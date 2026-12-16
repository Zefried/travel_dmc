// Step 1 — imports

import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { Star, Trash2, Upload } from "lucide-react";
import api from "../../../../api/axios";
import EditableField from "../../../../Components/EditableField/EditableField";
import './Style/PropertyDetail.css';


// Step 2 — types

type Location = {
    id: number;
    name: string;
};

type PropertyImage = {
    id: number;
    image_url: string;
    image_name: string;
    is_primary: boolean;
};

type RoomConfigItem = {
    id: number;
    type: string;
    name: string;
    meal_code: string | null;
    extra_price: string | number | null;
    on_season_price: string | number | null;
    status: string;
};

type RoomItem = {
    id: number;
    room_no: string;
    status: string;
};

type RoomTypeItem = {
    id: number;
    name: string;
    type: string;
    max_adults: number;
    max_children: number;
    max_occupancy: number;
    base_price: string | number | null;
    on_season_rate: string | number | null;
    agent_discount_type: "percentage" | "flat" | null;
    agent_discount_value: string | number | null;
    description: string | null;
    status: string;
    room_configurations?: RoomConfigItem[];
    rooms?: RoomItem[];
    images?: PropertyImage[];
};

type Property = {
    id: number;
    hotel_admin_id: number;
    country_id: number;
    state_id: number;
    city_id: number;
    name: string;
    type: string;
    star_rating: number;
    description: string | null;
    address: string;
    postal_code: string;
    latitude: string;
    longitude: string;
    phone: string;
    alternative_phone: string | null;
    email: string;
    website: string | null;
    status: string;
    created_at: string;
    updated_at: string;
    country: Location;
    state: Location;
    city: Location;
    images?: PropertyImage[];
    room_types?: RoomTypeItem[];
};

type EditableField =
    | "name"
    | "type"
    | "star_rating"
    | "description"
    | "address"
    | "postal_code"
    | "latitude"
    | "longitude"
    | "phone"
    | "alternative_phone"
    | "email"
    | "website"
    | "status";

type EditableFieldConfig = {
    key: EditableField;
    label: string;
    type?: "text" | "number" | "email" | "url" | "textarea";
};


// Step 3 — component

const PropertyDetails = () => {

    // Step 4 — state

    const { id } = useParams<{ id: string }>();

    const [property, setProperty] = useState<Property | null>(null);

    const [editingField, setEditingField] =
        useState<EditableField | null>(null);

    const [editValue, setEditValue] = useState<string>("");

    const [loading, setLoading] = useState(false);
    const [updating, setUpdating] = useState(false);

    const [error, setError] = useState("");
    const [updateError, setUpdateError] = useState("");
    const [uploadingTarget, setUploadingTarget] = useState<string | null>(null);
    const [imageMsg, setImageMsg] = useState("");


    // Step 5 — functions

    const fetchProperty = async () => {

        if (!id) {
            setError("Property ID is missing.");
            return;
        }

        const response = await api.get(
            `/hotel/properties/${id}`
        );

        setProperty(response.data.data);
    };


    const updatePropertyField = async (
        field: EditableField,
        value: string
    ) => {

        if (!property) {
            return;
        }

        if (!value.trim() && field !== "alternative_phone") {
            setUpdateError(
                `${field} is required.`
            );
            return;
        }

        setUpdating(true);
        setUpdateError("");

        try {

            const payload: Record<string, string | number | null> = {};

            if (field === "star_rating") {

                payload[field] = Number(value);

            } else if (
                field === "alternative_phone" ||
                field === "website" ||
                field === "description"
            ) {

                payload[field] = value.trim() || null;

            } else {

                payload[field] = value.trim();
            }

            await api.patch(
                `/hotel/properties/${property.id}`,
                payload
            );

            await fetchProperty();

            setEditingField(null);
            setEditValue("");

        } catch (error: any) {

            setUpdateError(
                error?.response?.data?.message ||
                "Failed to update property."
            );

        } finally {

            setUpdating(false);
        }
    };


    // Step 6 — effects

    useEffect(() => {

        const loadProperty = async () => {

            setLoading(true);
            setError("");

            try {

                await fetchProperty();

            } catch (error: any) {

                setError(
                    error?.response?.data?.message ||
                    "Failed to load property details."
                );

            } finally {

                setLoading(false);
            }
        };

        loadProperty();

    }, [id]);


    // Step 7 — handlers

    const handleEditClick = (
        field: EditableField
    ) => {

        if (!property) {
            return;
        }

        setUpdateError("");
        setEditingField(field);

        const currentValue = property[field];

        setEditValue(
            currentValue === null
                ? ""
                : String(currentValue)
        );
    };


    const handleCancelEdit = () => {

        setEditingField(null);
        setEditValue("");
        setUpdateError("");
    };


    // Step 8 — field configuration

    const overviewFields: EditableFieldConfig[] = [
        { key: "name", label: "Property Name" },
        { key: "type", label: "Type" },
        { key: "star_rating", label: "Star Rating", type: "number" },
        { key: "status", label: "Status" },
        { key: "phone", label: "Phone" },
        { key: "alternative_phone", label: "Alternative Phone" },
        { key: "email", label: "Email", type: "email" },
        { key: "website", label: "Website", type: "url" },
    ];

    const addressFields: EditableFieldConfig[] = [
        { key: "address", label: "Address" },
        { key: "postal_code", label: "Postal Code" },
        { key: "latitude", label: "Latitude" },
        { key: "longitude", label: "Longitude" },
    ];

    const descriptionField: EditableFieldConfig = {
        key: "description",
        label: "Description",
        type: "textarea",
    };

    const resolveImageUrl = (path: string) => {
        if (path.startsWith("http://") || path.startsWith("https://")) return path;
        const apiUrl = import.meta.env.VITE_API_URL?.replace(/\/$/, "") || "";
        const cleanPath = path.replace(/^\/?(storage\/)?/, "");
        return `${apiUrl}/storage/${cleanPath}`;
    };

    const handleUploadImages = async (
        e: React.ChangeEvent<HTMLInputElement>,
        imageableType: string,
        imageableId: number
    ) => {
        if (!e.target.files || e.target.files.length === 0) return;
        const targetKey = `${imageableType}:${imageableId}`;
        setUploadingTarget(targetKey);
        setImageMsg("");
        setUpdateError("");

        try {
            const formData = new FormData();
            formData.append("imageable_id", String(imageableId));
            formData.append("imageable_type", imageableType);
            Array.from(e.target.files).forEach((file) => formData.append("images[]", file));

            const res = await api.post("/images", formData);
            const uploadedCount = res.data?.uploaded?.length ?? 0;
            const dupes: string[] = res.data?.duplicates ?? [];
            const parts = [`Uploaded ${uploadedCount} image(s).`];
            if (dupes.length > 0) parts.push(`Skipped duplicate(s): ${dupes.join(", ")}`);
            setImageMsg(parts.join(" "));
            await fetchProperty();
        } catch (err: any) {
            setUpdateError(err?.response?.data?.message || "Failed to upload images.");
        } finally {
            setUploadingTarget(null);
            e.target.value = "";
        }
    };

    const handleSetPrimaryImage = async (imageId: number) => {
        setImageMsg("");
        setUpdateError("");
        try {
            await api.patch(`/images/${imageId}/primary`);
            setImageMsg("Primary image updated.");
            await fetchProperty();
        } catch (err: any) {
            setUpdateError(err?.response?.data?.message || "Failed to set primary image.");
        }
    };

    const handleDeleteImage = async (imageId: number) => {
        setImageMsg("");
        setUpdateError("");
        try {
            await api.delete(`/images/${imageId}`);
            setImageMsg("Image deleted.");
            await fetchProperty();
        } catch (err: any) {
            setUpdateError(err?.response?.data?.message || "Failed to delete image.");
        }
    };

    const renderEditableField = (field: EditableFieldConfig, fullWidth = false) => (
        <div key={field.key} className={fullWidth ? "pd-field-full" : undefined}>
            <EditableField
                label={field.label}
                value={property?.[field.key] === null || property?.[field.key] === undefined ? "" : String(property[field.key])}
                editValue={editValue}
                isEditing={editingField === field.key}
                updating={updating}
                type={field.type}
                onEditValueChange={setEditValue}
                onEditClick={() => handleEditClick(field.key)}
                onSave={() => updatePropertyField(field.key, editValue)}
                onCancel={handleCancelEdit}
            />
        </div>
    );

    // Step 9 — return()

    return (
        <div className="pd-container">
            <div className="pd-header">
                <h1 className="pd-title">Property Details</h1>
                <div className="pd-header-links">
                    {property && (
                        <Link to={`/dashboard/inventory/analytics/${property.id}`} className="pd-back-link">
                            Room Analytics →
                        </Link>
                    )}
                    <Link to="/dashboard/inventory" className="pd-back-link">
                        ← Back to Inventory
                    </Link>
                </div>
            </div>

            {loading && <p className="pd-loading">Loading property...</p>}
            {error && <p className="pd-error">{error}</p>}
            {updateError && <p className="pd-update-error">{updateError}</p>}

            {!loading && !error && property && (
                <>
                    {/* Top Hero & Images Card */}
                    <div className="pd-hero-card">
                        <div className="pd-gallery-toolbar">
                            <span className="pd-section-heading">
                                Property Images ({property.images?.length ?? 0})
                            </span>
                            <label className="pd-upload-btn">
                                <Upload size={14} />
                                <span>
                                    {uploadingTarget === `App\\Models\\Property:${property.id}`
                                        ? "Uploading..."
                                        : "Add / Upload Images"}
                                </span>
                                <input
                                    type="file"
                                    accept="image/*"
                                    multiple
                                    hidden
                                    disabled={uploadingTarget !== null}
                                    onChange={(e) => handleUploadImages(e, "App\\Models\\Property", property.id)}
                                />
                            </label>
                        </div>

                        {imageMsg && <div className="pd-image-msg">{imageMsg}</div>}

                        {property.images && property.images.length > 0 ? (
                            <div className="pd-gallery-strip">
                                {property.images.map((img) => (
                                    <div key={img.id} className="pd-gallery-item">
                                        <img
                                            src={resolveImageUrl(img.image_url)}
                                            alt={img.image_name}
                                        />
                                        {img.is_primary && (
                                            <span className="pd-primary-tag">Primary</span>
                                        )}
                                        <div className="pd-gallery-actions">
                                            {!img.is_primary && (
                                                <button
                                                    type="button"
                                                    className="pd-img-btn"
                                                    onClick={() => handleSetPrimaryImage(img.id)}
                                                    title="Set as Primary"
                                                >
                                                    <Star size={12} /> Primary
                                                </button>
                                            )}
                                            <button
                                                type="button"
                                                className="pd-img-btn pd-img-btn--danger"
                                                onClick={() => handleDeleteImage(img.id)}
                                                title="Delete Image"
                                            >
                                                <Trash2 size={12} /> Delete
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="pd-gallery-empty">
                                No images uploaded yet. Click "Add / Upload Images" above to add photos.
                            </div>
                        )}

                        <div className="pd-property-header">
                            <div>
                                <h2 className="pd-property-name">{property.name}</h2>
                                <p className="pd-property-sub">
                                    {property.city.name}, {property.state.name}, {property.country.name}
                                </p>
                            </div>
                            <span
                                className={`pd-status-pill ${
                                    property.status?.toLowerCase() === "inactive"
                                        ? "pd-status-pill--inactive"
                                        : ""
                                }`}
                            >
                                {property.status || "active"}
                            </span>
                        </div>
                    </div>

                    {/* Vertical Table Cards */}
                    <div className="pd-cards-stack">
                        <section className="pd-table-card">
                            <div className="pd-card-header">
                                <h3 className="pd-section-heading">Overview & Contact</h3>
                            </div>
                            <div className="pd-fields-grid">
                                {overviewFields.map((f) => renderEditableField(f))}
                                {renderEditableField(descriptionField, true)}
                            </div>
                        </section>

                        <section className="pd-table-card">
                            <div className="pd-card-header">
                                <h3 className="pd-section-heading">Address & Coordinates</h3>
                            </div>
                            <div className="pd-fields-grid">
                                {addressFields.map((f) => renderEditableField(f))}
                            </div>
                        </section>

                        <section className="pd-table-card">
                            <div className="pd-card-header">
                                <h3 className="pd-section-heading">
                                    Room Types, Meal & Bed Configurations ({property.room_types?.length ?? 0})
                                </h3>
                            </div>
                            {!property.room_types || property.room_types.length === 0 ? (
                                <div className="pd-kv-list">
                                    <p className="pd-loading">No room types configured for this property yet.</p>
                                </div>
                            ) : (
                                property.room_types.map((rt) => {
                                    const mealConfigs = (rt.room_configurations || []).filter(
                                        (c) => c.type.toLowerCase() === "meal"
                                    );
                                    const bedConfigs = (rt.room_configurations || []).filter(
                                        (c) => c.type.toLowerCase() !== "meal"
                                    );

                                    return (
                                        <div key={rt.id} className="pd-roomtype-block">
                                            <div className="pd-roomtype-head">
                                                <div className="pd-roomtype-title-wrap">
                                                    <h4 className="pd-roomtype-name">{rt.name}</h4>
                                                    <span className="pd-roomtype-badge">{rt.type}</span>
                                                </div>
                                                <span className="pd-roomtype-price">
                                                    {rt.base_price ? `Off-Season: ₹${Number(rt.base_price).toLocaleString()}` : "Price N/A"}
                                                    {rt.on_season_rate ? ` • On-Season: ₹${Number(rt.on_season_rate).toLocaleString()}` : ""}
                                                    {rt.agent_discount_type && rt.agent_discount_value
                                                        ? ` • Agent: -${rt.agent_discount_type === "percentage" ? `${Number(rt.agent_discount_value)}%` : `₹${Number(rt.agent_discount_value).toLocaleString()}`}`
                                                        : ""}
                                                </span>
                                            </div>

                                            <div className="pd-roomtype-meta">
                                                <span>Max Adults: <strong>{rt.max_adults}</strong></span>
                                                <span>Max Children: <strong>{rt.max_children}</strong></span>
                                                <span>Max Occupancy: <strong>{rt.max_occupancy}</strong></span>
                                                <span>
                                                    Rooms ({rt.rooms?.length ?? 0}):{" "}
                                                    <strong>
                                                        {rt.rooms && rt.rooms.length > 0
                                                            ? rt.rooms.map((r) => r.room_no).join(", ")
                                                            : "None"}
                                                    </strong>
                                                </span>
                                            </div>

                                            {rt.description && (
                                                <p className="pd-roomtype-desc">{rt.description}</p>
                                            )}

                                            <div className="pd-config-grid">
                                                <div className="pd-config-box">
                                                    <h5 className="pd-config-box-title">Meal Config</h5>
                                                    {mealConfigs.length === 0 ? (
                                                        <div className="pd-config-row">No meal plans added.</div>
                                                    ) : (
                                                        mealConfigs.map((mc) => (
                                                            <div key={mc.id} className="pd-config-row">
                                                                <span>
                                                                    {mc.name} {mc.meal_code ? `(${mc.meal_code})` : ""}
                                                                </span>
                                                                <span className="pd-config-price">
                                                                    {Number(mc.extra_price) > 0
                                                                        ? `+₹${Number(mc.extra_price).toLocaleString()}`
                                                                        : "Included"}
                                                                </span>
                                                            </div>
                                                        ))
                                                    )}
                                                </div>

                                                <div className="pd-config-box">
                                                    <h5 className="pd-config-box-title">Bed & Extra Config</h5>
                                                    {bedConfigs.length === 0 ? (
                                                        <div className="pd-config-row">No bed/extra configs added.</div>
                                                    ) : (
                                                        bedConfigs.map((bc) => (
                                                            <div key={bc.id} className="pd-config-row">
                                                                <span>{bc.name}</span>
                                                                <span className="pd-config-price">
                                                                    {bc.extra_price !== null
                                                                        ? `₹${Number(bc.extra_price).toLocaleString()}`
                                                                        : "—"}
                                                                    {bc.on_season_price !== null &&
                                                                    Number(bc.on_season_price) !== Number(bc.extra_price)
                                                                        ? ` (On: ₹${Number(bc.on_season_price).toLocaleString()})`
                                                                        : ""}
                                                                </span>
                                                            </div>
                                                        ))
                                                    )}
                                                </div>
                                            </div>

                                            <div className="pd-rt-images-section">
                                                <div className="pd-rt-images-head">
                                                    <h5 className="pd-config-box-title" style={{ margin: 0 }}>
                                                        Room Type Images ({rt.images?.length ?? 0})
                                                    </h5>
                                                    <label className="pd-upload-btn pd-upload-btn--sm">
                                                        <Upload size={12} />
                                                        <span>
                                                            {uploadingTarget === `App\\Models\\RoomType:${rt.id}`
                                                                ? "Uploading..."
                                                                : "Add Room Images"}
                                                        </span>
                                                        <input
                                                            type="file"
                                                            accept="image/*"
                                                            multiple
                                                            hidden
                                                            disabled={uploadingTarget !== null}
                                                            onChange={(e) => handleUploadImages(e, "App\\Models\\RoomType", rt.id)}
                                                        />
                                                    </label>
                                                </div>

                                                {rt.images && rt.images.length > 0 ? (
                                                    <div className="pd-rt-gallery-strip">
                                                        {rt.images.map((img) => (
                                                            <div key={img.id} className="pd-gallery-item pd-gallery-item--sm">
                                                                <img src={resolveImageUrl(img.image_url)} alt={img.image_name} />
                                                                {img.is_primary && <span className="pd-primary-tag">Primary</span>}
                                                                <div className="pd-gallery-actions">
                                                                    {!img.is_primary && (
                                                                        <button
                                                                            type="button"
                                                                            className="pd-img-btn"
                                                                            onClick={() => handleSetPrimaryImage(img.id)}
                                                                        >
                                                                            <Star size={12} /> Primary
                                                                        </button>
                                                                    )}
                                                                    <button
                                                                        type="button"
                                                                        className="pd-img-btn pd-img-btn--danger"
                                                                        onClick={() => handleDeleteImage(img.id)}
                                                                    >
                                                                        <Trash2 size={12} /> Delete
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                ) : (
                                                    <p className="pd-rt-no-img">No room images uploaded yet.</p>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </section>

                        <div className="pd-bottom-grid">
                            <section className="pd-table-card">
                                <div className="pd-card-header">
                                    <h3 className="pd-section-heading">Location</h3>
                                </div>
                                <div className="pd-kv-list">
                                    <div className="pd-readonly-field">
                                        <span className="pd-readonly-label">Country</span>
                                        <span className="pd-readonly-value">{property.country.name}</span>
                                    </div>
                                    <div className="pd-readonly-field">
                                        <span className="pd-readonly-label">State</span>
                                        <span className="pd-readonly-value">{property.state.name}</span>
                                    </div>
                                    <div className="pd-readonly-field">
                                        <span className="pd-readonly-label">City</span>
                                        <span className="pd-readonly-value">{property.city.name}</span>
                                    </div>
                                </div>
                            </section>

                            <section className="pd-table-card">
                                <div className="pd-card-header">
                                    <h3 className="pd-section-heading">Metadata</h3>
                                </div>
                                <div className="pd-kv-list">
                                    <div className="pd-metadata-field">
                                        <span className="pd-metadata-label">Property ID</span>
                                        <span className="pd-metadata-value">{property.id}</span>
                                    </div>
                                    <div className="pd-metadata-field">
                                        <span className="pd-metadata-label">Hotel Admin ID</span>
                                        <span className="pd-metadata-value">{property.hotel_admin_id}</span>
                                    </div>
                                    <div className="pd-metadata-field">
                                        <span className="pd-metadata-label">Created At</span>
                                        <span className="pd-metadata-value">
                                            {new Date(property.created_at).toLocaleDateString()}
                                        </span>
                                    </div>
                                    <div className="pd-metadata-field">
                                        <span className="pd-metadata-label">Updated At</span>
                                        <span className="pd-metadata-value">
                                            {new Date(property.updated_at).toLocaleDateString()}
                                        </span>
                                    </div>
                                </div>
                            </section>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};


export default PropertyDetails;