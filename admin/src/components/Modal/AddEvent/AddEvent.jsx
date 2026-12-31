import { useEffect, useRef, useState } from "react";
import { faCalendarDays, faXmark } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { departmentOptions, getPrograms } from "../../../utils/academicStructure.js";
import EligibleParticipantsSection from "./components/EligibleParticipantsSection.jsx";
import EventDateTimeSection from "./components/EventDateTimeSection.jsx";
import EventDocumentsSection from "./components/EventDocumentsSection.jsx";
import {
    allDepartmentsLabel,
    allMajorProgramsLabel,
    allYearLevelsLabel,
    parseTimeValue,
    toTimeInput,
    yearLevelOptions,
} from "./utils/eventFormUtils.js";
import "./AddEvent.css";

function AddEvent({ isOpen, onClose, onCreate, existingEvent }) {
    const submitting = useRef(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [eventName, setEventName] = useState("");
    const [isSeminar, setIsSeminar] = useState(false);
    const [department, setDepartment] = useState("");
    const [majorPrograms, setMajorPrograms] = useState([]);
    const [yearLevels, setYearLevels] = useState([]);
    const [eligibleParticipants, setEligibleParticipants] = useState([]);
    const [editingIndex, setEditingIndex] = useState(null);
    const [openDropdown, setOpenDropdown] = useState(null);

    const [eventDate, setEventDate] = useState("");
    const [location, setLocation] = useState("");
    const [startsHour, setStartsHour] = useState("");
    const [startsMinute, setStartsMinute] = useState("00");
    const [startsPeriod, setStartsPeriod] = useState("");
    const [endsHour, setEndsHour] = useState("");
    const [endsMinute, setEndsMinute] = useState("00");
    const [endsPeriod, setEndsPeriod] = useState("");

    const [approvalFile, setApprovalFile] = useState(null);
    const [certificateFile, setCertificateFile] = useState(null);
    const [error, setError] = useState("");

    const resetForm = () => {
        setDepartment("");
        setMajorPrograms([]);
        setYearLevels([]);
        setEditingIndex(null);
        setOpenDropdown(null);

        setEventName("");
        setIsSeminar(false);
        setEventDate("");
        setLocation("");
        setStartsHour("");
        setStartsMinute("00");
        setStartsPeriod("");
        setEndsHour("");
        setEndsMinute("00");
        setEndsPeriod("");
        setApprovalFile(null);
        setCertificateFile(null);
        setError("");
    };

    useEffect(() => {
        if (!isOpen) {
            return;
        }

        if (existingEvent) {
            const starts = parseTimeValue(existingEvent.timeStart || existingEvent.time_start);
            const ends = parseTimeValue(existingEvent.timeEnd || existingEvent.time_end);

            setEventName(existingEvent.name || "");
            setIsSeminar(
                Boolean(Number(existingEvent.is_seminar ?? existingEvent.isSeminar ?? 0))
            );
            setEventDate(existingEvent.eventDate || existingEvent.date || "");
            setLocation(existingEvent.location || existingEvent.event_location || "");
            setStartsHour(starts.hour);
            setStartsMinute(starts.minute);
            setStartsPeriod(starts.period);
            setEndsHour(ends.hour);
            setEndsMinute(ends.minute);
            setEndsPeriod(ends.period);
            setApprovalFile(
                existingEvent.letterOfApproval && existingEvent.letterOfApproval !== "—"
                    ? { name: existingEvent.letterOfApproval }
                    : null
            );
            setCertificateFile(
                existingEvent.certificateTemplate && existingEvent.certificateTemplate !== "—"
                    ? { name: existingEvent.certificateTemplate }
                    : null
            );
            setEligibleParticipants(
                (existingEvent.eligibility || []).map((item) => ({
                    department: item.department || allDepartmentsLabel,
                    majorPrograms: [item.major_program || allMajorProgramsLabel],
                    yearLevels: [item.year_level || allYearLevelsLabel],
                }))
            );
            setError("");
            return;
        }

        resetForm();
    }, [existingEvent, isOpen]);

    if (!isOpen) {
        return null;
    }

    const majorProgramOptions =
        department === allDepartmentsLabel
            ? [
                  ...new Set(
                      departmentOptions.flatMap((item) =>
                          getPrograms(item).map((program) => program.name)
                      )
                  ),
              ]
            : department
              ? getPrograms(department).map((item) => item.name)
              : [];

    const handleDepartmentChange = (e) => {
        const selectedDepartment = e.target.value;
        setDepartment(selectedDepartment);

        if (selectedDepartment === allDepartmentsLabel) {
            setMajorPrograms([allMajorProgramsLabel]);
            setYearLevels([allYearLevelsLabel]);
        } else {
            setMajorPrograms([]);
            setYearLevels([]);
        }
        setOpenDropdown(null);
        setError("");
    };

    const handleMajorProgramChange = (option) => {
        setError("");
        const wasGeneralOnly =
            majorPrograms.length === 1 && majorPrograms[0] === "General Engineering";
        let nextPrograms;

        if (option === allMajorProgramsLabel) {
            nextPrograms = majorPrograms.includes(allMajorProgramsLabel)
                ? []
                : [allMajorProgramsLabel];
        } else {
            const selected = majorPrograms.includes(allMajorProgramsLabel)
                ? []
                : majorPrograms;
            nextPrograms = selected.includes(option)
                ? selected.filter((program) => program !== option)
                : [...selected, option];
            if (
                majorProgramOptions.length > 1 &&
                nextPrograms.length === majorProgramOptions.length
            ) {
                nextPrograms = [allMajorProgramsLabel];
            }
        }

        setMajorPrograms(nextPrograms);
        if (nextPrograms.length === 1 && nextPrograms[0] === "General Engineering") {
            setYearLevels(["1st Year"]);
        } else if (wasGeneralOnly || nextPrograms.length === 0) {
            // Clear the automatic year when expanding to multiple programs.
            setYearLevels([]);
        }
    };

    const toggleDropdown = (dropdownName) => {
        setOpenDropdown((prev) => (prev === dropdownName ? null : dropdownName));
    };

    const toggleYearLevel = (option) => {
        setError("");

        if (option === allYearLevelsLabel) {
            setYearLevels((prevYearLevels) =>
                prevYearLevels.includes(allYearLevelsLabel) ? [] : [allYearLevelsLabel]
            );
            return;
        }

        setYearLevels((prevYearLevels) => {
            let nextYearLevels = prevYearLevels.includes(allYearLevelsLabel)
                ? []
                : [...prevYearLevels];

            if (nextYearLevels.includes(option)) {
                nextYearLevels = nextYearLevels.filter((yearLevel) => yearLevel !== option);
            } else {
                nextYearLevels.push(option);
            }

            if (nextYearLevels.length === yearLevelOptions.length) {
                return [allYearLevelsLabel];
            }

            return nextYearLevels;
        });
    };

    const addDepartmentToEligibleParticipants = () => {
        if (!department) {
            setError("Please select a department first.");
            return;
        }
        if (!majorPrograms.length) {
            setError("Please select at least one Major/Program.");
            return;
        }
        if (!yearLevels.length) {
            setError("Please select at least one year level.");
            return;
        }

        const entry = {
            department,
            majorPrograms: [...majorPrograms],
            yearLevels: [...yearLevels],
        };

        if (editingIndex !== null) {
            setEligibleParticipants((prevEntries) =>
                prevEntries.map((item, index) => (index === editingIndex ? entry : item))
            );
        } else {
            setEligibleParticipants((prevEntries) => [...prevEntries, entry]);
        }

        setDepartment("");
        setMajorPrograms([]);
        setYearLevels([]);
        setEditingIndex(null);
        setOpenDropdown(null);
        setError("");
    };

    const handleEditEntry = (index) => {
        const entry = eligibleParticipants[index];
        setDepartment(entry.department);
        setMajorPrograms(entry.majorPrograms || []);
        setYearLevels(entry.yearLevels);
        setEditingIndex(index);
        setOpenDropdown(null);
        setError("");
    };

    const handleDeleteEntry = (index) => {
        setEligibleParticipants((prevEntries) =>
            prevEntries.filter((_, itemIndex) => itemIndex !== index)
        );

        if (editingIndex === index) {
            setDepartment("");
            setMajorPrograms([]);
            setYearLevels([]);
            setEditingIndex(null);
        }

        setError("");
    };

    const handleFileChange = (e, setFile) => {
        const file = e.target.files[0];
        if (!file) {
            setFile(null);
            return;
        }
        if (file.type !== "application/pdf") {
            setError("Only PDF files are allowed.");
            e.target.value = "";
            setFile(null);
            return;
        }

        setError("");
        setFile(file);
    };

    const handleClose = () => {
        if (submitting.current) return;
        resetForm();
        onClose();
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting.current) return;

        if (eligibleParticipants.length === 0) {
            setError("Please add at least one eligible participant group.");
            return;
        }

        if (
            !eventName.trim() ||
            !eventDate ||
            !location.trim() ||
            !startsHour ||
            !startsPeriod ||
            !endsHour ||
            !endsPeriod ||
            !approvalFile ||
            (isSeminar && !certificateFile)
        ) {
            setError(
                isSeminar
                    ? "Please complete all required fields, including the Certificate Template for this seminar."
                    : "Please complete all required fields."
            );
            return;
        }

        const startTime24 = toTimeInput(startsHour, startsMinute, startsPeriod);
        const endTime24 = toTimeInput(endsHour, endsMinute, endsPeriod);
        if (!startTime24 || !endTime24 || endTime24 <= startTime24) {
            setError("Event end time must be later than the start time.");
            return;
        }

        const eventData = {
            eventName: eventName.trim(),
            isSeminar,
            eligibleParticipants,
            date: eventDate,
            location: location.trim(),
            time: {
                starts: {
                    hour: startsHour,
                    minute: startsMinute,
                    period: startsPeriod,
                },
                ends: {
                    hour: endsHour,
                    minute: endsMinute,
                    period: endsPeriod,
                },
            },
            letterOfApproval: approvalFile,
            certificateTemplate: isSeminar ? certificateFile : null,
        };

        try {
            submitting.current = true;
            setIsSubmitting(true);
            setError("");
            if (!onCreate) throw new Error("Event saving is unavailable.");
            await onCreate(eventData, existingEvent);
            resetForm();
            onClose();
        } catch (submissionError) {
            setError(
                submissionError?.message || "Failed to create event. Please try again."
            );
        } finally {
            submitting.current = false;
            setIsSubmitting(false);
        }
    };

    return (
        <div
            className="add-event-overlay"
            role="dialog"
            aria-modal="true"
            onMouseDown={(e) => {
                if (e.target === e.currentTarget) {
                    handleClose();
                }
            }}
        >
            <div className="add-event-modal">
                <div className="add-event-header">
                    <div className="add-event-title-wrapper">
                        <div className="add-event-title-icon">
                            <FontAwesomeIcon icon={faCalendarDays} />
                        </div>

                        <div>
                            <h2>Create Event</h2>
                            <p>Add a new event to the attendance system</p>
                        </div>
                    </div>

                    <button
                        type="button"
                        className="add-event-close"
                        onClick={handleClose}
                        aria-label="Close modal"
                    >
                        <FontAwesomeIcon icon={faXmark} />
                    </button>
                </div>

                <form className="add-event-form" onSubmit={handleSubmit}>
                    <div className="add-event-section">
                        <h3>Event Information</h3>

                        <div className="form-group">
                            <label htmlFor="eventName">
                                Event Name <span>*</span>
                            </label>

                            <input
                                id="eventName"
                                type="text"
                                placeholder="Enter event name"
                                value={eventName}
                                onChange={(e) => setEventName(e.target.value)}
                            />
                        </div>

                        <label className="seminar-checkbox-card" htmlFor="isSeminar">
                            <input
                                id="isSeminar"
                                type="checkbox"
                                checked={isSeminar}
                                onChange={(e) => {
                                    const checked = e.target.checked;
                                    setIsSeminar(checked);
                                    if (!checked) {
                                        setCertificateFile(null);
                                    }
                                    setError("");
                                }}
                            />
                            <div className="seminar-checkbox-text">
                                <strong>This event is a seminar</strong>
                                <span>
                                    Enable certificate template upload and automatic/manual
                                    certificate distribution for attendees.
                                </span>
                            </div>
                        </label>
                    </div>

                    <EligibleParticipantsSection
                        department={department}
                        majorPrograms={majorPrograms}
                        yearLevels={yearLevels}
                        majorProgramOptions={majorProgramOptions}
                        eligibleParticipants={eligibleParticipants}
                        openDropdown={openDropdown}
                        onDepartmentChange={handleDepartmentChange}
                        onMajorProgramChange={handleMajorProgramChange}
                        onToggleYearLevel={toggleYearLevel}
                        onToggleDropdown={toggleDropdown}
                        onAddEligibility={addDepartmentToEligibleParticipants}
                        onEditEntry={handleEditEntry}
                        onDeleteEntry={handleDeleteEntry}
                    />

                    <EventDateTimeSection
                        eventDate={eventDate}
                        onEventDateChange={setEventDate}
                        startsHour={startsHour}
                        startsMinute={startsMinute}
                        startsPeriod={startsPeriod}
                        setStartsHour={setStartsHour}
                        setStartsMinute={setStartsMinute}
                        setStartsPeriod={setStartsPeriod}
                        endsHour={endsHour}
                        endsMinute={endsMinute}
                        endsPeriod={endsPeriod}
                        setEndsHour={setEndsHour}
                        setEndsMinute={setEndsMinute}
                        setEndsPeriod={setEndsPeriod}
                        location={location}
                        onLocationChange={setLocation}
                    />

                    <EventDocumentsSection
                        isSeminar={isSeminar}
                        approvalFile={approvalFile}
                        setApprovalFile={setApprovalFile}
                        certificateFile={certificateFile}
                        setCertificateFile={setCertificateFile}
                        onFileChange={handleFileChange}
                    />

                    {error && <div className="add-event-error">{error}</div>}

                    <div className="add-event-footer">
                        <button
                            type="button"
                            className="cancel-event-btn"
                            onClick={handleClose}
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            className="submit-event-btn"
                            disabled={isSubmitting}
                            aria-busy={isSubmitting}
                        >
                            {isSubmitting
                                ? "Saving Event..."
                                : existingEvent
                                  ? "Save Event"
                                  : "Create Event"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default AddEvent;
