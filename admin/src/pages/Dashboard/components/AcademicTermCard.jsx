import { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCalendarDays, faFloppyDisk, faLock } from "@fortawesome/free-solid-svg-icons";
import { getTodayLocalKey } from "../../../utils/notificationState.js";

const SEMESTER_OPTIONS = ["1st Semester", "2nd Semester", "Summer"];
const SCHOOL_YEAR_RE = /^(\d{4})\s*-\s*(\d{4})$/;

/**
 * Displays the active School Year and Semester card on the Dashboard.
 * Editable by System Admins; read-only for Event Admins.
 */
function AcademicTermCard({
  term,
  isSystemAdmin,
  isSaving,
  feedback,
  onSave,
}) {
  const [schoolYear, setSchoolYear] = useState(term?.schoolYear || "");
  const [semester, setSemester] = useState(term?.semester || "1st Semester");
  const [startDate, setStartDate] = useState(term?.startDate || "");
  const [endDate, setEndDate] = useState(term?.endDate || "");
  const [validationError, setValidationError] = useState("");

  useEffect(() => {
    setSchoolYear(term?.schoolYear || "");
    setSemester(term?.semester || "1st Semester");
    setStartDate(term?.startDate || "");
    setEndDate(term?.endDate || "");
    setValidationError("");
  }, [term?.schoolYear, term?.semester, term?.startDate, term?.endDate]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!isSystemAdmin || isSaving) return;

    const trimmedSY = schoolYear.trim();
    const syMatch = trimmedSY.match(SCHOOL_YEAR_RE);
    if (!syMatch || Number(syMatch[2]) <= Number(syMatch[1])) {
      setValidationError("Enter School Year as YYYY-YYYY (e.g., 2026-2027).");
      return;
    }

    if (!startDate || !endDate) {
      setValidationError("Please set both Start and End of Semester dates.");
      return;
    }

    if (startDate >= endDate) {
      setValidationError("End of Semester must be later than Start of Semester.");
      return;
    }

    const normalizedSY = `${Number(syMatch[1])}-${Number(syMatch[2])}`;
    const todayKey = getTodayLocalKey();
    if (endDate < todayKey) {
      const extraWarning =
        semester === "2nd Semester"
          ? " and all 4th Year students"
          : "";
      const confirmed = window.confirm(
        `This semester end date (${endDate}) has already passed. Saving will immediately delete all events from ${startDate} to ${endDate}${extraWarning}. Continue?`
      );
      if (!confirmed) return;
    }

    setValidationError("");
    await onSave({
      schoolYear: normalizedSY,
      semester,
      startDate,
      endDate,
    });
  };

  const cardClassName = `academic-term-card ${isSystemAdmin ? "is-full-row" : "is-inline"}`;
  const displayedMessage = validationError || feedback?.message || "";
  const messageTone = validationError
    ? "is-error"
    : feedback?.type === "error"
      ? "is-error"
      : "is-success";

  return (
    <form className={cardClassName} onSubmit={handleSubmit}>
      <div className="academic-term-header">
        <div className="academic-term-title-group">
          <div className="academic-term-icon">
            <FontAwesomeIcon icon={faCalendarDays} />
          </div>
          <div>
            <span className="academic-term-kicker">ACADEMIC TERM</span>
            <h3>School Year &amp; Semester</h3>
          </div>
        </div>

        {isSystemAdmin ? (
          <button
            type="submit"
            className="academic-term-save-btn"
            disabled={isSaving}
          >
            <FontAwesomeIcon icon={faFloppyDisk} />
            <span>{isSaving ? "Saving..." : "Save"}</span>
          </button>
        ) : (
          <span className="academic-term-readonly-badge">
            <FontAwesomeIcon icon={faLock} />
            <span>View Only</span>
          </span>
        )}
      </div>

      <div className="academic-term-grid">
        <label className="academic-term-field">
          <span>School Year</span>
          <input
            type="text"
            value={schoolYear}
            placeholder={isSystemAdmin ? "e.g. 2026-2027" : "Not set"}
            disabled={!isSystemAdmin || isSaving}
            onChange={(e) => setSchoolYear(e.target.value)}
          />
        </label>

        <label className="academic-term-field">
          <span>Semester</span>
          <select
            value={semester}
            disabled={!isSystemAdmin || isSaving}
            onChange={(e) => setSemester(e.target.value)}
          >
            {SEMESTER_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>

        <label className="academic-term-field">
          <span>Start of Semester</span>
          <input
            type="date"
            value={startDate}
            disabled={!isSystemAdmin || isSaving}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </label>

        <label className="academic-term-field">
          <span>End of Semester</span>
          <input
            type="date"
            value={endDate}
            disabled={!isSystemAdmin || isSaving}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </label>
      </div>

      <div className="academic-term-footer">
        <small>
          {isSystemAdmin
            ? semester === "2nd Semester"
              ? "After End of Semester: events in this term and all 4th Year students are automatically deleted."
              : "After End of Semester: events within this semester are automatically deleted."
            : "Managed by System Admin."}
        </small>

        {displayedMessage && (
          <span
            className={`academic-term-feedback ${messageTone}`}
            role={messageTone === "is-error" ? "alert" : "status"}
          >
            {displayedMessage}
          </span>
        )}
      </div>
    </form>
  );
}

export default AcademicTermCard;
