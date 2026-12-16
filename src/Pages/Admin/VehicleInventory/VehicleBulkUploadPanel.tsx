import { useState, type ChangeEvent } from "react";
import { Link } from "react-router-dom";
import { Upload, CheckCircle2, AlertCircle, Loader2, FileSpreadsheet } from "lucide-react";
import { parseVehicleSpreadsheet, type ParsedVehicleInput } from "./excelVehicleParser";

interface VehicleAdmin {
  id: number;
  name: string;
  phone: string;
}

interface SseEvent {
  step: string;
  status: "processing" | "done" | "error";
  message: string;
}

interface VehicleBulkUploadPanelProps {
  admins: VehicleAdmin[];
  vehicleAdminId: string;
  onAdminChange: (id: string) => void;
}

export const VehicleBulkUploadPanel = ({
  admins,
  vehicleAdminId,
  onAdminChange,
}: VehicleBulkUploadPanelProps) => {
  const [fileName, setFileName] = useState("");
  const [parsed, setParsed] = useState<ParsedVehicleInput[]>([]);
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
      const items = await parseVehicleSpreadsheet(file);
      setParsed(items);
    } catch (err) {
      setParsed([]);
      setParseError(err instanceof Error ? err.message : "Failed to parse spreadsheet.");
    }
  };

  const handleUpload = async () => {
    if (!vehicleAdminId) {
      setParseError("Please select a Vehicle Admin before importing.");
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
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/vehicle/bulk-stream`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "text/event-stream",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          vehicle_admin_id: Number(vehicleAdminId),
          vehicles: parsed,
        }),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || `Upload failed with status ${res.status}`);
      }

      const reader = res.body?.getReader();
      if (!reader) throw new Error("Streaming response is not supported.");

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
        ...prev.map((ev) => (ev.status === "processing" ? { ...ev, status: "error" as const } : ev)),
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

  return (
    <div className="veh-form-card">
      <h3 style={{ margin: "0 0 14px", fontSize: 16 }}>Bulk Upload Vehicles</h3>

      <div className="veh-form-grid" style={{ marginBottom: 16 }}>
        <div className="veh-field">
          <label className="veh-label">Vehicle Admin *</label>
          <select className="veh-input" value={vehicleAdminId} onChange={(e) => onAdminChange(e.target.value)}>
            <option value="">Select Vehicle Admin</option>
            {admins.map((a) => <option key={a.id} value={a.id}>{a.name} ({a.phone})</option>)}
          </select>
        </div>
      </div>

      <label className="veh-dropzone">
        <FileSpreadsheet size={24} color="#2563eb" />
        <div>
          <strong>{fileName || "Choose CSV or Excel (.xlsx, .xls, .csv)"}</strong>
          <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>
            8-column format: name, type, model, registration_no, seating_capacity, color, driver_name, driver_phone
          </div>
        </div>
        <input type="file" accept=".csv,.xlsx,.xls" onChange={handleFileChange} style={{ display: "none" }} />
      </label>

      {parseError && <div className="veh-msg-err" style={{ marginTop: 12 }}>{parseError}</div>}

      {parsed.length > 0 && (
        <div style={{ marginTop: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <span style={{ fontSize: 13, fontWeight: 600 }}>Preview: {parsed.length} Vehicle(s)</span>
            <button type="button" className="veh-btn-primary" onClick={handleUpload} disabled={uploading || !vehicleAdminId}>
              {uploading ? <Loader2 size={15} /> : <Upload size={15} />}
              {uploading ? "Importing..." : "Start Bulk Import"}
            </button>
          </div>

          <div className="veh-preview-wrap">
            <table className="veh-preview-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Type</th>
                  <th>Model</th>
                  <th>Reg No</th>
                  <th>Seats</th>
                  <th>Driver</th>
                </tr>
              </thead>
              <tbody>
                {parsed.map((v, idx) => (
                  <tr key={idx}>
                    <td><strong>{v.name}</strong></td>
                    <td>{v.type}</td>
                    <td>{v.model || "—"}</td>
                    <td>{v.registration_no}</td>
                    <td>{v.seating_capacity}</td>
                    <td>{v.driver_name ? `${v.driver_name} (${v.driver_phone})` : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {events.length > 0 && (
        <div className="veh-sse-log">
          {events.map((ev, i) => (
            <div key={i} className={`veh-sse-item veh-sse-${ev.status}`}>
              {ev.status === "done" && <CheckCircle2 size={15} />}
              {ev.status === "error" && <AlertCircle size={15} />}
              {ev.status === "processing" && <Loader2 size={15} />}
              <span>{ev.message}</span>
            </div>
          ))}
          {done && (
            <div style={{ marginTop: 10 }}>
              <Link to="/dashboard/vehicles" className="veh-btn-primary">View Vehicles →</Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
