const { ConflictError } = require('../errors/AppError');

const STATUSES = ['open', 'in_progress', 'resolved', 'closed'];

const ALLOWED_TRANSITIONS = {
  open: ['in_progress', 'closed'],
  in_progress: ['resolved', 'open'],
  resolved: ['closed', 'in_progress'],
  closed: [],
};

function assertValidTransition(current, next) {
  if (current === next) return;
  if (!ALLOWED_TRANSITIONS[current]?.includes(next)) {
    throw new ConflictError(`Cannot transition incident from '${current}' to '${next}'`);
  }
}

module.exports = { STATUSES, ALLOWED_TRANSITIONS, assertValidTransition };
