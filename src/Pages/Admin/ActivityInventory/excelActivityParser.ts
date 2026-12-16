import * as XLSX from "xlsx";

export interface ParsedTransferInput {
  name: string;
  transfer_type: "shared" | "private";
  transfer_duration: number | null;
  transfer_duration_unit: "minutes" | "hours";
  transfer_price: number;
  pickup_type: "hotel_pickup" | "meeting_point" | "airport";
  pickup_description: string;
}

export interface ParsedActivityInput {
  name: string;
  category: string;
  description: string;
  duration: number;
  duration_unit: "minutes" | "hours" | "days";
  start_time: string;
  end_time: string;
  base_price: number;
  transfers: ParsedTransferInput[];
}

function normalizeTime(val: unknown): string {
  if (val === null || val === undefined || val === "") return "";
  if (typeof val === "number") {
    const totalMinutes = Math.round(val * 24 * 60);
    const h = Math.floor(totalMinutes / 60) % 24;
    const m = totalMinutes % 60;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  }
  const str = String(val).trim();
  const match = str.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (match) {
    return `${match[1].padStart(2, "0")}:${match[2]}`;
  }
  return str;
}

function normalizeDurationUnit(val: unknown): "minutes" | "hours" | "days" {
  const s = String(val ?? "hours").trim().toLowerCase();
  if (s === "minutes" || s === "minute" || s === "min") return "minutes";
  if (s === "days" || s === "day") return "days";
  return "hours";
}

function normalizeTransferDurationUnit(val: unknown): "minutes" | "hours" {
  const s = String(val ?? "minutes").trim().toLowerCase();
  if (s === "hours" || s === "hour" || s === "hr") return "hours";
  return "minutes";
}

function normalizeTransferType(val: unknown): "shared" | "private" {
  const s = String(val ?? "shared").trim().toLowerCase();
  return s === "private" ? "private" : "shared";
}

function normalizePickupType(val: unknown): "hotel_pickup" | "meeting_point" | "airport" {
  const s = String(val ?? "hotel_pickup").trim().toLowerCase();
  if (s === "meeting_point" || s === "meeting point") return "meeting_point";
  if (s === "airport") return "airport";
  return "hotel_pickup";
}

export async function parseActivitySpreadsheet(file: File): Promise<ParsedActivityInput[]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array" });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    throw new Error("The uploaded file has no sheets.");
  }

  const sheet = workbook.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: "" });
  if (rows.length === 0) {
    throw new Error("The uploaded sheet is empty.");
  }

  const firstCell = String(rows[0]?.[0] ?? "").trim().toLowerCase();
  const startIndex = firstCell === "activity_name" || firstCell === "name" ? 1 : 0;

  const grouped = new Map<string, ParsedActivityInput>();

  for (let i = startIndex; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.every((cell) => String(cell ?? "").trim() === "")) continue;

    const activityName = String(row[0] ?? "").trim();
    if (!activityName) continue;

    const key = activityName.toLowerCase();
    let activity = grouped.get(key);

    if (!activity) {
      activity = {
        name: activityName,
        category: String(row[1] ?? "Sightseeing").trim() || "Sightseeing",
        description: String(row[2] ?? "").trim(),
        duration: Math.max(1, Number(row[3]) || 1),
        duration_unit: normalizeDurationUnit(row[4]),
        start_time: normalizeTime(row[5]),
        end_time: normalizeTime(row[6]),
        base_price: Math.max(0, Number(row[7]) || 0),
        transfers: [],
      };
      grouped.set(key, activity);
    }

    const transferName = String(row[8] ?? "").trim();
    if (transferName) {
      const rawTransferDur = Number(row[10]);
      activity.transfers.push({
        name: transferName,
        transfer_type: normalizeTransferType(row[9]),
        transfer_duration: Number.isFinite(rawTransferDur) && rawTransferDur > 0 ? rawTransferDur : null,
        transfer_duration_unit: normalizeTransferDurationUnit(row[11]),
        transfer_price: Math.max(0, Number(row[12]) || 0),
        pickup_type: normalizePickupType(row[13]),
        pickup_description: String(row[14] ?? "").trim(),
      });
    }
  }

  const result = Array.from(grouped.values());
  if (result.length === 0) {
    throw new Error("No valid activity rows found in the uploaded file.");
  }
  return result;
}
