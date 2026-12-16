export const BRAND_NAME = "Asian Holidays";
export const WHATSAPP_NUMBER = "919854080052";
export const SUPPORT_PHONES = ["+91 98540 80052", "+91 60016 98268", "+91 84748 78414"];
export const SUPPORT_EMAIL = "asianholidaysexpedition@gmail.com";
export const OFFICE_ADDRESS = "Guwahati, Assam — Northeast India";

export const buildWhatsAppUrl = (message: string): string => {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
};

export interface NortheastPackage {
  id: string;
  title: string;
  state: "Meghalaya" | "Arunachal Pradesh" | "Assam" | "Sikkim" | "Nagaland";
  duration: string;
  route: string;
  startingPrice: string;
  image: string;
  highlights: string[];
}

export const NORTHEAST_STATES = [
  "All",
  "Meghalaya",
  "Arunachal Pradesh",
  "Assam",
  "Sikkim",
  "Nagaland",
] as const;

export const NORTHEAST_PACKAGES: NortheastPackage[] = [
  {
    id: "meghalaya-wonders",
    title: "Meghalaya Cloud & Canyon Escape",
    state: "Meghalaya",
    duration: "5 Days / 4 Nights",
    route: "Guwahati → Shillong → Cherrapunji → Dawki → Mawlynnong",
    startingPrice: "₹14,999",
    image:
      "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=1000&q=80",
    highlights: ["Living Root Bridge", "Dawki Crystal River", "Laitlum Canyon", "Nohkalikai Falls"],
  },
  {
    id: "tawang-sela",
    title: "Tawang & Sela Pass Expedition",
    state: "Arunachal Pradesh",
    duration: "6 Days / 5 Nights",
    route: "Guwahati → Bhalukpong → Dirang → Sela Pass → Tawang",
    startingPrice: "₹21,500",
    image:
      "https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=1000&q=80",
    highlights: ["Tawang Monastery", "Sela Lake (13,700 ft)", "Bum La Pass", "Madhuri Lake"],
  },
  {
    id: "ziro-valley",
    title: "Ziro Valley & Apatani Heritage",
    state: "Arunachal Pradesh",
    duration: "4 Days / 3 Nights",
    route: "Guwahati / Naharlagun → Ziro Plateau → Hapoli",
    startingPrice: "₹16,499",
    image:
      "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1000&q=80",
    highlights: ["Pine Groves", "Apatani Villages", "Kile Pakho Ridge", "Eco Resort Stay"],
  },
  {
    id: "kaziranga-majuli",
    title: "Kaziranga Safari & Majuli Island",
    state: "Assam",
    duration: "4 Days / 3 Nights",
    route: "Guwahati → Kaziranga → Jorhat → Majuli River Island",
    startingPrice: "₹13,999",
    image:
      "https://images.unsplash.com/photo-1516426122078-c23e76319801?auto=format&fit=crop&w=1000&q=80",
    highlights: ["Jeep Safari", "One-Horned Rhino", "Majuli Satras", "Brahmaputra Ferry"],
  },
  {
    id: "sikkim-lachung",
    title: "Sikkim Gangtok & Yumthang Valley",
    state: "Sikkim",
    duration: "5 Days / 4 Nights",
    route: "Bagdogra / NJP → Gangtok → Tsomgo → Lachung → Yumthang",
    startingPrice: "₹18,500",
    image:
      "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1000&q=80",
    highlights: ["Tsomgo Lake", "Nathula Pass", "Valley of Flowers", "MG Marg"],
  },
  {
    id: "nagaland-dzukou",
    title: "Kohima, Khonoma & Dzukou Trek",
    state: "Nagaland",
    duration: "4 Days / 3 Nights",
    route: "Dimapur → Kohima → Khonoma Green Village → Dzukou Valley",
    startingPrice: "₹15,800",
    image:
      "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1000&q=80",
    highlights: ["Dzukou Valley", "Khonoma Village", "Kisama Heritage", "War Cemetery"],
  },
];
