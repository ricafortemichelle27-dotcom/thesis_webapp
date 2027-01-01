import Notification from "../../components/Notification/Notification.jsx";
import AddEvent from "../../components/Modal/AddEvent/AddEvent.jsx";
import HistoryOfEvents from "../../components/Modal/HistoryOfEvents/HistoryOfEvents.jsx";
import ViewEventModal from "../../components/Modal/ViewEvent/ViewEvent.jsx";
import { useEventsManagement } from "./hooks/useEventsManagement.js";
import EventStatistics from "./components/EventStatistics.jsx";
import EventToolbar from "./components/EventToolbar.jsx";
import EventsTable from "./components/EventsTable.jsx";
import DeclineEventModal from "./components/DeclineEventModal.jsx";
import "./Events.css";

function Events() {
  const vm = useEventsManagement();

  if (!vm.canAccess) {
    return (
      <div className="event-management">
        <div className="access-denied">
          <h2>Access Denied</h2>
          <p>You do not have permission to access this page.</p>
          <p>Please contact your administrator if you need access.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="event-management">
      <Notification message={vm.successMessage} onDismiss={() => vm.setSuccessMessage("")} />

      {vm.eventsError && (
        <div className="event-error-banner">{vm.eventsError}</div>
      )}

      {vm.isSystemAdmin && (
        <EventStatistics
          pendingCount={vm.pendingCount}
          approvedCount={vm.approvedCount}
          declinedCount={vm.declinedCount}
        />
      )}

      <div className="event-card">
        {(vm.isSystemAdmin || vm.isEventAdmin) && (
          <EventToolbar
            isSystemAdmin={vm.isSystemAdmin}
            isEventAdmin={vm.isEventAdmin}
            activeTab={vm.activeTab}
            onSelectTab={vm.setActiveTab}
            searchTerm={vm.searchTerm}
            onChangeSearch={vm.setSearchTerm}
            totalVisibleCount={vm.visibleEvents.length}
            pendingCount={vm.pendingCount}
            approvedCount={vm.approvedCount}
            declinedCount={vm.declinedCount}
            onAddEvent={vm.handleAddEvent}
            onOpenHistory={() => vm.setIsHistoryOpen(true)}
          />
        )}

        <EventsTable
          activeTab={vm.activeTab}
          events={vm.filteredEvents}
          highlightedEventIds={vm.highlightedEventIds}
          isLoadingEvents={vm.isLoadingEvents}
          isSystemAdmin={vm.isSystemAdmin}
          isEventAdmin={vm.isEventAdmin}
          onViewPDF={vm.handleViewPDF}
          onViewEvent={vm.handleViewEvent}
          onApprove={vm.handleApprove}
          onDeclineClick={vm.handleDeclineClick}
          onEditEvent={vm.handleEditEvent}
          onDelete={vm.handleDelete}
        />

        <div className="events-footer">
          <span>
            Showing {vm.filteredEvents.length} of{" "}
            {vm.isEventAdmin ? vm.visibleEvents.length : vm.events.length}{" "}
            events
          </span>
        </div>

        <HistoryOfEvents
          isOpen={vm.isHistoryOpen}
          onClose={() => vm.setIsHistoryOpen(false)}
          events={vm.historyEvents}
          isSystemAdmin={vm.isSystemAdmin}
        />

        <AddEvent
          isOpen={vm.isAddEventOpen}
          onClose={() => {
            vm.setIsAddEventOpen(false);
            vm.setEditingEvent(null);
          }}
          onCreate={vm.handleCreateEvent}
          existingEvent={vm.editingEvent}
        />

        <ViewEventModal
          key={vm.viewEvent?.id || "closed"}
          isOpen={Boolean(vm.viewEvent)}
          event={vm.viewEvent}
          isEventAdmin={vm.isEventAdmin}
          onClose={() => vm.setViewEvent(null)}
          onSaveKioskSettings={vm.handleSaveKioskSettings}
        />
      </div>

      <DeclineEventModal
        targetEvent={vm.declineTargetEvent}
        declineReason={vm.declineReason}
        declineError={vm.declineError}
        onChangeReason={(val) => {
          vm.setDeclineReason(val);
          vm.setDeclineError("");
        }}
        onCancel={vm.closeDeclineModal}
        onSubmit={vm.handleDeclineSubmit}
      />
    </div>
  );
}

export default Events;
