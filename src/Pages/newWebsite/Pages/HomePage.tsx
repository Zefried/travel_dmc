import { useState } from "react";
import { MapPin, MessageCircle, Sparkles } from "lucide-react";
import { M3Shell } from "../components/M3Shell";
import { CustomItineraryModal } from "../components/CustomItineraryModal";
import {
  BRAND_NAME,
  NORTHEAST_PACKAGES,
  NORTHEAST_STATES,
  buildWhatsAppUrl,
} from "../data/packages";

export const HomePage = () => {
  const [activeState, setActiveState] = useState<string>("All");
  const [customModalOpen, setCustomModalOpen] = useState(false);

  const visiblePackages =
    activeState === "All"
      ? NORTHEAST_PACKAGES
      : NORTHEAST_PACKAGES.filter((pkg) => pkg.state === activeState);

  const stickyCustomBar = (
    <div className="m3-sticky-itinerary">
      <div className="m3-sticky-itinerary-inner">
        <div className="m3-sticky-copy">
          <span className="m3-sticky-title">Plan Your Own Northeast Trip</span>
          <span className="m3-sticky-sub">
            Pick states, dates & budget — instant WhatsApp quote
          </span>
        </div>
        <button
          type="button"
          className="m3-btn m3-btn-primary"
          onClick={() => setCustomModalOpen(true)}
        >
          <Sparkles size={16} />
          <span>Create Custom Itinerary</span>
        </button>
      </div>
    </div>
  );

  return (
    <M3Shell stickyBar={stickyCustomBar}>
      {/* Hero */}
      <section className="m3-hero">
        <div className="m3-hero-chip">
          <Sparkles size={14} />
          <span>Curated Northeast India Trips</span>
        </div>
        <h1 className="m3-hero-title">Explore the Unexplored Northeast</h1>
        <p className="m3-hero-sub">
          Handcrafted tours across Meghalaya, Arunachal Pradesh, Assam, Sikkim,
          and Nagaland — enquire directly on WhatsApp in one tap.
        </p>
      </section>

      {/* State Filter Chips */}
      <div className="m3-chips-row" role="tablist" aria-label="Filter by state">
        {NORTHEAST_STATES.map((stateName) => (
          <button
            key={stateName}
            type="button"
            role="tab"
            aria-selected={activeState === stateName}
            className={`m3-chip ${activeState === stateName ? "active" : ""}`}
            onClick={() => setActiveState(stateName)}
          >
            {stateName}
          </button>
        ))}
      </div>

      {/* Packages Grid */}
      <div className="m3-section-header">
        <h2 className="m3-section-title">Northeast Packages</h2>
        <span className="m3-section-count">
          {visiblePackages.length} package{visiblePackages.length === 1 ? "" : "s"}
        </span>
      </div>

      <div className="m3-packages-grid">
        {visiblePackages.map((pkg) => {
          const waLink = buildWhatsAppUrl(
            `Hi ${BRAND_NAME}! I'm interested in:\n• Package: ${pkg.title}\n• Duration: ${pkg.duration}\n• Route: ${pkg.route}\n• Starting Price: ${pkg.startingPrice}\nPlease share full itinerary & availability.`
          );

          return (
            <article key={pkg.id} className="m3-card">
              <div className="m3-card-media">
                <img src={pkg.image} alt={pkg.title} loading="lazy" />
                <span className="m3-card-badge">{pkg.duration}</span>
                <span className="m3-card-state">{pkg.state}</span>
              </div>

              <div className="m3-card-body">
                <h3 className="m3-card-title">{pkg.title}</h3>
                <p className="m3-card-route">
                  <MapPin size={14} />
                  <span>{pkg.route}</span>
                </p>

                <div className="m3-highlights">
                  {pkg.highlights.map((item) => (
                    <span key={item} className="m3-highlight-tag">
                      {item}
                    </span>
                  ))}
                </div>

                <div className="m3-card-footer">
                  <div>
                    <span className="m3-price-label">Starting from</span>
                    <span className="m3-price-value">{pkg.startingPrice}</span>
                  </div>

                  <a
                    href={waLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="m3-btn m3-btn-primary"
                  >
                    <MessageCircle size={16} />
                    <span>Enquire Now</span>
                  </a>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <CustomItineraryModal
        isOpen={customModalOpen}
        onClose={() => setCustomModalOpen(false)}
      />
    </M3Shell>
  );
};

export default HomePage;
