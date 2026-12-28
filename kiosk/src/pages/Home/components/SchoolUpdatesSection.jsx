/**
 * Displays the school announcements list or empty placeholder state.
 */
function SchoolUpdatesSection({ visibleUpdates }) {
  return (
    <section className="home-section updates-section">
      <div className="home-section-heading">
        <span className="section-accent" />
        <h2>SCHOOL UPDATES</h2>
      </div>

      <div className="school-updates-container">
        {visibleUpdates.length > 0 ? (
          visibleUpdates.map((update) => (
            <article key={update.id} className="school-update-card">
              <div className="school-update-icon">
                <i className="fa-solid fa-bullhorn" />
              </div>

              <div className="school-update-content">
                <h3>{update.title}</h3>
                <p>{update.message}</p>
              </div>
            </article>
          ))
        ) : (
          <div className="school-update-empty">
            <div className="school-update-icon">
              <i className="fa-solid fa-bullhorn" />
            </div>

            <div className="school-update-content">
              <h3>No School Updates Yet</h3>
              <p>
                Announcements published by the
                System Admin will appear here.
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export default SchoolUpdatesSection;
