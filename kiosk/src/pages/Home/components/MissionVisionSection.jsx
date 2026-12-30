/**
 * Official Mission and Vision of Westmead International School (westmead-is.edu.ph).
 */
function MissionVisionSection() {
  return (
    <section className="home-section mission-vision-section">
      <div className="home-section-heading">
        <span className="section-accent" />
        <h2>MISSION &amp; VISION</h2>
      </div>

      <div className="mission-vision-grid">
        <article className="mission-vision-card is-vision">
          <div className="mission-vision-header">
            <span className="mission-vision-icon" aria-hidden="true">
              <i className="fa-solid fa-eye" />
            </span>
            <h3>Vision</h3>
          </div>
          <p>
            Westmead International School (WIS) envisions to be an internationally
            recognized premier institution which values the pursuit of truth, the
            freedom of inquiry, and the expansion of knowledge in the service of
            humanity through learning.
          </p>
        </article>

        <article className="mission-vision-card is-mission">
          <div className="mission-vision-header">
            <span className="mission-vision-icon" aria-hidden="true">
              <i className="fa-solid fa-bullseye" />
            </span>
            <h3>Mission</h3>
          </div>
          <p>
            The school distinguishes itself as a diverse, socially-responsible
            learning community of high level scholarship and academic rigor sustained
            by truth, peace and equality. Our aim is to provide exemplary basic,
            specialized, undergraduate and graduate courses through focused skill
            development and workforce training relevant to contemporary needs of the
            Philippines and the global community.
          </p>
        </article>
      </div>
    </section>
  );
}

export default MissionVisionSection;
