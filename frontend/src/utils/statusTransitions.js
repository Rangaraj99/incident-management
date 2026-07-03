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

// Human-facing verbs for each transition, matching how incident tools
// (Jira, Linear, GitHub Issues) label state-changing actions rather than
// exposing the raw enum value as the button text.
const TRANSITION_LABELS = {
  open: { in_progress: 'Start Progress', closed: 'Close Incident' },
  in_progress: { resolved: 'Mark Resolved', open: 'Move Back to Open' },
  resolved: { closed: 'Close Incident', in_progress: 'Reopen' },
};

export function getTransitionLabel(from, to) {
  return TRANSITION_LABELS[from]?.[to] || `Move to ${to.replace('_', ' ')}`;
}
