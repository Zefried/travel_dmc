import type { ActivityItem, CityCatalog, CityStopDraft, ProposalDraft, RoomConfigItem, RoomTypeItem, ScheduledActivity } from "./proposalTypes";

export const BUFFER_MINUTES = 30;

export function addDays(dateStr: string, days: number): string {
  if (!dateStr) return "";
  const d = new Date(`${dateStr}T00:00:00`);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function formatDisplayDate(dateStr: string): string {
  if (!dateStr) return "—";
  const d = new Date(`${dateStr}T00:00:00`);
  return d.toLocaleDateString("en-GB", { weekday: "short", day: "2-digit", month: "short", year: "numeric" });
}

export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.slice(0, 5).split(":").map(Number);
  return (Number.isFinite(h) ? h : 0) * 60 + (Number.isFinite(m) ? m : 0);
}

export function minutesToHHMM(mins: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, mins));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function formatAmPm(hhmm: string): string {
  if (!hhmm) return "—";
  const [hRaw, mRaw] = hhmm.slice(0, 5).split(":").map(Number);
  const h = Number.isFinite(hRaw) ? hRaw : 0;
  const m = Number.isFinite(mRaw) ? mRaw : 0;
  const period = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${period}`;
}

export function deriveActivityWindow(act: ActivityItem): { startTime: string; endTime: string } {
  const start = (act.start_time || "09:00").slice(0, 5);
  if (act.end_time) {
    return { startTime: start, endTime: act.end_time.slice(0, 5) };
  }
  const durMins = act.duration_unit === "minutes" ? act.duration : act.duration_unit === "days" ? 480 : act.duration * 60;
  return { startTime: start, endTime: minutesToHHMM(toMinutes(start) + Math.max(30, durMins)) };
}

export function checkActivityTimeConflict(
  candidate: ActivityItem,
  existingOnDay: ScheduledActivity[],
  options: {
    isFirstDay: boolean;
    isLastDay: boolean;
    arrivalTime: string;
    departureTime: string;
    currentDayNumber?: number;
    allDayActivities?: Record<number, ScheduledActivity[]>;
  }
): { conflict: boolean; reason?: string } {
  if (options.allDayActivities) {
    for (const [dayKey, list] of Object.entries(options.allDayActivities)) {
      const dayNum = Number(dayKey);
      if (dayNum !== options.currentDayNumber && list.some((a) => a.activityId === candidate.id)) {
        return { conflict: true, reason: `Already scheduled on Day ${dayNum}` };
      }
    }
  }

  const { startTime, endTime } = deriveActivityWindow(candidate);
  const cStart = toMinutes(startTime);
  const cEnd = toMinutes(endTime);

  if (options.isFirstDay && options.arrivalTime) {
    const arr = toMinutes(options.arrivalTime);
    if (cStart < arr + BUFFER_MINUTES) {
      return {
        conflict: true,
        reason: `Starts before arrival + ${BUFFER_MINUTES}m buffer (${formatAmPm(options.arrivalTime)})`,
      };
    }
  }

  if (options.isLastDay && options.departureTime) {
    const dep = toMinutes(options.departureTime);
    if (cEnd + BUFFER_MINUTES > dep) {
      return {
        conflict: true,
        reason: `Ends too close to departure (${formatAmPm(options.departureTime)})`,
      };
    }
  }

  for (const item of existingOnDay) {
    if (item.activityId === candidate.id) {
      return { conflict: true, reason: "Already added on this day" };
    }
    const eStart = toMinutes(item.startTime);
    const eEnd = toMinutes(item.endTime);
    if (cStart < eEnd + BUFFER_MINUTES && cEnd + BUFFER_MINUTES > eStart) {
      return {
        conflict: true,
        reason: `Overlaps "${item.name}" (${formatAmPm(item.startTime)}–${formatAmPm(item.endTime)} + ${BUFFER_MINUTES}m buffer)`,
      };
    }
  }

  return { conflict: false };
}

export function getRoomRate(room: RoomTypeItem | undefined, useSeason: boolean): number {
  if (!room) return 0;
  const season = Number(room.on_season_rate || 0);
  const base = Number(room.base_price || 0);
  return useSeason && season > 0 ? season : base;
}

export function getMealExtra(meal: RoomConfigItem | undefined, useSeason: boolean): number {
  if (!meal) return 0;
  const season = Number(meal.on_season_price || 0);
  const base = Number(meal.extra_price || 0);
  return useSeason && season > 0 ? season : base;
}

export function calculateProposalPricing(
  draft: ProposalDraft,
  catalogs: Record<number, CityCatalog>
) {
  let hotelTotal = 0;
  let activityTotal = 0;
  let transferTotal = 0;

  const stopBreakdowns = draft.stops.map((stop) => {
    const catalog = catalogs[stop.cityId];
    const hotel = catalog?.hotels.find((h) => h.id === stop.hotelId);
    const room = hotel?.room_types?.find((r) => r.id === stop.roomTypeId);
    const meals = (room?.room_configurations || []).filter((c) => c.type === "meal");
    const meal = meals.find((m) => m.id === stop.mealConfigId);

    const maxOcc = Math.max(1, Number(room?.max_occupancy || room?.max_adults || 2));
    const roomsNeeded = Math.max(1, Math.ceil(draft.adults / maxOcc));
    const nightlyRate = getRoomRate(room, draft.useSeasonRate) + getMealExtra(meal, draft.useSeasonRate);
    const stayCost = nightlyRate * roomsNeeded * Math.max(1, stop.nights);
    hotelTotal += stayCost;

    return { stop, hotel, room, meal, roomsNeeded, stayCost };
  });

  Object.values(draft.dayActivities).forEach((list) => {
    list.forEach((act) => {
      activityTotal += Number(act.basePrice || 0) * Math.max(1, draft.adults);
      transferTotal += Number(act.transferPrice || 0);
    });
  });

  Object.values(draft.dayOverrides).forEach((ov) => {
    transferTotal += Number(ov.transferPrice || 0);
  });

  const totalPrice = hotelTotal + activityTotal + transferTotal;
  const perAdultPrice = draft.adults > 0 ? Math.round(totalPrice / draft.adults) : totalPrice;

  return { hotelTotal, activityTotal, transferTotal, totalPrice, perAdultPrice, stopBreakdowns };
}

export interface GeneratedDay {
  dayNumber: number;
  date: string;
  cityId: number;
  cityName: string;
  hotelName: string;
  isFirstDay: boolean;
  isLastDay: boolean;
  defaultTitle: string;
}

export function generateDayPlan(
  draft: ProposalDraft,
  catalogs: Record<number, CityCatalog>
): GeneratedDay[] {
  const days: GeneratedDay[] = [];
  const totalNights = draft.stops.reduce((acc, s) => acc + Math.max(1, s.nights), 0);
  const totalDays = totalNights + 1;
  if (draft.stops.length === 0) return days;

  let cursorDay = 1;
  draft.stops.forEach((stop, stopIdx) => {
    const hotelName = catalogs[stop.cityId]?.hotels.find((h) => h.id === stop.hotelId)?.name || "Selected Hotel";
    const nights = Math.max(1, stop.nights);
    for (let n = 0; n < nights; n++) {
      const isFirst = cursorDay === 1;
      const defaultTitle = isFirst
        ? `Arrival in ${stop.cityName} & Hotel Check-in`
        : n === 0 && stopIdx > 0
        ? `Transfer to ${stop.cityName} & Check-in`
        : `${stop.cityName} — Day at Leisure & Sightseeing`;
      days.push({
        dayNumber: cursorDay,
        date: addDays(draft.startDate, cursorDay - 1),
        cityId: stop.cityId,
        cityName: stop.cityName,
        hotelName,
        isFirstDay: isFirst,
        isLastDay: false,
        defaultTitle,
      });
      cursorDay++;
    }
  });

  const lastStop = draft.stops[draft.stops.length - 1];
  const lastHotel = catalogs[lastStop.cityId]?.hotels.find((h) => h.id === lastStop.hotelId)?.name || "Hotel";
  days.push({
    dayNumber: totalDays,
    date: addDays(draft.startDate, totalDays - 1),
    cityId: lastStop.cityId,
    cityName: lastStop.cityName,
    hotelName: lastHotel,
    isFirstDay: false,
    isLastDay: true,
    defaultTitle: `Departure from ${lastStop.cityName}`,
  });

  return days;
}

export function getStatusPillClass(status: string): string {
  const s = (status || "").toLowerCase();
  if (s === "confirmed" || s === "paid") return "prop-pill prop-pill-green";
  if (s === "pending" || s === "partially_paid") return "prop-pill prop-pill-orange";
  if (s === "cancelled" || s === "payment_failed" || s === "failed") return "prop-pill prop-pill-red";
  return "prop-pill prop-pill-indigo";
}
