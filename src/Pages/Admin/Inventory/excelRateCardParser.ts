import * as XLSX from "xlsx";

export interface ParsedConfig {
  type: "meal" | "bed";
  name: string;
  meal_code?: string;
  extra_price: number;
  on_season_price: number;
}

export interface ParsedRoomType {
  name: string;
  type: string;
  max_adults: number;
  max_children: number;
  base_price: number;
  on_season_rate: number;
  description: string;
  configurations: ParsedConfig[];
}

export interface ParsedHotel {
  name: string;
  type: string;
  star_rating: number | null;
  address: string;
  email: string;
  phone: string;
  room_types: ParsedRoomType[];
}

const cleanStr = (v: unknown): string => (v === null || v === undefined ? "" : String(v).trim());

const toNum = (v: unknown): number => {
  const n = Number(cleanStr(v).replace(/[^0-9.-]/g, ""));
  return Number.isFinite(n) ? n : 0;
};

/**
 * Parses the Guwahati-style hotel rate-card Excel sheet into structured hotel payloads.
 * Column layout (0-indexed):
 * 1: Address, 2: Email, 3: Phone, 4: Hotel Name / "Extras", 5: Star Rating,
 * 6: Room Type / Extra Name, 9: Amenities, 10: Max Adults, 11: Max Child,
 * 12: Off-Season CP, 13: Off-Season MAP, 14: On-Season CP, 15: On-Season MAP
 */
export const parseRateCardExcel = async (file: File): Promise<ParsedHotel[]> => {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array" });
  const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
  if (!firstSheet) return [];

  const rows = XLSX.utils.sheet_to_json<unknown[]>(firstSheet, { header: 1, defval: "" });
  const hotels: ParsedHotel[] = [];
  let currentHotel: ParsedHotel | null = null;
  let currentExtras: ParsedConfig[] = [];
  let inExtras = false;

  const flushExtrasToCurrentHotel = () => {
    if (!currentHotel || currentExtras.length === 0) return;
    for (const rt of currentHotel.room_types) {
      rt.configurations.push(...currentExtras);
    }
    currentExtras = [];
  };

  for (let i = 3; i < rows.length; i++) {
    const row = rows[i] || [];
    const address = cleanStr(row[1]);
    const email = cleanStr(row[2]);
    const phone = cleanStr(row[3]);
    const nameCol = cleanStr(row[4]);
    const starCol = cleanStr(row[5]);
    const roomCol = cleanStr(row[6]);
    const amenities = cleanStr(row[9]);
    const maxAdults = toNum(row[10]) || 2;
    const maxChild = toNum(row[11]) || 2;

    const offCp = toNum(row[12]);
    const offMap = toNum(row[13]);
    const onCp = toNum(row[14]) || offCp;
    const onMap = toNum(row[15]) || offMap;

    // Skip completely empty or stray template rows without hotel/room names
    if (!nameCol && !roomCol) continue;

    // Start of "Extras" block for current hotel
    if (nameCol.toLowerCase() === "extras") {
      inExtras = true;
    } else if (nameCol) {
      // New hotel starts
      flushExtrasToCurrentHotel();
      inExtras = false;

      currentHotel = {
        name: nameCol,
        type: "hotel",
        star_rating: toNum(starCol) >= 1 && toNum(starCol) <= 5 ? toNum(starCol) : null,
        address,
        email: email.toUpperCase() === "NIL" ? "" : email,
        phone,
        room_types: [],
      };
      hotels.push(currentHotel);
    }

    if (!currentHotel || !roomCol) continue;

    if (inExtras) {
      const offPrice = offCp > 1 ? offCp : offMap;
      const onPrice = onCp > 1 ? onCp : onMap;
      currentExtras.push({
        type: "bed",
        name: roomCol,
        extra_price: offPrice,
        on_season_price: onPrice || offPrice,
      });
    } else {
      const mapUpgrade = offMap > offCp ? offMap - offCp : 0;
      const onMapUpgrade = onMap > onCp ? onMap - onCp : mapUpgrade;

      currentHotel.room_types.push({
        name: roomCol,
        type: roomCol.replace(/\(.*?\)/g, "").trim() || roomCol,
        max_adults: maxAdults,
        max_children: maxChild,
        base_price: offCp,
        on_season_rate: onCp || offCp,
        description: amenities,
        configurations: [
          {
            type: "meal",
            name: "Continental Plan (CP)",
            meal_code: "CP",
            extra_price: 0,
            on_season_price: 0,
          },
          {
            type: "meal",
            name: "Modified American Plan (MAP)",
            meal_code: "MAP",
            extra_price: mapUpgrade,
            on_season_price: onMapUpgrade,
          },
        ],
      });
    }
  }

  flushExtrasToCurrentHotel();
  return hotels.filter((h) => h.room_types.length > 0);
};
