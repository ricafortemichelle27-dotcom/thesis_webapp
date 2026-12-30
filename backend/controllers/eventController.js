export {
    createEventAccount,
    getEvents,
    getEvent,
    getEligibility,
    updateEvent,
    deleteEvent,
} from "./events/eventCrudController.js";
export { approveEvent, declineEvent } from "./events/eventApprovalController.js";
export { getDashboardSummary } from "./events/eventDashboardController.js";
export { getAttendanceReports } from "./events/eventReportsController.js";
export { getEventDocument } from "./events/eventDocumentController.js";
