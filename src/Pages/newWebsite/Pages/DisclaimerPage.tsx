import { M3Shell } from "../components/M3Shell";
import { BRAND_NAME } from "../data/packages";

export const DisclaimerPage = () => {
  return (
    <M3Shell>
      <div className="m3-page-card">
        <h1 className="m3-page-title">Disclaimer</h1>
        <p className="m3-page-updated">Effective: November 2026 • {BRAND_NAME}</p>

        <section className="m3-legal-section">
          <h2>1. General Information</h2>
          <p>
            The tour packages, sample itineraries, and starting prices displayed on{" "}
            {BRAND_NAME} are for general informational purposes. Final quotes are
            shared via official confirmation based on live hotel and vehicle
            availability.
          </p>
        </section>

        <section className="m3-legal-section">
          <h2>2. Weather, Roads & Force Majeure</h2>
          <p>
            Northeast India terrain includes high-altitude passes (such as Sela Pass,
            Nathula, and Bum La) and seasonal monsoon zones. Delays or closures due
            to weather, landslides, strikes, or government advisories are beyond our
            control, and additional stay/transport costs in such events are borne by
            the traveler.
          </p>
        </section>

        <section className="m3-legal-section">
          <h2>3. Third-Party Services</h2>
          <p>
            Accommodations, safari operators, and local transport partners operate
            under their respective terms. While we vet all partners carefully,{" "}
            {BRAND_NAME} is not liable for independent service disruptions or
            personal belongings loss.
          </p>
        </section>

        <section className="m3-legal-section">
          <h2>4. Imagery</h2>
          <p>
            Package photographs represent destinations and property styles across
            Northeast India and may vary by season and room category.
          </p>
        </section>
      </div>
    </M3Shell>
  );
};

export default DisclaimerPage;
