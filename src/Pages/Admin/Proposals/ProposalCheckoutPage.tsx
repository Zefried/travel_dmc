import { useContext, useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { CheckCircle2, Printer, ShieldCheck } from "lucide-react";
import { toast } from "react-hot-toast";
import api from "../../../api/axios";
import { AuthContext } from "../../../Context/AuthContext";
import { downloadBookingBillPdf, getSacCodeForProposal } from "./proposalPdf";
import "./ProposalBuilder.css";

interface RazorpaySuccessResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

interface TravelerForm {
  title: string;
  first_name: string;
  last_name: string;
  bed_preference: string;
}

interface PaymentSettings {
  partial_payment_enabled: boolean;
  partial_payment_percent: string | number;
}

interface BookingReceipt {
  id: number;
  booking_reference: string;
  payment_mode: "net" | "gross";
  payment_plan: "full" | "partial";
  net_amount: string | number;
  markup_amount: string | number;
  gross_amount: string | number;
  paid_amount: string | number;
  remaining_amount: string | number;
  status: string;
}

interface ProposalSummary {
  id: number;
  reference_code: string;
  title: string;
  start_date: string;
  end_date: string;
  adults: number;
  children: number;
  total_nights: number;
  net_price: string | number;
  gross_price: string | number;
  total_price: string | number;
  per_adult_price: string | number;
  status?: string;
  payload?: {
    stops?: { hotelId?: number | null; starRating?: number | string | null }[];
    dayActivities?: Record<number, unknown[]>;
    dayOverrides?: Record<number, { transferLabel?: string | null }>;
  };
  bookings?: (BookingReceipt & {
    travelers?: TravelerForm[];
    contact_info?: { email?: string; phone?: string; city?: string };
  })[];
}

const ProposalCheckoutPage = () => {
  const { id } = useParams();
  const auth = useContext(AuthContext);
  const isCustomer = auth?.user?.role === "user";
  const [proposal, setProposal] = useState<ProposalSummary | null>(null);
  const [settings, setSettings] = useState<PaymentSettings>({ partial_payment_enabled: true, partial_payment_percent: 30 });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<BookingReceipt | null>(null);

  const [travelers, setTravelers] = useState<TravelerForm[]>([]);
  const [occasion, setOccasion] = useState("None");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [clientProfile, setClientProfile] = useState("");
  const [agentRef, setAgentRef] = useState("");
  const [paymentMode, setPaymentMode] = useState<"net" | "gross">("net");
  const [paymentPlan, setPaymentPlan] = useState<"full" | "partial">("full");
  const [acceptedTerms, setAcceptedTerms] = useState(true);

  useEffect(() => {
    api.get(`/proposals/${id}`).then((res) => {
      const p = res.data?.data as ProposalSummary;
      setProposal(p);
      if (res.data?.payment_settings) setSettings(res.data.payment_settings);
      const existing = p.bookings?.find((b) => b.status === "confirmed" || b.status === "partially_paid");
      if (p.status === "confirmed" && existing) {
        setReceipt(existing);
        setTravelers(existing.travelers || []);
        setEmail(existing.contact_info?.email || "");
        setPhone(existing.contact_info?.phone || "");
        setCity(existing.contact_info?.city || "");
        return;
      }
      const count = Math.max(1, p.adults || 2);
      setTravelers(
        Array.from({ length: count }, (_, i) => ({
          title: i === 0 ? "Mr" : "Mrs",
          first_name: "",
          last_name: "",
          bed_preference: i === 0 ? "Double Bed" : "",
        }))
      );
    }).catch(() => toast.error("Failed to load proposal.")).finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="prop-container"><div className="prop-empty">Loading checkout...</div></div>;
  if (!proposal) return <div className="prop-container"><div className="prop-empty">Proposal not found.</div></div>;

  const net = Number(proposal.net_price || proposal.total_price || 0);
  const gross = isCustomer ? net : Number(proposal.gross_price || net);
  const markup = isCustomer ? 0 : Math.max(0, gross - net);
  const effectivePaymentMode: "net" | "gross" = isCustomer ? "net" : paymentMode;
  const basePayable = effectivePaymentMode === "gross" ? gross : net;
  const pct = Number(settings.partial_payment_percent || 30);
  const isPartial = paymentPlan === "partial" && settings.partial_payment_enabled;
  const payNowAmount = isPartial ? Math.round(basePayable * pct) / 100 : basePayable;
  const remainingAmount = Math.max(0, Math.round((basePayable - payNowAmount) * 100) / 100);

  const handleBook = async (e: FormEvent) => {
    e.preventDefault();
    if (!acceptedTerms) {
      toast.error("Please accept terms and conditions.");
      return;
    }
    if (!window.Razorpay) {
      toast.error("Razorpay Checkout script failed to load. Please refresh.");
      return;
    }

    setSubmitting(true);
    try {
      const orderRes = await api.post("/razorpay/create-order", {
        proposal_id: proposal.id,
        payment_mode: effectivePaymentMode,
        payment_plan: isPartial ? "partial" : "full",
        special_occasion: occasion,
        travelers,
        contact_info: {
          email: email.trim(),
          phone: phone.trim(),
          city: city.trim(),
          client_profile: clientProfile.trim() || null,
          agent_reference: agentRef.trim() || null,
        },
      });

      const order = orderRes.data?.data;
      const rzp = new window.Razorpay({
        key: order.key,
        amount: order.amount_paise,
        currency: order.currency || "INR",
        name: "Asian Holidays",
        description: `${order.proposal_title} (${isPartial ? `${pct}% Upfront` : "Full Payment"})`,
        order_id: order.order_id,
        prefill: {
          name: `${travelers[0]?.first_name || ""} ${travelers[0]?.last_name || ""}`.trim(),
          email: email.trim(),
          contact: phone.trim(),
        },
        theme: { color: "#0f172a" },
        handler: async (response: RazorpaySuccessResponse) => {
          try {
            const verifyRes = await api.post("/razorpay/verify-payment", {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              proposal_id: proposal.id,
            });
            setReceipt(verifyRes.data?.data);
            toast.success("Payment verified & booking confirmed!");
          } catch (err: unknown) {
            const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
            toast.error(msg || "Payment verification failed.");
          } finally {
            setSubmitting(false);
          }
        },
        modal: {
          ondismiss: () => {
            setSubmitting(false);
            toast("Payment cancelled.");
          },
        },
      });

      rzp.open();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg || "Failed to initiate Razorpay order.");
      setSubmitting(false);
    }
  };

  if (receipt) {
    return (
      <div className="prop-container">
        <div className="prop-card" style={{ maxWidth: 720, margin: "0 auto" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
            <div>
              <span className="prop-day-badge" style={{ background: "#dcfce7", color: "#15803d" }}>
                <CheckCircle2 size={13} style={{ display: "inline", marginRight: 4 }} />
                {receipt.status === "partially_paid" ? "PARTIALLY PAID (FOLLOW-UP SCHEDULED)" : "PAID & CONFIRMED"}
              </span>
              <h1 className="prop-title" style={{ marginTop: 8 }}>Booking Bill • {receipt.booking_reference}</h1>
              <p className="prop-subtitle">{proposal.title} ({proposal.reference_code})</p>
            </div>
            <div className="prop-actions prop-no-print">
              <button
                type="button"
                className="prop-btn-primary"
                onClick={() =>
                  downloadBookingBillPdf({
                    bookingReference: receipt.booking_reference,
                    proposalReference: proposal.reference_code,
                    title: proposal.title,
                    paymentMode: receipt.payment_mode,
                    netAmount: Number(receipt.net_amount),
                    markupAmount: Number(receipt.markup_amount),
                    paidAmount: Number(receipt.paid_amount),
                    remainingAmount: Number(receipt.remaining_amount),
                    status: receipt.status,
                    maxStarRating:
                      proposal.payload?.stops && proposal.payload.stops.length > 0
                        ? Math.max(...proposal.payload.stops.map((s) => Number(s.starRating) || 0))
                        : 0,
                    hsnCode: getSacCodeForProposal({
                      hasHotels: Boolean(proposal.payload?.stops?.some((s) => Boolean(s.hotelId))),
                      hasActivities: Object.values(proposal.payload?.dayActivities || {}).some((list) => Array.isArray(list) && list.length > 0),
                      hasTransfers: Object.values(proposal.payload?.dayOverrides || {}).some((ov) => Boolean(ov?.transferLabel)),
                    }),
                    travelers,
                    contact: { email, phone, city },
                  })
                }
              >
                <Printer size={15} /> Download Bill PDF
              </button>
              <Link to="/dashboard/proposals" className="prop-btn-secondary">All Proposals</Link>
            </div>
          </div>

          <hr style={{ border: "none", borderTop: "1px solid #e2e8f0", margin: "16px 0" }} />
          {!isCustomer && (
            <>
              <div className="prop-price-row"><span>Payment Mode</span><strong style={{ textTransform: "uppercase" }}>Pay {receipt.payment_mode}</strong></div>
              <div className="prop-price-row"><span>Net Price</span><span>₹{Number(receipt.net_amount).toLocaleString()}</span></div>
              <div className="prop-price-row"><span>Partner Markup</span><span>₹{Number(receipt.markup_amount).toLocaleString()}</span></div>
            </>
          )}
          <div className="prop-price-row"><span>Paid Now</span><strong style={{ color: "#15803d" }}>₹{Number(receipt.paid_amount).toLocaleString()}</strong></div>
          {Number(receipt.remaining_amount) > 0 && (
            <div className="prop-price-row"><span>Remaining Balance (Payment Follow-up)</span><strong style={{ color: "#b45309" }}>₹{Number(receipt.remaining_amount).toLocaleString()}</strong></div>
          )}
          <hr style={{ border: "none", borderTop: "1px solid #e2e8f0", margin: "14px 0" }} />
          <div style={{ fontSize: 13, color: "#475569" }}>
            <strong>Travelers:</strong> {travelers.map((t) => `${t.title} ${t.first_name} ${t.last_name}`).join(", ")}
            <div style={{ marginTop: 4 }}><strong>Contact:</strong> {email} • {phone} • {city}</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="prop-container">
      <div className="prop-header">
        <div>
          <h1 className="prop-title">Book Trip — {proposal.title}</h1>
          <p className="prop-subtitle">{proposal.reference_code} • {proposal.total_nights}N • {proposal.adults} Adult(s)</p>
        </div>
        <Link to={`/dashboard/proposals/${proposal.id}`} className="prop-btn-secondary">← Back to Proposal</Link>
      </div>

      <form className="prop-layout" onSubmit={handleBook}>
        <div>
          <div className="prop-card">
            <h3 style={{ margin: "0 0 12px", fontSize: 16 }}>Traveler Details</h3>
            {travelers.map((t, idx) => (
              <div key={idx} style={{ border: "1px solid #e2e8f0", borderRadius: 10, padding: 12, marginBottom: 10 }}>
                <div style={{ fontSize: 12.5, fontWeight: 700, marginBottom: 8 }}>Room 1 • Traveler {idx + 1}</div>
                <div className="prop-config-grid">
                  <div className="prop-field">
                    <label className="prop-label">Title *</label>
                    <select className="prop-input" value={t.title} onChange={(e) => setTravelers((p) => p.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)))}>
                      <option value="Mr">Mr</option>
                      <option value="Mrs">Mrs</option>
                      <option value="Miss">Miss</option>
                      <option value="Ms">Ms</option>
                    </select>
                  </div>
                  <div className="prop-field">
                    <label className="prop-label">First Name *</label>
                    <input className="prop-input" required value={t.first_name} onChange={(e) => setTravelers((p) => p.map((x, i) => (i === idx ? { ...x, first_name: e.target.value } : x)))} />
                  </div>
                  <div className="prop-field">
                    <label className="prop-label">Last Name *</label>
                    <input className="prop-input" required value={t.last_name} onChange={(e) => setTravelers((p) => p.map((x, i) => (i === idx ? { ...x, last_name: e.target.value } : x)))} />
                  </div>
                  {idx === 0 && (
                    <div className="prop-field">
                      <label className="prop-label">Bed Preference</label>
                      <select className="prop-input" value={t.bed_preference} onChange={(e) => setTravelers((p) => p.map((x, i) => (i === idx ? { ...x, bed_preference: e.target.value } : x)))}>
                        <option value="">Choose</option>
                        <option value="Twin Bed">Twin Bed</option>
                        <option value="Double Bed">Double Bed</option>
                      </select>
                    </div>
                  )}
                </div>
              </div>
            ))}

            <div className="prop-field" style={{ marginTop: 10 }}>
              <label className="prop-label">Special Occasion</label>
              <div style={{ display: "flex", gap: 14, flexWrap: "wrap", paddingTop: 4 }}>
                {["None", "Birthday", "Honeymoon", "Anniversary"].map((occ) => (
                  <label key={occ} style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 13 }}>
                    <input type="radio" checked={occasion === occ} onChange={() => setOccasion(occ)} /> {occ}
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="prop-card">
            <h3 style={{ margin: "0 0 12px", fontSize: 16 }}>Contact Information</h3>
            <div className="prop-config-grid">
              <div className="prop-field">
                <label className="prop-label">Email Address *</label>
                <input type="email" className="prop-input" required value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div className="prop-field">
                <label className="prop-label">Contact Phone *</label>
                <input className="prop-input" required value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
              <div className="prop-field">
                <label className="prop-label">City of Residence *</label>
                <input className="prop-input" required value={city} onChange={(e) => setCity(e.target.value)} />
              </div>
              <div className="prop-field">
                <label className="prop-label">Client Profile (Optional)</label>
                <input className="prop-input" placeholder="e.g. Corporate / VIP" value={clientProfile} onChange={(e) => setClientProfile(e.target.value)} />
              </div>
              <div className="prop-field">
                <label className="prop-label">Agent Reference (Optional)</label>
                <input className="prop-input" value={agentRef} onChange={(e) => setAgentRef(e.target.value)} />
              </div>
            </div>
          </div>

          <div className="prop-card">
            <h3 style={{ margin: "0 0 12px", fontSize: 16 }}>Payment Options</h3>
            {!isCustomer && (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
                <label className="prop-opt-card" style={{ marginTop: 0, cursor: "pointer", borderColor: paymentMode === "net" ? "#2563eb" : "#e2e8f0" }}>
                  <div>
                    <strong>Pay Net — ₹{net.toLocaleString()}</strong>
                    <div style={{ fontSize: 12, color: "#64748b" }}>No partner margin / markup</div>
                  </div>
                  <input type="radio" checked={paymentMode === "net"} onChange={() => setPaymentMode("net")} />
                </label>
                <label className="prop-opt-card" style={{ marginTop: 0, cursor: "pointer", borderColor: paymentMode === "gross" ? "#2563eb" : "#e2e8f0" }}>
                  <div>
                    <strong>Pay Gross — ₹{gross.toLocaleString()}</strong>
                    <div style={{ fontSize: 12, color: "#15803d" }}>Includes ₹{markup.toLocaleString()} markup</div>
                  </div>
                  <input type="radio" checked={paymentMode === "gross"} onChange={() => setPaymentMode("gross")} />
                </label>
              </div>
            )}

            {settings.partial_payment_enabled && (
              <div style={{ marginTop: isCustomer ? 0 : 14, padding: 12, background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 10 }}>
                <div style={{ fontSize: 12.5, fontWeight: 700, marginBottom: 8 }}>Payment Schedule</div>
                <div style={{ display: "flex", gap: 18, flexWrap: "wrap" }}>
                  <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13 }}>
                    <input type="radio" checked={paymentPlan === "full"} onChange={() => setPaymentPlan("full")} />
                    Pay Full (100% — ₹{basePayable.toLocaleString()})
                  </label>
                  <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13 }}>
                    <input type="radio" checked={paymentPlan === "partial"} onChange={() => setPaymentPlan("partial")} />
                    Pay {pct}% Upfront (₹{Math.round((basePayable * pct) / 100).toLocaleString()} now, rest in Follow-up)
                  </label>
                </div>
              </div>
            )}
          </div>
        </div>

        <aside className="prop-summary">
          <h3 style={{ margin: "0 0 12px", fontSize: 18 }}>Your Price Summary</h3>
          {isCustomer ? (
            <div className="prop-price-row"><span>Total Trip Price</span><strong>₹{net.toLocaleString()}</strong></div>
          ) : (
            <>
              <div className="prop-price-row"><span>Total Price - Net</span><span>₹{net.toLocaleString()}</span></div>
              <div className="prop-price-row"><span>Partner Margin/Markup</span><span>₹{markup.toLocaleString()}</span></div>
              <div className="prop-price-row"><span>Total Price - Gross</span><strong>₹{gross.toLocaleString()}</strong></div>
            </>
          )}
          <hr style={{ border: "none", borderTop: "1px solid #e2e8f0", margin: "12px 0" }} />
          <div className="prop-price-row" style={{ alignItems: "center" }}>
            <strong style={{ color: "#0f172a" }}>Amount to pay now</strong>
            <span className="prop-total">₹{payNowAmount.toLocaleString()}</span>
          </div>
          {remainingAmount > 0 && (
            <div style={{ fontSize: 12, color: "#b45309", marginTop: 4 }}>
              Remaining ₹{remainingAmount.toLocaleString()} will be recorded in Payment Follow-ups.
            </div>
          )}

          <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, marginTop: 12, color: "#475569" }}>
            <input type="checkbox" checked={acceptedTerms} onChange={(e) => setAcceptedTerms(e.target.checked)} />
            I agree to the terms and conditions.
          </label>

          <button type="submit" className="prop-btn-primary" style={{ width: "100%", marginTop: 12, padding: "11px 16px" }} disabled={submitting}>
            <ShieldCheck size={15} /> {submitting ? "Processing..." : "Proceed to Payment"}
          </button>
        </aside>
      </form>
    </div>
  );
};

export default ProposalCheckoutPage;
