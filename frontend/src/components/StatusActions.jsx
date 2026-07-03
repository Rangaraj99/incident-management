import { useState } from 'react';
import ConfirmDialog from './ConfirmDialog';
import { getAllowedNextStatuses, getTransitionLabel } from '../utils/statusTransitions';

export default function StatusActions({ currentStatus, onTransition, isPending }) {
  const [pendingStatus, setPendingStatus] = useState(null);
  const nextStatuses = getAllowedNextStatuses(currentStatus);

  if (nextStatuses.length === 0) {
    return <p style={{ color: 'var(--color-periwinkle)' }}>This incident is closed — no further status changes are possible.</p>;
  }

  const handleConfirm = async () => {
    await onTransition(pendingStatus);
    setPendingStatus(null);
  };

  return (
    <div>
      <div className="status-actions" role="group" aria-label="Change incident status">
        {nextStatuses.map((status) => (
          <button key={status} type="button" className="btn" onClick={() => setPendingStatus(status)}>
            {getTransitionLabel(currentStatus, status)}
          </button>
        ))}
      </div>

      <ConfirmDialog
        open={pendingStatus !== null}
        title={pendingStatus ? `${getTransitionLabel(currentStatus, pendingStatus)}?` : ''}
        message={
          pendingStatus === 'closed'
            ? 'Closing is final for this incident — the state machine does not allow reopening a closed incident.'
            : `This will move the incident from "${currentStatus.replace('_', ' ')}" to "${pendingStatus?.replace('_', ' ')}".`
        }
        confirmLabel={pendingStatus ? getTransitionLabel(currentStatus, pendingStatus) : 'Confirm'}
        onConfirm={handleConfirm}
        onCancel={() => setPendingStatus(null)}
        isConfirming={isPending}
      />
    </div>
  );
}
