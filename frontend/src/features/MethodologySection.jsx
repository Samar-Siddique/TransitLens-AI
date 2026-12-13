export default function MethodologySection() {
  return (
    <>
      <section id="about" className="panel methodology">
        <h2>Methodology & limitations</h2>
        <p>
          Source: HSL GTFS schedule feed. Calendar exceptions are applied;
          journeys are scheduled trip occurrences, not observed rides or
          passenger counts. Hourly charts use service-day classifications and
          clock hours, including after-midnight services. Stop visits include
          scheduled drop-offs. Headways compare consecutive starts of the same
          route, direction and shape, not passenger waiting times. Distance is
          in kilometres based on a checked shape. Correlations are descriptive,
          not causal. The map covers the HSL feed region, not only Helsinki,
          Espoo and Vantaa.
        </p>
        <a
          href="https://www.hsl.fi/en/opendata"
          target="_blank"
          rel="noreferrer"
        >
          HSL open data ↗
        </a>
      </section>
      <footer>
        TransitLens AI · Arcada University of Applied Sciences · Scheduled
        transport analytics
      </footer>
    </>
  );
}
