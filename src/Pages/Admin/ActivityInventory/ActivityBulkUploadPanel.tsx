import { useState, type ChangeEvent } from "react";
import { Link } from "react-router-dom";
import { Upload, CheckCircle2, AlertCircle, Loader2, FileSpreadsheet } from "lucide-react";
import { parseActivitySpreadsheet, type ParsedActivityInput } from "./excelActivityParser";

interface LocationOption {
  id: number;
  name: string;
}

interface SseEvent {
  step: string;
  status: "processing" | "done" | "error";
  message: string;
}

interface ActivityBulkUploadPanelProps {
  countries: LocationOption[];
  states: LocationOption[];
  cities: LocationOption[];
  countryId: string;
  stateId: string;
  cityId: string;
  onLocationChange: (patch: { country_id?: string; state_id?: string; city_id?: string }) => void;
}

export const ActivityBulkUploadPanel = ({
  countries,
  states,
  cities,
  countryId,
  stateId,
  cityId,
  onLocationChange,
}: ActivityBulkUploadPanelProps) => {
  const [fileName, setFileName] = useState("");
  const [parsed, setParsed] = useState<ParsedActivityInput[]>([]);
  const [parseError, setParseError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [events, setEvents] = useState<SseEvent[]>([]);
  const [done, setDone] = useState(false);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setParseError("");
    setEvents([]);
    setDone(false);
    if (!file) {
      setFileName("");
      setParsed([]);
      return;
    }
    setFileName(file.name);
    try {
      const items = await parseActivitySpreadsheet(file);
      setParsed(items);
    } catch (err) {
      setParsed([]);
      setParseError(err instanceof Error ? err.message : "Failed to parse spreadsheet.");
    }
  };

  const handleUpload = async () => {
    if (!countryId || !stateId || !cityId) {
      setParseError("Please select Country, State, and City before importing.");
      return;
    }
    if (parsed.length === 0) {
      setParseError("Please select a valid CSV or Excel file first.");
      return;
    }

    setParseError("");
    setUploading(true);
    setDone(false);
    setEvents([{ step: "init", status: "processing", message: "Connecting to server..." }]);

    try {
      const token = localStorage.getItem("token") || "";
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/activity/bulk-stream`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "text/event-stream",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          country_id: Number(countryId),
          state_id: Number(stateId),
          city_id: Number(cityId),
          activities: parsed,
        }),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || `Upload failed with status ${res.status}`);
      }

      const reader = res.body?.getReader();
      if (!reader) throw new Error("Streaming response is not supported by this browser.");

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done: streamDone } = await reader.read();
        if (streamDone) break;
        buffer += decoder.decode(value, { stream: true });

        const chunks = buffer.split("\n\n");
        buffer = chunks.pop() ?? "";

        for (const chunk of chunks) {
          const line = chunk.split("\n").find((l) => l.startsWith("data: "));
          if (!line) continue;
          try {
            const payload = JSON.parse(line.slice(6)) as SseEvent;
            setEvents((prev) => [
              ...prev.map((ev) =>
                ev.status === "processing"
                  ? { ...ev, status: payload.status === "error" ? ("error" as const) : ("done" as const) }
                  : ev
              ),
              payload,
            ]);
            if (payload.step === "complete" && payload.status === "done") {
              setDone(true);
            }
          } catch {
            // ignore malformed chunk
          }
        }
      }
    } catch (err) {
      setEvents((prev) => [
        ...prev,
        {
          step: "error",
          status: "error",
          message: err instanceof Error ? err.message : "Bulk import failed.",
        },
      ]);
    } finally {
      setUploading(false);
    }
  };

  const totalTransfers = parsed.reduce((acc, a) => acc + a.transfers.length, 0);

  return (
    <div className="acti-form-card">
      <h3 style={{ margin: "0 0 14px", fontSize: 16 }}>Bulk Upload Activities &amp; Transfers</h3>

      <div className="acti-form-grid" style={{ marginBottom: 16 }}>
        <div className="acti-field">
          <label className="acti-label">Country *</label>
          <select
            className="acti-input"
            value={countryId}
            onChange={(e) => onLocationChange({ country_id: e.target.value, state_id: "", city_id: "" })}
          >
            <option value="">Select Country</option>
            {countries.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="acti-field">
          <label className="acti-label">State *</label>
          <select
            className="acti-input"
            value={stateId}
            onChange={(e) => onLocationChange({ state_id: e.target.value, city_id: "" })}
            disabled={!countryId}
          >
            <option value="">Select State</option>
            {states.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div className="acti-field">
          <label className="acti-label">City *</label>
          <select
            className="acti-input"
            value={cityId}
            onChange={(e) => onLocationChange({ city_id: e.target.value })}
            disabled={!stateId}
          >
            <option value="">Select City</option>
            {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
      </div>

      <label className="acti-dropzone">
        <FileSpreadsheet size={24} color="#2563eb" />
        <div>
          <strong>{fileName || "Choose CSV or Excel (.xlsx, .xls, .csv)"}</strong>
          <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>
            15-column format: activity_name, category, description, duration, duration_unit, start_time, end_time, base_price, transfer_name, transfer_type, transfer_duration, transfer_duration_unit, transfer_price, pickup_type, pickup_description
          </div>
        </div>
        <input type="file" accept=".csv,.xlsx,.xls" onChange={handleFileChange} style={{ display: "none" }} />
      </label>

      {parseError && <div className="acti-msg-err" style={{ marginTop: 12 }}>{parseError}</div>}

      {parsed.length > 0 && (
        <div style={{ marginTop: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: "#0f172a" }}>
              Preview: {parsed.length} Activity(s), {totalTransfers} Transfer(s)
            </span>
            <button
              type="button"
              className="acti-btn-primary"
              onClick={handleUpload}
              disabled={uploading || !cityId}
            >
              {uploading ? <Loader2 size={15} className="spin" /> : <Upload size={15} />}
              {uploading ? "Importing..." : "Start Bulk Import"}
            </button>
          </div>

          <div className="acti-preview-wrap">
            <table className="acti-preview-table">
              <thead>
                <tr>
                  <th>Activity</th>
                  <th>Category</th>
                  <th>Duration</th>
                  <th>Timing</th>
                  <th>Base Price</th>
                  <th>Transfers</th>
                </tr>
              </thead>
              <tbody>
                {parsed.map((act, idx) => (
                  <tr key={idx}>
                    <td><strong>{act.name}</strong></td>
                    <td>{act.category}</td>
                    <td>{act.duration} {act.duration_unit}</td>
                    <td>{act.start_time || "—"} – {act.end_time || "—"}</td>
                    <td>₹{act.base_price}</td>
                    <td>{act.transfers.length}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {events.length > 0 && (
        <div className="acti-sse-log">
          {events.map((ev, i) => (
            <div key={i} className={`acti-sse-item acti-sse-${ev.status}`}>
              {ev.status === "done" && <CheckCircle2 size={15} />}
              {ev.status === "error" && <AlertCircle size={15} />}
              {ev.status === "processing" && <Loader2 size={15} />}
              <span>{ev.message}</span>
            </div>
          ))}
          {done && (
            <div style={{ marginTop: 10 }}>
              <Link to="/dashboard/activities" className="acti-btn-primary">
                View Activities →
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
