import { getEligibilityText } from "../utils/eventViewFormatters.js";

/** Display summary cards and detailed rules table of eligible students. */
function EligibilitySection({ event, eligibility }) {
    const departments = [...new Set(eligibility.map((item) => item.department).filter(Boolean))];
    const majorPrograms = [
        ...new Set(eligibility.map((item) => item.major_program).filter(Boolean)),
    ];
    const yearLevels = [...new Set(eligibility.map((item) => item.year_level).filter(Boolean))];

    return (
        <section className="view-event-section">
            <div className="view-event-section-heading">
                <h2>Eligible Participants</h2>
                <p>Students who are eligible to participate in this event.</p>
            </div>

            <div className="view-event-eligibility-grid">
                <div className="view-event-eligibility-card">
                    <span>Department</span>
                    <strong>
                        {getEligibilityText(
                            departments,
                            event.department || "All Departments"
                        )}
                    </strong>
                </div>

                <div className="view-event-eligibility-card">
                    <span>Major / Program</span>
                    <strong>
                        {getEligibilityText(
                            majorPrograms,
                            event.majorProgram || "All Major / Programs"
                        )}
                    </strong>
                </div>

                <div className="view-event-eligibility-card">
                    <span>Year Level</span>
                    <strong>
                        {getEligibilityText(
                            yearLevels,
                            event.yearLevel || "All Year Levels"
                        )}
                    </strong>
                </div>
            </div>

            {eligibility.length > 0 && (
                <div className="view-event-eligibility-table-wrapper">
                    <table className="view-event-eligibility-table">
                        <thead>
                            <tr>
                                <th>Department</th>
                                <th>Major / Program</th>
                                <th>Year Level</th>
                            </tr>
                        </thead>

                        <tbody>
                            {eligibility.map((item, index) => (
                                <tr
                                    key={`${item.department || "department"}-${item.major_program || "program"}-${item.year_level || "year"}-${index}`}
                                >
                                    <td>{item.department || "All Departments"}</td>
                                    <td>{item.major_program || "All Major / Programs"}</td>
                                    <td>{item.year_level || "All Year Levels"}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    );
}

export default EligibilitySection;
