import { M3Shell } from "../components/M3Shell";
import { BRAND_NAME } from "../data/packages";

export const TermsPage = () => {
  return (
    <M3Shell>
      <div className="m3-page-card">
        <h1 className="m3-page-title">Terms & Conditions</h1>
        <p className="m3-page-updated">Last updated: November 2026 • {BRAND_NAME}</p>

        <section className="m3-legal-section">
          <h2>1. Booking & Confirmation</h2>
          <p>
            All Northeast India tour packages and custom itineraries are confirmed
            only after receipt of the advance booking deposit and written confirmation
            from {BRAND_NAME}.
          </p>
        </section>

        <section className="m3-legal-section">
          <h2>2. Payments & Pricing</h2>
          <ul>
            <li>Package prices quoted are starting rates per person and depend on travel dates, group size, and hotel/vehicle category.</li>
            <li>50% advance is required at the time of booking; the remaining balance is due 15 days prior to trip start.</li>
          </ul>
        </section>

        <section className="m3-legal-section">
          <h2>3. Cancellation & Refunds</h2>
          <ul>
            <li>30+ days before departure: 10% administrative deduction.</li>
            <li>15–29 days before departure: 50% of package cost.</li>
            <li>Under 15 days or no-show: Non-refundable (hotel & transport commitments apply).</li>
          </ul>
        </section>

        <section className="m3-legal-section">
          <h2>4. Permits & Identification</h2>
          <p>
            Travelers visiting Arunachal Pradesh, Nagaland, Mizoram, or Sikkim protected
            areas must carry valid government-issued photo ID and required ILP/PAP
            permits. {BRAND_NAME} assists with permit processing but approval rests
            with state authorities.
          </p>
        </section>

        <section className="m3-legal-section">
          <h2>5. Itinerary Modifications</h2>
          <p>
            In mountainous regions of Northeast India, landslides, weather, or local
            road closures may require route or hotel adjustments. Alternative
            arrangements of similar standard will be provided wherever feasible.
          </p>
        </section>
      </div>
    </M3Shell>
  );
};

export default TermsPage;
