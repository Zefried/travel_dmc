import * as XLSX from "xlsx";

export interface ParsedVehicleInput {
  name: string;
  type: string;
  model: string;
  registration_no: string;
  seating_capacity: number;
  color: string;
  driver_name: string;
  driver_phone: string;
}

export async function parseVehicleSpreadsheet(file: File): Promise<ParsedVehicleInput[]> {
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
  const startIndex = firstCell === "name" || firstCell === "vehicle_name" ? 1 : 0;

  const vehicles: ParsedVehicleInput[] = [];

  for (let i = startIndex; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.every((cell) => String(cell ?? "").trim() === "")) continue;

    const name = String(row[0] ?? "").trim();
    const regNo = String(row[3] ?? "").trim();
    if (!name || !regNo) continue;

    vehicles.push({
      name,
      type: String(row[1] ?? "SUV").trim() || "SUV",
      model: String(row[2] ?? "").trim(),
      registration_no: regNo,
      seating_capacity: Math.max(1, Number(row[4]) || 4),
      color: String(row[5] ?? "").trim(),
      driver_name: String(row[6] ?? "").trim(),
      driver_phone: String(row[7] ?? "").trim(),
    });
  }

  if (vehicles.length === 0) {
    throw new Error("No valid vehicle rows found (name and registration_no are required).");
  }

  return vehicles;
}
