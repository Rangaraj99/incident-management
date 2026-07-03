// Mirrors backend/src/domain/statusStateMachine.js. Kept in sync manually
// since the two apps don't share a package; the backend is the source of
// truth and always re-validates regardless of what the UI offers.
export const STATUSES = ['open', 'in_progress', 'resolved', 'closed'];

export const ALLOWED_TRANSITIONS = {
  open: ['in_progress', 'closed'],
  in_progress: ['resolved', 'open'],
  resolved: ['closed', 'in_progress'],
  closed: [],
};

export function getAllowedNextStatuses(currentStatus) {
  return ALLOWED_TRANSITIONS[currentStatus] || [];
}
