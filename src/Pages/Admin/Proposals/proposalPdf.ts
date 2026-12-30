import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type { ProposalDraft } from "./proposalTypes";
import { addDays, formatAmPm, formatDisplayDate } from "./proposalUtils";
import asianLogo from "../../../assets/invoice/asian-logo.png";
import asianStamp from "../../../assets/invoice/asian-stamp.jpg";
import asianSignature from "../../../assets/invoice/asian-signature.jpg";

export const SERVICE_SAC_CODES = {
  car: "9966",
  room: "996311",
  tour_package: "998555",
  full_service: "998596",
} as const;

export function getSacCodeForProposal(opts: {
  hasHotels?: boolean;
  hasActivities?: boolean;
  hasTransfers?: boolean;
}): string {
  const { hasHotels, hasActivities, hasTransfers } = opts;
  if (hasHotels && hasActivities && hasTransfers) return SERVICE_SAC_CODES.full_service;
  if (hasHotels && (hasActivities || hasTransfers)) return SERVICE_SAC_CODES.tour_package;
  if (hasHotels) return SERVICE_SAC_CODES.room;
  if (hasTransfers) return SERVICE_SAC_CODES.car;
  return SERVICE_SAC_CODES.full_service;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export interface PdfProposalInput {
  reference_code: string;
  title: string;
  customer_name?: string | null;
  customer_type?: string | null;
  start_date: string;
  end_date: string;
  adults: number;
  children: number;
  total_nights: number;
  net_price: string | number;
  gross_price: string | number;
  total_price: string | number;
  per_adult_price: string | number;
  status: string;
  payload: ProposalDraft;
}

export function downloadProposalPdf(proposal: PdfProposalInput): void {
  const doc = new jsPDF();
  const draft = proposal.payload || ({ stops: [], dayActivities: {}, dayOverrides: {} } as ProposalDraft);
  const stops = draft.stops || [];
  const totalDays = (proposal.total_nights || 1) + 1;

  doc.setFontSize(18);
  doc.text("Asian Holidays — Trip Proposal", 14, 18);
  doc.setFontSize(11);
  doc.setTextColor(80);
  doc.text(`Ref: ${proposal.reference_code}  |  Status: ${proposal.status.toUpperCase()}`, 14, 25);
  doc.text(
    `${proposal.title} • ${formatDisplayDate(proposal.start_date.slice(0, 10))} (${proposal.total_nights}N/${totalDays}D) • ${proposal.adults} Adult(s)${proposal.children > 0 ? `, ${proposal.children} Child` : ""}`,
    14,
    31
  );
  if (proposal.customer_name) {
    doc.text(`Customer: ${proposal.customer_name} (${proposal.customer_type || "Standard"})`, 14, 37);
  }

  let y = proposal.customer_name ? 44 : 38;

  if (stops.length > 0) {
    autoTable(doc, {
      startY: y,
      head: [["City", "Hotel", "Room Type", "Meal Plan", "Nights"]],
      body: stops.map((s) => [
        s.cityName,
        s.hotelName ? `${s.hotelName}${s.starRating ? ` (${s.starRating}★)` : ""}` : "Selected Hotel",
        s.roomName || "Standard Room",
        s.mealName || "Room Only (EP)",
        `${s.nights}N`,
      ]),
      styles: { fontSize: 9 },
      headStyles: { fillColor: [15, 23, 42] },
    });
    y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y) + 8;
  }

  const dayRows: string[][] = [];
  for (let d = 1; d <= totalDays; d++) {
    const acts = draft.dayActivities?.[d] || [];
    const ov = draft.dayOverrides?.[d];
    const dateStr = formatDisplayDate(addDays(proposal.start_date.slice(0, 10), d - 1));
    const title = ov?.title || (d === 1 ? "Arrival & Hotel Check-in" : d === totalDays ? "Departure" : "Sightseeing & Leisure");
    const actSummary =
      acts.length > 0
        ? acts.map((a) => `${a.name} (${formatAmPm(a.startTime)}–${formatAmPm(a.endTime)})`).join("\n")
        : ov?.transferLabel || "At leisure";
    dayRows.push([`Day ${d}`, dateStr, title, actSummary]);
  }

  autoTable(doc, {
    startY: y,
    head: [["Day", "Date", "Plan", "Activities / Transfers"]],
    body: dayRows,
    styles: { fontSize: 9 },
    headStyles: { fillColor: [15, 23, 42] },
  });

  y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y) + 10;
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text(`Total Gross Price: INR ${Number(proposal.gross_price || proposal.total_price).toLocaleString()}`, 14, y);
  doc.setFontSize(10);
  doc.text(`Price Per Adult: INR ${Number(proposal.per_adult_price).toLocaleString()}`, 14, y + 6);

  doc.save(`${proposal.reference_code}_Proposal.pdf`);
}

function formatINR(num: number): string {
  return num.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function numberToIndianWords(amount: number): string {
  const n = Math.round(Math.max(0, amount));
  if (n === 0) return "Zero Only";

  const ones = [
    "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
    "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen",
    "Seventeen", "Eighteen", "Nineteen",
  ];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

  const twoDigits = (x: number): string =>
    x < 20 ? ones[x] : `${tens[Math.floor(x / 10)]}${x % 10 ? " " + ones[x % 10] : ""}`;

  const threeDigits = (x: number): string => {
    const h = Math.floor(x / 100);
    const r = x % 100;
    return `${h ? ones[h] + " Hundred" + (r ? " " : "") : ""}${r ? twoDigits(r) : ""}`;
  };

  let rem = n;
  const parts: string[] = [];
  const crore = Math.floor(rem / 10000000);
  rem %= 10000000;
  if (crore) parts.push(`${threeDigits(crore)} Crore`);

  const lakh = Math.floor(rem / 100000);
  rem %= 100000;
  if (lakh) parts.push(`${twoDigits(lakh)} Lakh${lakh > 1 ? "s" : ""}`);

  const thousand = Math.floor(rem / 1000);
  rem %= 1000;
  if (thousand) parts.push(`${twoDigits(thousand)} Thousand`);

  if (rem) parts.push(threeDigits(rem));

  return `${parts.join(" ")} Only`;
}

export function getGstRateByStars(stops?: { starRating?: number | string | null }[] | null, fallbackMaxStars?: number): number {
  const maxStars = stops && stops.length > 0
    ? Math.max(...stops.map((s) => Number(s?.starRating) || 0))
    : Number(fallbackMaxStars) || 0;
  return maxStars > 3 ? 18 : 5;
}

export async function downloadBookingBillPdf(params: {
  bookingReference: string;
  proposalReference: string;
  title: string;
  paymentMode: string;
  netAmount: number;
  markupAmount: number;
  paidAmount: number;
  remainingAmount: number;
  status: string;
  maxStarRating?: number;
  hsnCode?: string;
  travelers: { title: string; first_name: string; last_name: string }[];
  contact: { email: string; phone: string; city: string };
}): Promise<void> {
  const [logoImg, stampImg, sigImg] = await Promise.all([
    loadImage(asianLogo),
    loadImage(asianStamp),
    loadImage(asianSignature),
  ]);
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth(); // 210
  const left = 12;
  const right = pageW - 12;
  const contentW = right - left; // 186

  const now = new Date();
  const dated = `${String(now.getDate()).padStart(2, "0")}-${String(now.getMonth() + 1).padStart(2, "0")}-${now.getFullYear()}`;
  const isGross = params.paymentMode.toLowerCase() === "gross";
  const subtotal = isGross ? params.netAmount + params.markupAmount : params.netAmount;
  const gstRate = (params.maxStarRating ?? 0) > 3 ? 18 : 5;
  const gstAmount = Math.round(((subtotal * gstRate) / 100) * 100) / 100;
  const netTotal = Math.round((subtotal + gstAmount) * 100) / 100;
  const balanceDue = Math.max(0, Math.round((netTotal - params.paidAmount) * 100) / 100);
  const hsnCode = params.hsnCode || SERVICE_SAC_CODES.full_service;
  const paxCount = Math.max(1, params.travelers.length);
  const perPaxNet = params.netAmount / paxCount;

  const leadTraveler = params.travelers[0]
    ? `${params.travelers[0].title} ${params.travelers[0].first_name} ${params.travelers[0].last_name}`.trim()
    : "Valued Guest";

  // Top Header
  doc.setTextColor(15, 23, 42);
  if (logoImg) {
    try {
      doc.addImage(logoImg, "PNG", left, 10, 28, 13.5);
    } catch {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(14);
      doc.text("Asian", left, 18);
      doc.setFontSize(6.5);
      doc.setFont("helvetica", "normal");
      doc.text("HOLIDAYS & EXPEDITIONS", left, 21.5);
    }
  } else {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.text("Asian", left, 18);
    doc.setFontSize(6.5);
    doc.setFont("helvetica", "normal");
    doc.text("HOLIDAYS & EXPEDITIONS", left, 21.5);
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("TAX INVOICE", pageW / 2, 19, { align: "center" });

  // Outer header grid
  const y0 = 26;
  const col1W = 68;
  const col2W = 54;
  const col3W = contentW - col1W - col2W; // 64
  const x2 = left + col1W;
  const x3 = x2 + col2W;

  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.35);

  // Row 1: Company / Invoice No / Dated (18mm height)
  const r1H = 18;
  doc.rect(left, y0, col1W, r1H);
  doc.rect(x2, y0, col2W, 9);
  doc.rect(x3, y0, col3W, 9);
  doc.rect(x2, y0 + 9, col2W, 9);
  doc.rect(x3, y0 + 9, col3W, 9);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text("M/S. ASIAN HOLIDAYS & EXPEDITIONS", left + 2, y0 + 4.5);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.text("CHRISTIAN BASTI, GS ROAD,", left + 2, y0 + 9);
  doc.text("GUWAHATI-5. Ph-9678010653", left + 2, y0 + 13.5);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.8);
  doc.text(`Invoice No. - ${params.bookingReference}`, x2 + 2, y0 + 5.5);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.text("Dated", x3 + col3W / 2, y0 + 3.5, { align: "center" });
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.text(dated, x3 + col3W / 2, y0 + 7.5, { align: "center" });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.8);
  doc.text(`HSN/SAC code - ${hsnCode}`, x2 + 2, y0 + 14.5);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.text("Mode/Terms of Payment", x3 + 2, y0 + 12.2);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.8);
  doc.text(`Razorpay / Pay ${params.paymentMode.toUpperCase()}`, x3 + 2, y0 + 16.5);

  // Row 2: Purchaser / GST & PAN / Other Reference(s) (20mm height)
  const y1 = y0 + r1H;
  const r2H = 20;
  doc.rect(left, y1, col1W, r2H);
  doc.rect(x2, y1, col2W, 10);
  doc.rect(x3, y1, col3W, 10);
  doc.rect(x2, y1 + 10, col2W, 10);
  doc.rect(x3, y1 + 10, col3W, 10);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.2);
  doc.text("Purchaser", left + 2, y1 + 4);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.2);
  doc.text(leadTraveler, left + 2, y1 + 8.5);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.text(params.contact.city || "—", left + 2, y1 + 13);
  doc.text(`${params.contact.phone || ""} ${params.contact.email ? "| " + params.contact.email : ""}`.trim(), left + 2, y1 + 17);

  doc.setFontSize(7.2);
  doc.text("Buyers GST No", x2 + 2, y1 + 4);
  doc.text("Buyer's PAN No.", x2 + 2, y1 + 14);

  doc.text("Other Reference(s)", x3 + 2, y1 + 4);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.8);
  doc.text(params.title, x3 + 2, y1 + 8.2);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.2);
  doc.text(`Proposal: ${params.proposalReference}`, x3 + 2, y1 + 16);

  // Items Table
  const tableRows: (string | number)[][] = [
    [`1`, `Towards Tour package - ${params.title}`, formatINR(perPaxNet), paxCount, formatINR(params.netAmount)],
    ["", "Accommodation", "", "", ""],
    ["", "Sightseeing and Transfers", "", "", ""],
    ["", `Travelers: ${params.travelers.map((t) => `${t.title} ${t.first_name} ${t.last_name}`).join(", ")}`, "", "", ""],
  ];

  if (isGross && params.markupAmount > 0) {
    tableRows.push(["2", "Partner Margin / Markup", formatINR(params.markupAmount), 1, formatINR(params.markupAmount)]);
  }

  // Spacer rows to mirror the clean full-page invoice table
  const spacerCount = Math.max(4, 11 - tableRows.length);
  for (let i = 0; i < spacerCount; i++) {
    tableRows.push(["", "", "", "", ""]);
  }

  // Totals rows
  tableRows.push(["", "", "", "", formatINR(subtotal)]);
  tableRows.push(["", `GST ${gstRate}%`, "", "", formatINR(gstAmount)]);
  tableRows.push(["", "Net Total", "", "", formatINR(netTotal)]);
  tableRows.push(["", "Paid in Advance", "", "", params.paidAmount > 0 ? formatINR(params.paidAmount) : "-"]);
  tableRows.push(["", "Net Total Balance", "", "", formatINR(balanceDue)]);

  autoTable(doc, {
    startY: y1 + r2H + 4,
    margin: { left, right: 12 },
    head: [["Sl/ No", "Description of Services", "Rate", "QNTY", "Amount"]],
    body: tableRows,
    theme: "grid",
    styles: {
      fontSize: 8,
      cellPadding: 2.2,
      lineColor: [0, 0, 0],
      lineWidth: 0.25,
      textColor: [0, 0, 0],
    },
    headStyles: {
      fillColor: [255, 255, 255],
      textColor: [0, 0, 0],
      fontStyle: "bold",
      halign: "center",
      lineColor: [0, 0, 0],
      lineWidth: 0.35,
    },
    columnStyles: {
      0: { cellWidth: 14, halign: "center" },
      1: { cellWidth: 96 },
      2: { cellWidth: 26, halign: "right" },
      3: { cellWidth: 18, halign: "center" },
      4: { cellWidth: 32, halign: "right" },
    },
    didParseCell: (data) => {
      if (data.section === "body" && data.row.index >= tableRows.length - 5) {
        if (data.column.index === 1) {
          data.cell.styles.halign = "right";
          data.cell.styles.fontStyle = "bold";
        }
        if (data.row.index === tableRows.length - 1 || data.row.index === tableRows.length - 3) {
          data.cell.styles.fontStyle = "bold";
        }
      }
      if (data.section === "body" && data.row.index === 0 && data.column.index === 1) {
        data.cell.styles.fontStyle = "bold";
      }
    },
  });

  // Footer Grid
  const fy = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 190) + 2;
  const fLeftW = col1W; // 68
  const fRightW = contentW - fLeftW; // 118

  // Left: Words + Company GST/PAN + Bank details
  doc.rect(left, fy, fLeftW, 8);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.text("Amount Chargeable (in words)", left + 2, fy + 3);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7);
  const words = doc.splitTextToSize(numberToIndianWords(netTotal), fLeftW - 4);
  doc.text(words, left + 2, fy + 6.5);

  doc.rect(left, fy + 8, fLeftW, 6);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.2);
  doc.text("Company's GST No:", left + 2, fy + 12);
  doc.setFont("helvetica", "bold");
  doc.text("18ABMFA2468B1ZJ", left + 30, fy + 12);

  doc.rect(left, fy + 14, fLeftW, 6);
  doc.setFont("helvetica", "normal");
  doc.text("Company's PAN No.", left + 2, fy + 18);
  doc.setFont("helvetica", "bold");
  doc.text("ABMFA2468B", left + 30, fy + 18);

  doc.rect(left, fy + 20, fLeftW, 20);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.2);
  const bankLines = doc.splitTextToSize(
    "Bank details:- ASIAN HOLIDAY & EXPEDITION . Account no - 245505000165, ICICI BANK , IFSC - ICIC0002455. Branch Christian Basty. GS Road, Guwahati.",
    fLeftW - 4
  );
  doc.text(bankLines, left + 2, fy + 24.5);

  // Right: Signatory Box
  doc.rect(left + fLeftW, fy, fRightW, 40);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.8);
  doc.text("for M/S. ASIAN HOLIDAYS & EXPEDITIONS", right - 2, fy + 5, { align: "right" });

  // Round stamp image (fallback to drawn circle)
  if (stampImg) {
    try {
      doc.addImage(stampImg, "JPEG", left + fLeftW + 18, fy + 10, 24, 24);
    } catch {
      doc.setDrawColor(90, 90, 90);
      doc.setLineWidth(0.3);
      doc.circle(left + fLeftW + 30, fy + 22, 10);
      doc.setFontSize(5.5);
      doc.setTextColor(70, 70, 70);
      doc.text("ASIAN HOLIDAYS", left + fLeftW + 30, fy + 21, { align: "center" });
      doc.text("GUWAHATI", left + fLeftW + 30, fy + 24, { align: "center" });
    }
  } else {
    doc.setDrawColor(90, 90, 90);
    doc.setLineWidth(0.3);
    doc.circle(left + fLeftW + 30, fy + 22, 10);
    doc.setFontSize(5.5);
    doc.setTextColor(70, 70, 70);
    doc.text("ASIAN HOLIDAYS", left + fLeftW + 30, fy + 21, { align: "center" });
    doc.text("GUWAHATI", left + fLeftW + 30, fy + 24, { align: "center" });
  }

  // Authorised signature image
  if (sigImg) {
    try {
      doc.addImage(sigImg, "JPEG", right - 44, fy + 15, 32, 14);
    } catch {
      // ignore fallback
    }
  }

  doc.setTextColor(0, 0, 0);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.2);
  doc.text("Authorised Signatory", right - 12, fy + 34, { align: "right" });

  doc.save(`${params.bookingReference}_Tax_Invoice.pdf`);
}
