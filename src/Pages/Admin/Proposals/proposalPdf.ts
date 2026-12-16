import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type { ProposalDraft } from "./proposalTypes";
import { addDays, formatAmPm, formatDisplayDate } from "./proposalUtils";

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

export function downloadBookingBillPdf(params: {
  bookingReference: string;
  proposalReference: string;
  title: string;
  paymentMode: string;
  netAmount: number;
  markupAmount: number;
  paidAmount: number;
  remainingAmount: number;
  status: string;
  travelers: { title: string; first_name: string; last_name: string }[];
  contact: { email: string; phone: string; city: string };
}): void {
  const doc = new jsPDF();
  doc.setFontSize(18);
  doc.text("Asian Holidays — Booking Receipt", 14, 18);
  doc.setFontSize(11);
  doc.setTextColor(80);
  doc.text(`Booking Ref: ${params.bookingReference}  |  Proposal: ${params.proposalReference}`, 14, 26);
  doc.text(`Trip: ${params.title}  |  Status: ${params.status.toUpperCase()}`, 14, 32);

  autoTable(doc, {
    startY: 40,
    head: [["Description", "Amount (INR)"]],
    body: [
      ["Payment Mode", `Pay ${params.paymentMode.toUpperCase()}`],
      ["Net Price", `INR ${params.netAmount.toLocaleString()}`],
      ["Partner Markup", `INR ${params.markupAmount.toLocaleString()}`],
      ["Paid Now", `INR ${params.paidAmount.toLocaleString()}`],
      ["Remaining Balance (Follow-up)", `INR ${params.remainingAmount.toLocaleString()}`],
    ],
    styles: { fontSize: 10 },
    headStyles: { fillColor: [15, 23, 42] },
  });

  const y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 85) + 10;
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text(`Travelers: ${params.travelers.map((t) => `${t.title} ${t.first_name} ${t.last_name}`).join(", ")}`, 14, y);
  doc.text(`Contact: ${params.contact.email} | ${params.contact.phone} | ${params.contact.city}`, 14, y + 6);

  doc.save(`${params.bookingReference}_Bill.pdf`);
}
