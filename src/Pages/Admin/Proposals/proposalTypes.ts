export interface PublicCityOption {
  id: number;
  state_id: number;
  name: string;
  state?: { id: number; name: string };
}

export interface CatalogImage {
  id: number;
  url?: string;
  path?: string;
  is_primary?: boolean;
}

export interface RoomConfigItem {
  id: number;
  type: string;
  name: string;
  meal_code?: string | null;
  extra_price: number | string;
  on_season_price?: number | string | null;
}

export interface RoomTypeItem {
  id: number;
  name: string;
  type: string;
  max_adults: number;
  max_children: number;
  max_occupancy: number;
  base_price: number | string;
  on_season_rate?: number | string | null;
  room_configurations?: RoomConfigItem[];
}

export interface HotelItem {
  id: number;
  name: string;
  star_rating?: number | null;
  address?: string | null;
  images?: CatalogImage[];
  room_types?: RoomTypeItem[];
}

export interface ActivityTransferItem {
  id: number;
  name: string;
  transfer_type: string;
  transfer_duration: number | null;
  transfer_duration_unit: string | null;
  transfer_price: number | string;
  pickup_type: string | null;
}

export interface ActivityItem {
  id: number;
  city_id: number;
  name: string;
  category: string | null;
  description: string | null;
  duration: number;
  duration_unit: string;
  start_time: string;
  end_time: string | null;
  base_price: number | string;
  activity_transfers?: ActivityTransferItem[];
}

export interface CityCatalog {
  city: PublicCityOption;
  hotels: HotelItem[];
  activities: ActivityItem[];
}

export interface CityStopDraft {
  uid: string;
  cityId: number;
  cityName: string;
  nights: number;
  hotelId: number | null;
  roomTypeId: number | null;
  mealConfigId: number | null;
  hotelName?: string;
  starRating?: number | null;
  hotelAddress?: string | null;
  roomName?: string;
  mealName?: string;
}

export interface ScheduledActivity {
  uid: string;
  activityId: number;
  name: string;
  startTime: string; // HH:MM
  endTime: string;   // HH:MM
  basePrice: number;
  transferId: number | null;
  transferName: string | null;
  transferPrice: number;
}

export interface DayPlanCustom {
  title?: string;
  notes?: string;
  transferPrice?: number;
  transferLabel?: string;
}

export interface ProposalDraft {
  title: string;
  startDate: string;
  adults: number;
  children: number;
  arrivalTime: string;   // HH:MM (Day 1)
  departureTime: string; // HH:MM (Last Day)
  useSeasonRate: boolean;
  stops: CityStopDraft[];
  dayActivities: Record<number, ScheduledActivity[]>;
  dayOverrides: Record<number, DayPlanCustom>;
}
