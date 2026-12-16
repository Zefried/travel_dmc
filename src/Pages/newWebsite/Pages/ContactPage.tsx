import { useState } from "react";
import { Phone, Mail, MapPin, MessageCircle } from "lucide-react";
import { M3Shell } from "../components/M3Shell";
import {
  BRAND_NAME,
  OFFICE_ADDRESS,
  SUPPORT_EMAIL,
  SUPPORT_PHONES,
  buildWhatsAppUrl,
} from "../data/packages";

export const ContactPage = () => {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [destination, setDestination] = useState("Meghalaya");
  const [message, setMessage] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = [
      `Hi ${BRAND_NAME}, new contact enquiry:`,
      `• Name: ${name.trim() || "Guest"}`,
      `• Phone: ${phone.trim() || "Not provided"}`,
      `• Destination: ${destination}`,
      message.trim() ? `• Message: ${message.trim()}` : null,
    ]
      .filter(Boolean)
      .join("\n");

    window.open(buildWhatsAppUrl(text), "_blank", "noopener,noreferrer");
  };

  return (
    <M3Shell>
      <div className="m3-page-card">
        <h1 className="m3-page-title">Contact {BRAND_NAME}</h1>
        <p className="m3-page-updated">
          Reach our Northeast travel desk directly on WhatsApp or phone.
        </p>

        <div className="m3-contact-grid">
          <div className="m3-contact-info-list">
            <a
              href={buildWhatsAppUrl(`Hi ${BRAND_NAME}, I need help planning a trip.`)}
              target="_blank"
              rel="noopener noreferrer"
              className="m3-info-tile"
            >
              <div className="m3-info-icon">
                <MessageCircle size={20} />
              </div>
              <div>
                <strong>WhatsApp Desk</strong>
                <div style={{ fontSize: "13px", color: "var(--md-sys-color-on-surface-variant)" }}>
                  {SUPPORT_PHONES[0]} (Instant Reply)
                </div>
              </div>
            </a>

            <div className="m3-info-tile">
              <div className="m3-info-icon">
                <Phone size={20} />
              </div>
              <div>
                <strong>Call Us</strong>
                <div style={{ fontSize: "13px", color: "var(--md-sys-color-on-surface-variant)" }}>
                  {SUPPORT_PHONES.join(" / ")}
                </div>
              </div>
            </div>

            <a href={`mailto:${SUPPORT_EMAIL}`} className="m3-info-tile">
              <div className="m3-info-icon">
                <Mail size={20} />
              </div>
              <div>
                <strong>Email</strong>
                <div style={{ fontSize: "13px", color: "var(--md-sys-color-on-surface-variant)" }}>
                  {SUPPORT_EMAIL}
                </div>
              </div>
            </a>

            <div className="m3-info-tile">
              <div className="m3-info-icon">
                <MapPin size={20} />
              </div>
              <div>
                <strong>Office</strong>
                <div style={{ fontSize: "13px", color: "var(--md-sys-color-on-surface-variant)" }}>
                  {OFFICE_ADDRESS}
                </div>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="m3-field">
              <label htmlFor="m3-contact-name">Your Name</label>
              <input
                id="m3-contact-name"
                type="text"
                className="m3-input"
                placeholder="Enter your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="m3-field">
              <label htmlFor="m3-contact-phone">Phone / WhatsApp Number</label>
              <input
                id="m3-contact-phone"
                type="tel"
                className="m3-input"
                placeholder="+91 98XXXXXXXX"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
            </div>

            <div className="m3-field">
              <label htmlFor="m3-contact-dest">Interested Destination</label>
              <select
                id="m3-contact-dest"
                className="m3-input"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
              >
                <option value="Meghalaya">Meghalaya</option>
                <option value="Arunachal Pradesh">Arunachal Pradesh (Tawang / Ziro)</option>
                <option value="Assam">Assam (Kaziranga / Majuli)</option>
                <option value="Sikkim">Sikkim</option>
                <option value="Nagaland">Nagaland</option>
                <option value="Custom Multi-State">Custom Multi-State Northeast</option>
              </select>
            </div>

            <div className="m3-field">
              <label htmlFor="m3-contact-msg">Message</label>
              <textarea
                id="m3-contact-msg"
                rows={3}
                className="m3-input"
                placeholder="Share preferred travel dates, travelers, or questions..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
            </div>

            <button type="submit" className="m3-btn m3-btn-primary" style={{ width: "100%", height: "44px" }}>
              <MessageCircle size={18} />
              <span>Send Enquiry on WhatsApp</span>
            </button>
          </form>
        </div>
      </div>
    </M3Shell>
  );
};

export default ContactPage;
