/**
 * Modal prompting System Admin for a decline justification before declining an event.
 */
function DeclineEventModal({
  targetEvent,
  declineReason,
  declineError,
  onChangeReason,
  onCancel,
  onSubmit,
}) {
  if (!targetEvent) {
    return null;
  }

  return (
    <div className="decline-modal-backdrop">
      <div className="decline-modal" role="dialog" aria-modal="true" aria-labelledby="decline-modal-title">
        <div className="decline-modal-header">
          <h3 id="decline-modal-title">Decline Event</h3>
        </div>

        <p className="decline-modal-message">
          Please provide a reason for declining "{targetEvent.name}".
        </p>

        <label className="decline-modal-label" htmlFor="decline-reason">
          Decline reason
        </label>

        <textarea
          id="decline-reason"
          required
          autoFocus
          aria-invalid={Boolean(declineError)}
          className="decline-modal-input"
          value={declineReason}
          onChange={(e) => onChangeReason(e.target.value)}
          placeholder="Enter the reason for declining this event"
          rows={5}
        />

        {declineError && (
          <p className="decline-modal-error">{declineError}</p>
        )}

        <div className="decline-modal-actions">
          <button
            type="button"
            className="decline-modal-cancel"
            onClick={onCancel}
          >
            Cancel
          </button>

          <button
            type="button"
            className="decline-modal-submit"
            onClick={onSubmit}
          >
            Decline Event
          </button>
        </div>
      </div>
    </div>
  );
}

export default DeclineEventModal;
