import { useMemo, useState } from "react";
import {
    FontAwesomeIcon,
    faClockRotateLeft,
    faMagnifyingGlass,
} from "../../../utils/icons.js";
import HistoryTable from "./components/HistoryTable.jsx";
import "./HistoryOfEvents.css";

/**
 * History
 *
 * Read-only modal listing events that have already
 * taken place (event date is in the past).
 */
function History({
    isOpen,
    onClose,
    events = [],
    isSystemAdmin = false,
    subtitle = "",
}) {
    const [searchTerm, setSearchTerm] = useState("");

    const filteredEvents = useMemo(() => {
        const search = searchTerm.toLowerCase().trim();
        if (!search) {
            return events;
        }

        return events.filter(
            (event) =>
                (event.name || "").toLowerCase().includes(search) ||
                (event.admin || "").toLowerCase().includes(search) ||
                (event.location || "").toLowerCase().includes(search)
        );
    }, [events, searchTerm]);

    if (!isOpen) {
        return null;
    }

    return (
        <div
            className="history-backdrop"
            role="dialog"
            aria-modal="true"
            onClick={onClose}
        >
            <div className="history-modal" onClick={(event) => event.stopPropagation()}>
                <div className="history-header">
                    <div className="history-header-left">
                        <div className="history-header-icon">
                            <FontAwesomeIcon icon={faClockRotateLeft} />
                        </div>

                        <div>
                            <h3>Event History</h3>
                            <p>{subtitle || "Events whose scheduled dates have passed."}</p>
                        </div>
                    </div>

                    <button
                        type="button"
                        className="history-close-btn"
                        onClick={onClose}
                        aria-label="Close history"
                    >
                        ×
                    </button>
                </div>

                <div className="history-toolbar">
                    <div className="history-search">
                        <FontAwesomeIcon icon={faMagnifyingGlass} />
                        <input
                            type="text"
                            placeholder="Search past events..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>

                    <span className="history-count-pill">
                        {filteredEvents.length} event
                        {filteredEvents.length === 1 ? "" : "s"}
                    </span>
                </div>

                {filteredEvents.length > 0 ? (
                    <HistoryTable
                        filteredEvents={filteredEvents}
                        isSystemAdmin={isSystemAdmin}
                    />
                ) : (
                    <div className="history-empty-state">
                        <div className="history-empty-icon">
                            <FontAwesomeIcon icon={faClockRotateLeft} />
                        </div>

                        <h4>No historical events</h4>
                        <p>
                            {searchTerm
                                ? "No past events match your search."
                                : "There are currently no events in the past."}
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}

export default History;
