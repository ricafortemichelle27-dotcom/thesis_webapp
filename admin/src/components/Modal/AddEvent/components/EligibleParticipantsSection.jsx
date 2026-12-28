import { departmentOptions } from "../../../../utils/academicStructure.js";
import {
    allDepartmentsLabel,
    allMajorProgramsLabel,
    allYearLevelsLabel,
    getDropdownText,
    yearLevelOptions,
} from "../utils/eventFormUtils.js";
import CheckboxDropdown from "./CheckboxDropdown.jsx";

/** Eligibility builder controls and configured participant group table inside AddEvent. */
function EligibleParticipantsSection({
    department,
    majorPrograms,
    yearLevels,
    majorProgramOptions,
    eligibleParticipants,
    openDropdown,
    onDepartmentChange,
    onMajorProgramChange,
    onToggleYearLevel,
    onToggleDropdown,
    onAddEligibility,
    onEditEntry,
    onDeleteEntry,
}) {
    return (
        <div className="add-event-section">
            <h3>Eligible Participants</h3>

            <div className="participant-grid">
                <div className="form-group">
                    <label htmlFor="department">
                        Department <span>*</span>
                    </label>

                    <select
                        id="department"
                        value={department}
                        onChange={onDepartmentChange}
                    >
                        <option value="" disabled>
                            Select department
                        </option>

                        <option value={allDepartmentsLabel}>
                            {allDepartmentsLabel}
                        </option>

                        {departmentOptions.map((item) => (
                            <option key={item} value={item}>
                                {item}
                            </option>
                        ))}
                    </select>
                </div>

                <CheckboxDropdown
                    name="majorProgram"
                    label="Major/Program"
                    options={
                        majorProgramOptions.length > 1
                            ? [allMajorProgramsLabel, ...majorProgramOptions]
                            : majorProgramOptions
                    }
                    selected={majorPrograms}
                    onToggle={onMajorProgramChange}
                    placeholder="Select Major/Program"
                    disabled={!department}
                    required
                    allOptionLabel={allMajorProgramsLabel}
                    isOpen={openDropdown === "majorProgram"}
                    onToggleOpen={onToggleDropdown}
                />

                <div className="form-group year-level-field">
                    <div className="year-level-header">
                        <label htmlFor="yearLevel">
                            Year Level <span>*</span>
                        </label>
                    </div>

                    <div className="year-level-control">
                        <div
                            className={`checkbox-dropdown-wrapper ${openDropdown === "yearLevel" ? "open" : ""}`}
                        >
                            <button
                                type="button"
                                className="checkbox-dropdown-trigger"
                                onClick={() => onToggleDropdown("yearLevel")}
                                disabled={!department}
                            >
                                <span className="checkbox-dropdown-text">
                                    {getDropdownText(
                                        yearLevels,
                                        "Select year level",
                                        allYearLevelsLabel
                                    )}
                                </span>
                            </button>

                            {openDropdown === "yearLevel" && (
                                <div className="checkbox-dropdown-menu">
                                    <div className="checkbox-dropdown-list">
                                        {[allYearLevelsLabel, ...yearLevelOptions].map(
                                            (option) => (
                                                <label
                                                    key={`yearLevel-${option}`}
                                                    className="checkbox-option-row"
                                                >
                                                    <span>{option}</span>
                                                    <input
                                                        type="checkbox"
                                                        checked={yearLevels.includes(option)}
                                                        onChange={() => onToggleYearLevel(option)}
                                                    />
                                                </label>
                                            )
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>

                        <button
                            type="button"
                            className="add-department-btn"
                            onClick={onAddEligibility}
                        >
                            ADD ELIGIBILITY
                        </button>
                    </div>
                </div>
            </div>

            {eligibleParticipants.length > 0 && (
                <div className="eligible-participants-list">
                    <h4>Eligible Participants</h4>

                    <div className="eligible-participants-table-wrap">
                        <table className="eligible-participants-table">
                            <thead>
                                <tr>
                                    <th>Department</th>
                                    <th>Major/Program</th>
                                    <th>Year Level</th>
                                    <th>Action</th>
                                </tr>
                            </thead>

                            <tbody>
                                {eligibleParticipants.map((entry, index) => (
                                    <tr key={`${entry.department}-${index}`}>
                                        <td>
                                            {entry.department === allDepartmentsLabel
                                                ? allDepartmentsLabel
                                                : entry.department}
                                        </td>
                                        <td>{entry.majorPrograms.join(", ")}</td>
                                        <td>{entry.yearLevels.join(", ")}</td>
                                        <td className="table-actions">
                                            <button
                                                type="button"
                                                className="edit-entry-btn"
                                                onClick={() => onEditEntry(index)}
                                            >
                                                Edit
                                            </button>

                                            <button
                                                type="button"
                                                className="delete-entry-btn"
                                                onClick={() => onDeleteEntry(index)}
                                            >
                                                Delete
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
}

export default EligibleParticipantsSection;
