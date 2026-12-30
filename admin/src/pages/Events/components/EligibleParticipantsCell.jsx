import { useState } from "react";

/**
 * Compact Eligible Participants cell:
 * - Shows department acronyms only
 * - Shows single program inline or "All Programs"
 * - Shows a count pill for multiple programs with a slow, smooth hover preview
 *   that hides on mouse leave, or stays pinned when clicked
 */
function EligibleParticipantsCell({ event, isPinned, onTogglePin, onClosePin }) {
  const [isHovered, setIsHovered] = useState(false);

  const departments =
    Array.isArray(event.departmentAcronyms) && event.departmentAcronyms.length > 0
      ? event.departmentAcronyms
      : [event.department].filter(Boolean);
  const programs = Array.isArray(event.majorProgramList) ? event.majorProgramList : [];
  const yearLevels =
    Array.isArray(event.yearLevelList) && event.yearLevelList.length > 0
      ? event.yearLevelList
      : event.yearLevel
        ? [event.yearLevel]
        : [];
  const isOpen = isHovered || isPinned;

  return (
    <div className="participant-details">
      <span className="participant-dept">{departments.join(", ") || "ALL"}</span>

      {programs.length === 0 ? (
        <span className="participant-program">All Programs</span>
      ) : programs.length === 1 ? (
        <span className="participant-program">{programs[0]}</span>
      ) : (
        <div
          className="programs-popover-wrapper"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          <button
            type="button"
            className={`programs-count-trigger ${isOpen ? "is-open" : ""} ${
              isPinned ? "is-pinned" : ""
            }`}
            aria-expanded={isOpen}
            onClick={(e) => {
              e.stopPropagation();
              onTogglePin();
            }}
          >
            {programs.length} Programs
          </button>

          <div
            className={`programs-popover ${isOpen ? "is-open" : ""} ${
              isPinned ? "is-pinned" : ""
            }`}
            role="dialog"
            aria-label={`Eligible programs for ${event.name}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="programs-popover-header">
              <strong>Eligible Programs ({programs.length})</strong>
              {isPinned && (
                <button
                  type="button"
                  className="programs-popover-close"
                  aria-label="Close programs list"
                  onClick={onClosePin}
                >
                  ×
                </button>
              )}
            </div>

            <ul className="programs-popover-list">
              {programs.map((program) => (
                <li key={program}>{program}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {yearLevels.length > 0 && (
        <span className="participant-year">{yearLevels.join(", ")}</span>
      )}
    </div>
  );
}

export default EligibleParticipantsCell;
